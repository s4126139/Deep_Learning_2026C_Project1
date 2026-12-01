"""Generate explainer/models-data.js from experiments.csv and saved .keras files.

Reads:
  - artifacts/experiments.csv (every logged training run)
  - models/*.keras (or the main checkout's models/ when running in a git worktree)
    via zipfile + json + h5py, without importing TensorFlow
  - artifacts/step5_finalists_10seed.json (exact 10-seed finalist run groupings)
  - artifacts/step5_5g_part2_timing_fp32.json (Stage 5G part 2 candidate table: Cell 1
    model counts and interleaved CPU medians; every accuracy is still recomputed
    from the CSV and cross-checked against this file)
  - artifacts/step5_5g_rehearsal_summary.json (which run group is the final model)

Groups runs into distinct canonical architectures (ignoring seeds and layers that
are active only during training), verifies weight counts against total_params in
the CSV and recomputes every validation accuracy from val_correct / val_total,
and writes explainer/models-data.js defining window.MODELS_DATA.

Run from the repository root:
    uv run python explainer/tools/build_models_data.py
"""

from __future__ import annotations

import csv
import io
import json
import math
import os
import re
import statistics
import zipfile
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

import h5py

ROOT = Path(__file__).resolve().parents[2]
CSV_PATH = ROOT / "artifacts" / "experiments.csv"
FINALISTS_JSON = ROOT / "artifacts" / "step5_finalists_10seed.json"
PART2_JSON = ROOT / "artifacts" / "step5_5g_part2_timing_fp32.json"
REHEARSAL_JSON = ROOT / "artifacts" / "step5_5g_rehearsal_summary.json"
STEP6_EVAL_JSON = ROOT / "artifacts" / "step6_test_eval.json"
STEP6_TRAIN_JSON = ROOT / "artifacts" / "step6_train_summary.json"
OUT_JS = ROOT / "explainer" / "models-data.js"

# Local models/ first; fall back to the main checkout when run inside a worktree.
MODEL_DIRS = [
    ROOT / "models",
    Path("/home/kainguyen/RMIT/Deep_Learning_2026C_Project1/models"),
]

# Layers active only during training (ignored when comparing inference graphs).
TRAIN_ONLY_LAYERS = {
    "Dropout",
    "SpatialDropout2D",
    "GaussianNoise",
    "RadialFreqMask",
    "ConjugateSymmetricCutout",
    "SpectrumGammaJitter",
    "SpectrumSmallRotation",
}


def find_keras_path(run_id: str, step: int) -> Path | None:
    """Locate the saved .keras archive for a logged run."""
    if step == 6 and run_id == "s6_final_student_w24_s0":
        submitted = ROOT / "s4126139_project1_model.keras"
        if submitted.is_file():
            return submitted
    candidates = (f"{run_id}.keras", f"step{step}_{run_id}.keras")
    for base in MODEL_DIRS:
        if not base.is_dir():
            continue
        for fname in candidates:
            p = base / fname
            if p.is_file():
                return p
    return None


def keras_to_snake(name: str) -> str:
    """Mirror Keras 3 naming.to_snake_case for H5 layer-group lookup."""
    s1 = re.sub(r"(.)([A-Z][a-z]+)", r"\1_\2", name)
    return re.sub(r"([a-z])([A-Z])", r"\1_\2", s1).lower()


def freeze(val: Any) -> Any:
    """Convert nested JSON structures into hashable tuples."""
    if isinstance(val, list):
        return tuple(freeze(x) for x in val)
    if isinstance(val, dict):
        return tuple(sorted((k, freeze(v)) for k, v in val.items()))
    return val


def get_inbounds(layer_cfg: dict[str, Any]) -> list[tuple[str, tuple[int, ...] | None]]:
    """Extract (source_layer_name, tensor_shape_without_batch) inbound links."""
    out: list[tuple[str, tuple[int, ...] | None]] = []
    for node in layer_cfg.get("inbound_nodes", []):
        for arg in node.get("args", []):
            if isinstance(arg, dict) and arg.get("class_name") == "__keras_tensor__":
                cfg = arg["config"]
                sh = cfg.get("shape")
                out.append((cfg["keras_history"][0], tuple(sh[1:]) if sh else None))
            elif isinstance(arg, list):
                for item in arg:
                    if isinstance(item, dict) and item.get("class_name") == "__keras_tensor__":
                        cfg = item["config"]
                        sh = cfg.get("shape")
                        out.append((cfg["keras_history"][0], tuple(sh[1:]) if sh else None))
    return out


def conv_dim(n: int, k: int, s: int, d: int, pad: str) -> int:
    eff_k = (k - 1) * d + 1
    if pad == "same":
        return math.ceil(n / s)
    return (n - eff_k) // s + 1


def broadcast_shape(shapes: list[tuple[int, ...]]) -> tuple[int, ...]:
    ndim = max(len(s) for s in shapes)
    out = []
    for i in range(ndim):
        vals = [s[len(s) - ndim + i] if len(s) - ndim + i >= 0 else 1 for s in shapes]
        out.append(max(vals))
    return tuple(out)


def fusable_activations(layers: list[dict[str, Any]]) -> dict[str, str]:
    """Map each standalone Activation layer to the linear conv/dense layer it completes.

    Conv2D(linear) -> Activation("relu") computes exactly the same function as
    Conv2D(activation="relu"). Step 5 builders that can insert BatchNorm between the
    two (and fold it away before saving) write the first form, later builders write
    the second, so both forms must land in one architecture.
    """
    consumers: Counter[str] = Counter()
    for layer in layers:
        for src, _ in get_inbounds(layer):
            consumers[src] += 1
    by_name = {l["name"]: l for l in layers}
    out: dict[str, str] = {}
    for layer in layers:
        if layer["class_name"] != "Activation":
            continue
        inb = get_inbounds(layer)
        if len(inb) != 1:
            continue
        src = by_name[inb[0][0]]
        if (
            src["class_name"] in ("Conv2D", "SeparableConv2D", "Dense")
            and src["config"].get("activation", "linear") == "linear"
            and consumers[src["name"]] == 1
        ):
            out[layer["name"]] = src["name"]
    return out


def canonical_signature(model_cfg: dict[str, Any]) -> tuple[Any, ...]:
    """Build a canonical inference-graph signature ignoring names & training-only layers."""
    layers = model_cfg["config"]["layers"]
    skip_map: dict[str, str] = {}
    kept: list[dict[str, Any]] = []
    fused_act = fusable_activations(layers)
    by_name = {l["name"]: l for l in layers}
    act_override = {src: by_name[act]["config"]["activation"] for act, src in fused_act.items()}
    for layer in layers:
        cn = layer["class_name"]
        nm = layer["name"]
        inb = [s for s, _ in get_inbounds(layer)]
        if cn in TRAIN_ONLY_LAYERS or nm in fused_act:
            assert len(inb) == 1, f"Training-only layer {nm} has {len(inb)} inputs"
            src = inb[0]
            while src in skip_map:
                src = skip_map[src]
            skip_map[nm] = src
        else:
            kept.append(layer)

    name_to_idx = {l["name"]: i for i, l in enumerate(kept)}
    sig = []
    for layer in kept:
        cn = layer["class_name"]
        c = layer["config"]
        resolved = []
        for s, _ in get_inbounds(layer):
            while s in skip_map:
                s = skip_map[s]
            resolved.append(name_to_idx[s])

        if cn == "Functional":
            sub_sig = canonical_signature(layer)
            sub_trainable = bool(c.get("trainable", True))
            n_sub_trainable = sum(
                1 for sl in c["layers"] if sl["config"].get("trainable", True)
            )
            sig.append((cn, tuple(resolved), sub_trainable, n_sub_trainable, sub_sig))
        elif cn == "AddCoords2D":
            channels = tuple(c.get("channels") or ("u", "v", "r"))
            scale = float(c.get("scale") if c.get("scale") is not None else 16.0)
            sig.append((cn, tuple(resolved), (("channels", channels), ("scale", scale))))
        elif cn == "SpectralInverse2D":
            mode = str(c.get("mode") or "lin_exp_ifft")
            exp_k = float(c.get("exp_k") if c.get("exp_k") is not None else 6.0)
            per_img_l2 = bool(c.get("per_img_l2") if c.get("per_img_l2") is not None else True)
            sig.append((cn, tuple(resolved), (("mode", mode), ("exp_k", exp_k), ("per_img_l2", per_img_l2))))
        else:
            spec = []
            for k in (
                "batch_shape",
                "filters",
                "kernel_size",
                "strides",
                "padding",
                "dilation_rate",
                "activation",
                "units",
                "pool_size",
                "mode",
                "crop_size",
                "channels",
                "groups",
                "scale",
                "offset",
                "n_radii",
                "n_angles",
                "log_radius",
                "height",
                "width",
                "axis",
                "use_bias",
                "depth_multiplier",
                "pad_r",
                "pad_theta",
                "interpolation",
                "exp_k",
                "per_img_l2",
                "radius",
            ):
                if k in c:
                    v = act_override[layer["name"]] if k == "activation" and layer["name"] in act_override else c[k]
                    spec.append((k, freeze(v)))
            sig.append((cn, tuple(resolved), tuple(spec)))
    return tuple(sig)


def sum_h5_total(hf: h5py.File) -> int:
    """Count every scalar weight stored anywhere in model.weights.h5."""
    total = [0]

    def visit(_name: str, obj: Any) -> None:
        if isinstance(obj, h5py.Dataset):
            total[0] += int(obj.size)

    hf.visititems(visit)
    return total[0]


def layer_kind(cls: str) -> str:
    """Map Keras layer class to one of the diagram's semantic colour kinds."""
    if cls == "InputLayer":
        return "input"
    if cls in (
        "Normalization",
        "AddCoords2D",
        "AddPolarCoords2D",
        "AddPolarGridCoords2D",
        "InverseSpectrum2D",
        "SqrtTransform",
        "Log1pTransform",
        "HalfPlaneSlice",
        "CenterCrop2D",
        "SpectralInverse2D",
        "InnerDiskExtract",
        "PolarHalfPlane2D",
        "CircularAnglePad2D",
        "ZeroPadding2D",
        "Resizing",
        "ChannelRepeat3",
        "Rescaling",
    ):
        return "transform"
    if cls in ("Conv2D", "SeparableConv2D", "DepthwiseConv2D"):
        return "conv"
    if cls in ("MaxPooling2D", "AveragePooling2D"):
        return "pool"
    if cls in ("BatchNormalization", "GroupNormalization", "LayerNormalization"):
        return "norm"
    if cls in ("Add", "Concatenate", "Multiply", "Average"):
        return "merge"
    if cls in ("GlobalAveragePooling2D", "GlobalMaxPooling2D", "Flatten", "CompactSecondOrderPool"):
        return "head_pool"
    if cls == "Dense":
        return "dense"
    if cls in ("ReLU", "Activation"):
        return "act"
    if cls == "Functional":
        return "submodel"
    return "other"


def extract_layer_meta(layer: dict[str, Any]) -> dict[str, Any]:
    """Pull human-useful hyperparameters from a Keras layer config."""
    cn = layer["class_name"]
    c = layer["config"]
    meta: dict[str, Any] = {}
    if cn in ("Conv2D", "SeparableConv2D", "DepthwiseConv2D"):
        if "filters" in c:
            meta["filters"] = int(c["filters"])
        meta["kernel"] = list(c["kernel_size"])
        if list(c.get("strides", [1, 1])) != [1, 1]:
            meta["strides"] = list(c["strides"])
        meta["padding"] = c.get("padding", "valid")
        if list(c.get("dilation_rate", [1, 1])) != [1, 1]:
            meta["dilation"] = list(c["dilation_rate"])
        if c.get("activation") and c["activation"] != "linear":
            meta["activation"] = c["activation"]
        if c.get("use_bias") is False:
            meta["useBias"] = False
    elif cn in ("MaxPooling2D", "AveragePooling2D"):
        meta["pool"] = list(c["pool_size"])
        meta["strides"] = list(c["strides"])
        meta["padding"] = c.get("padding", "valid")
    elif cn == "Dense":
        meta["units"] = int(c["units"])
        if c.get("activation") and c["activation"] != "linear":
            meta["activation"] = c["activation"]
    elif cn == "AddCoords2D":
        meta["channels"] = list(c.get("channels") or ["u", "v", "r"])
    elif cn == "AddPolarCoords2D":
        meta["channels"] = ["r", "cos 2θ", "sin 2θ"]
    elif cn == "AddPolarGridCoords2D":
        meta["channels"] = ["r", "cos 2θ", "sin 2θ"]
        meta["logRadius"] = bool(c.get("log_radius", False))
    elif cn == "InverseSpectrum2D":
        meta["mode"] = c.get("mode", "autocorr")
    elif cn == "SpectralInverse2D":
        meta["mode"] = c.get("mode", "lin_exp_ifft")
        meta["expK"] = float(c.get("exp_k", 6.0))
        meta["perImgL2"] = bool(c.get("per_img_l2", True))
    elif cn == "InnerDiskExtract":
        meta["radius"] = float(c.get("radius", 8.0))
    elif cn == "CenterCrop2D":
        meta["cropSize"] = int(c["crop_size"])
    elif cn == "PolarHalfPlane2D":
        meta["nRadii"] = int(c["n_radii"])
        meta["nAngles"] = int(c["n_angles"])
        meta["logRadius"] = bool(c.get("log_radius", False))
    elif cn == "CircularAnglePad2D":
        meta["padR"] = int(c["pad_r"])
        meta["padTheta"] = int(c["pad_theta"])
    elif cn == "Resizing":
        meta["height"] = int(c["height"])
        meta["width"] = int(c["width"])
    elif cn == "Rescaling":
        meta["scale"] = float(c["scale"])
    elif cn == "Normalization":
        ax = c.get("axis")
        meta["scope"] = "global" if ax in ([], None) else ("per-feature" if ax == [-1] else "per-pixel")
    elif cn == "GroupNormalization":
        meta["groups"] = int(c.get("groups", 8))
    elif cn == "Log1pTransform":
        meta["scale"] = float(c.get("scale", 1.0))
    elif cn == "Activation":
        meta["activation"] = c.get("activation", "")
    elif cn == "GlobalAveragePooling2D" and c.get("keepdims"):
        meta["keepdims"] = True
    return meta


def parse_functional_graph(
    model_cfg: dict[str, Any],
    h5_layers_grp: h5py.Group,
    override_in_shape: tuple[int, ...] | None = None,
) -> tuple[list[dict[str, Any]], int, tuple[int, ...]]:
    """Parse layers, infer & verify output shapes, and attach exact H5 param counts.

    Returns (inference_layers, total_h5_params_mapped, model_output_shape).
    Training-only layers are stripped and inbound indices re-wired cleanly.
    """
    raw_layers = model_cfg["config"]["layers"]
    h5_counts: Counter[str] = Counter()
    raw_shapes: dict[str, tuple[int, ...]] = {}
    skip_map: dict[str, str] = {}
    kept_records: list[dict[str, Any]] = []
    mapped_total = 0

    for layer in raw_layers:
        cn = layer["class_name"]
        nm = layer["name"]
        c = layer["config"]

        # Map to exact H5 weight group in raw layer order (before skipping).
        base = keras_to_snake(cn)
        ord_idx = h5_counts[base]
        h5_counts[base] += 1
        h5_key = base if ord_idx == 0 else f"{base}_{ord_idx}"
        subgrp = h5_layers_grp[h5_key] if h5_key in h5_layers_grp else None

        inb_pairs = get_inbounds(layer)
        in_shapes: list[tuple[int, ...]] = []
        for src_name, expected_shape in inb_pairs:
            computed = raw_shapes[src_name]
            if expected_shape is not None:
                assert computed == expected_shape, (
                    f"Shape mismatch at {nm} ({cn}) from {src_name}: "
                    f"computed {computed} vs Keras {expected_shape}"
                )
            in_shapes.append(computed)

        sub_layers_parsed: list[dict[str, Any]] | None = None
        layer_params = 0
        sub_trainable_layers = None
        sub_total_layers = None

        if cn == "InputLayer":
            out_shape = override_in_shape if override_in_shape is not None else tuple(c["batch_shape"][1:])
        elif cn == "Functional":
            assert subgrp is not None, f"Missing H5 group {h5_key} for Functional {nm}"
            sub_layers_parsed, layer_params, out_shape = parse_functional_graph(
                layer, subgrp["layers"], override_in_shape=in_shapes[0]
            )
            mapped_total += layer_params
            sub_total_layers = len(sub_layers_parsed)
            sub_trainable_layers = sum(1 for sl in c["layers"] if sl["config"].get("trainable", True))
        else:
            if subgrp is not None and "vars" in subgrp:
                for vn in subgrp["vars"]:
                    layer_params += int(subgrp["vars"][vn].size)
                mapped_total += layer_params

            if cn in (
                "Normalization",
                "BatchNormalization",
                "LayerNormalization",
                "GroupNormalization",
                "ReLU",
                "Activation",
                "InverseSpectrum2D",
                "SqrtTransform",
                "Log1pTransform",
                "Rescaling",
            ) or cn in TRAIN_ONLY_LAYERS:
                out_shape = in_shapes[0]
            elif cn == "AddCoords2D":
                ch = c.get("channels") or ["u", "v", "r"]
                h, w, ch0 = in_shapes[0]
                out_shape = (h, w, ch0 + len(ch))
            elif cn in ("AddPolarCoords2D", "AddPolarGridCoords2D"):
                h, w, ch0 = in_shapes[0]
                out_shape = (h, w, ch0 + 3)
            elif cn == "ChannelRepeat3":
                h, w, _ = in_shapes[0]
                out_shape = (h, w, 3)
            elif cn == "HalfPlaneSlice":
                h, w, ch0 = in_shapes[0]
                out_shape = (h // 2 + 1, w, ch0)
            elif cn == "SpectralInverse2D":
                # Reads channel 0 only and returns one channel (out[..., None]).
                h, w, _ = in_shapes[0]
                out_shape = (h, w, 1)
            elif cn == "InnerDiskExtract":
                # Same mask as the layer's build(): r <= radius, upper half-plane plus
                # the left half of the centre row (one pixel of each symmetric pair).
                h, w, ch0 = in_shapes[0]
                rad = float(c.get("radius", 8.0))
                n_pix = sum(
                    1
                    for yy in range(h)
                    for xx in range(w)
                    if math.sqrt((yy - h // 2) ** 2 + (xx - w // 2) ** 2) <= rad
                    and (yy < h // 2 or (yy == h // 2 and xx <= w // 2))
                )
                out_shape = (n_pix * ch0,)
            elif cn == "CenterCrop2D":
                cs = int(c["crop_size"])
                out_shape = (cs, cs, in_shapes[0][2])
            elif cn == "PolarHalfPlane2D":
                out_shape = (int(c["n_radii"]), int(c["n_angles"]), in_shapes[0][2])
            elif cn == "CircularAnglePad2D":
                h, w, ch0 = in_shapes[0]
                out_shape = (h + 2 * int(c["pad_r"]), w + 2 * int(c["pad_theta"]), ch0)
            elif cn == "ZeroPadding2D":
                h, w, ch0 = in_shapes[0]
                pad = c["padding"]
                if isinstance(pad, int):
                    pt = pb = pl = pr = pad
                else:
                    (pt, pb), (pl, pr) = pad
                out_shape = (h + pt + pb, w + pl + pr, ch0)
            elif cn == "Resizing":
                out_shape = (int(c["height"]), int(c["width"]), in_shapes[0][2])
            elif cn in ("Conv2D", "SeparableConv2D"):
                h, w, _ = in_shapes[0]
                kh, kw = c["kernel_size"]
                sh, sw = c["strides"]
                dh, dw = c.get("dilation_rate", [1, 1])
                pad = c.get("padding", "valid")
                out_shape = (conv_dim(h, kh, sh, dh, pad), conv_dim(w, kw, sw, dw, pad), int(c["filters"]))
            elif cn == "DepthwiseConv2D":
                h, w, ch0 = in_shapes[0]
                kh, kw = c["kernel_size"]
                sh, sw = c["strides"]
                dh, dw = c.get("dilation_rate", [1, 1])
                pad = c.get("padding", "valid")
                dm = int(c.get("depth_multiplier", 1))
                out_shape = (conv_dim(h, kh, sh, dh, pad), conv_dim(w, kw, sw, dw, pad), ch0 * dm)
            elif cn in ("MaxPooling2D", "AveragePooling2D"):
                h, w, ch0 = in_shapes[0]
                kh, kw = c["pool_size"]
                sh, sw = c["strides"]
                pad = c.get("padding", "valid")
                out_shape = (conv_dim(h, kh, sh, 1, pad), conv_dim(w, kw, sw, 1, pad), ch0)
            elif cn in ("GlobalAveragePooling2D", "GlobalMaxPooling2D"):
                ch0 = in_shapes[0][-1]
                out_shape = (1, 1, ch0) if c.get("keepdims", False) else (ch0,)
            elif cn == "CompactSecondOrderPool":
                ch0 = in_shapes[0][-1]
                out_shape = (ch0 * ch0,)
            elif cn == "Flatten":
                prod = 1
                for d in in_shapes[0]:
                    prod *= d
                out_shape = (prod,)
            elif cn == "Dense":
                out_shape = in_shapes[0][:-1] + (int(c["units"]),)
            elif cn == "Concatenate":
                ax = c.get("axis", -1)
                ndim = len(in_shapes[0])
                if ax < 0:
                    ax += ndim
                out_l = list(in_shapes[0])
                out_l[ax] = sum(s[ax] for s in in_shapes)
                out_shape = tuple(out_l)
            elif cn in ("Add", "Multiply", "Average"):
                out_shape = broadcast_shape(in_shapes)
            else:
                raise ValueError(f"Unhandled layer class: {cn}")

        raw_shapes[nm] = out_shape

        if cn in TRAIN_ONLY_LAYERS:
            assert layer_params == 0, f"Training-only layer {nm} unexpectedly has {layer_params} params"
            src = inb_pairs[0][0]
            while src in skip_map:
                src = skip_map[src]
            skip_map[nm] = src
            continue

        resolved_names = []
        for s_name, _ in inb_pairs:
            while s_name in skip_map:
                s_name = skip_map[s_name]
            resolved_names.append(s_name)

        rec: dict[str, Any] = {
            "name": nm,
            "cls": cn,
            "kind": layer_kind(cn),
            "inShape": list(in_shapes[0]) if len(in_shapes) == 1 else [list(s) for s in in_shapes],
            "outShape": list(out_shape),
            "params": layer_params,
            "trainable": bool(c.get("trainable", True)),
            "inNames": resolved_names,
            "meta": extract_layer_meta(layer),
        }
        if sub_layers_parsed is not None:
            rec["subLayerCount"] = sub_total_layers
            rec["subTrainableCount"] = sub_trainable_layers
            rec["subLayers"] = sub_layers_parsed
        if cn == "InnerDiskExtract":
            rec["meta"]["nPixels"] = out_shape[0] // in_shapes[0][2]
        kept_records.append(rec)

    name_to_idx = {r["name"]: i for i, r in enumerate(kept_records)}
    for i, r in enumerate(kept_records):
        r["idx"] = i
        r["inbounds"] = [name_to_idx[n] for n in r.pop("inNames")]

    ol = model_cfg["config"]["output_layers"]
    out_layer_name = ol[0] if isinstance(ol[0], str) else ol[0][0]
    return kept_records, mapped_total, raw_shapes[out_layer_name]


def summarize_mobilenet_backbone(sub_layers: list[dict[str, Any]], frozen: bool) -> list[dict[str, Any]]:
    """Condense MobileNetV3Small's 88 or 175 internal layers into clean resolution stages."""
    stages: list[dict[str, Any]] = []
    cur_res: tuple[int, ...] | None = None
    cur_layers: list[dict[str, Any]] = []
    for sl in sub_layers:
        if sl["cls"] == "InputLayer":
            continue
        sh = tuple(sl["outShape"])
        # Ignore ZeroPadding2D, Rescaling, and 1x1 SE blocks when detecting stage transitions.
        if sl["cls"] in ("ZeroPadding2D", "Rescaling") or (len(sh) == 3 and sh[:2] == (1, 1)):
            cur_layers.append(sl)
            continue
        res = sh[:2] if len(sh) == 3 else (0, 0)
        if cur_res is None:
            cur_res = res
        if res != cur_res and len(cur_layers) > 0:
            stages.append({"res": cur_res, "layers": cur_layers})
            cur_layers = []
            cur_res = res
        cur_layers.append(sl)
    if cur_layers:
        stages.append({"res": cur_res, "layers": cur_layers})

    steps: list[dict[str, Any]] = []
    tag = "Frozen" if frozen else "Fine-tuned"
    for i, st in enumerate(stages):
        ls = st["layers"]
        params = sum(x["params"] for x in ls)
        last_3d = next(
            (x["outShape"] for x in reversed(ls) if len(x["outShape"]) == 3 and x["outShape"][0] > 1 and x["cls"] != "ZeroPadding2D"),
            ls[-1]["outShape"],
        )
        n_dw = sum(1 for x in ls if x["cls"] == "DepthwiseConv2D")
        n_conv = sum(1 for x in ls if x["cls"] == "Conv2D")
        n_bn = sum(1 for x in ls if x["cls"] == "BatchNormalization")
        if i == 0:
            label = f"MNV3 stem ({tag})"
            short = f"MNV3 stem"
        else:
            label = f"MNV3 stage {i} ({n_dw} DW, {tag})"
            short = f"MNV3 S{i}"
        steps.append(
            {
                "label": label,
                "short": short,
                "cls": "MobileNetV3Block",
                "kind": "pretrained",
                "outShape": last_3d,
                "params": params,
                "frozen": frozen,
                "detail": f"{len(ls)} internal layers ({n_conv} Conv2D, {n_dw} DepthwiseConv2D, {n_bn} BN); {'weights frozen (ImageNet)' if frozen else 'weights unfrozen and fine-tuned'}.",
                "branch": "main",
                "skipFrom": None,
            }
        )
    return steps


def build_visual_steps(
    layers: list[dict[str, Any]],
    diagram_kind: str,
    arch_id: str,
) -> list[dict[str, Any]]:
    """Convert raw inference layers into clean, exact-parameter diagram steps.

    Every visual step's parameters sum to the exact model total_params (asserted).
    """
    steps: list[dict[str, Any]] = []

    # 1. Packaged ensembles (2 or 3 Functional member models averaged at the end)
    if diagram_kind == "ensemble":
        inp = layers[0]
        steps.append(
            {
                "label": "Input spectrum",
                "short": "Input",
                "cls": "InputLayer",
                "kind": "input",
                "outShape": inp["outShape"],
                "params": 0,
                "detail": "Single-channel 32x32 centred Fourier magnitude spectrum fed to every ensemble member.",
                "branch": "shared",
                "skipFrom": None,
            }
        )
        members = [l for l in layers if l["cls"] == "Functional"]
        branch_names = ["top", "bottom"] if len(members) == 2 else ["top", "mid", "bottom"]
        for m_idx, mem in enumerate(members):
            bname = branch_names[m_idx]
            subs = mem["subLayers"]
            has_inv = any(sl["cls"] == "InverseSpectrum2D" for sl in subs)
            has_crop = next((sl["meta"]["cropSize"] for sl in subs if sl["cls"] == "CenterCrop2D"), None)
            has_res = any(sl["cls"] == "Add" for sl in subs)
            convs = [sl for sl in subs if sl["cls"] == "Conv2D"]
            widths = sorted({sl["meta"]["filters"] for sl in convs if sl["meta"].get("kernel") == [3, 3]})
            w_str = "-".join(str(w) for w in widths) if widths else ""
            # Emit 2 crisp stages per member: Input/Transform + Backbone -> 9 probs
            prep_params = sum(sl["params"] for sl in subs if sl["kind"] in ("input", "transform"))
            prep_shape = next(
                (sl["outShape"] for sl in reversed(subs) if sl["kind"] == "transform"),
                subs[0]["outShape"],
            )
            domain_label = "Sq-inv (autocorr)" if has_inv else (f"Crop {has_crop}x{has_crop}" if has_crop else "Spectrum")
            steps.append(
                {
                    "label": f"Member {m_idx + 1}: {domain_label}",
                    "short": f"M{m_idx + 1} {domain_label}",
                    "cls": "InverseSpectrum2D" if has_inv else ("CenterCrop2D" if has_crop else "AddCoords2D"),
                    "kind": "transform",
                    "outShape": prep_shape,
                    "params": prep_params,
                    "detail": f"Member {m_idx + 1} ({mem['name']}): prepares {domain_label.lower()} input with train-adapted Normalization and (u, v, r) coordinates.",
                    "branch": bname,
                    "skipFrom": None,
                }
            )
            body_params = mem["params"] - prep_params
            arch_tag = f"ResNet {w_str}" if has_res else f"Conv {w_str}"
            steps.append(
                {
                    "label": f"Member {m_idx + 1}: {arch_tag}",
                    "short": f"M{m_idx + 1} {arch_tag}",
                    "cls": "Functional",
                    "kind": "conv",
                    "outShape": mem["outShape"],
                    "params": body_params,
                    "detail": f"Independent 3-stage {arch_tag} network ({len(subs)} layers) producing its own 9-class probabilities.",
                    "branch": bname,
                    "skipFrom": None,
                }
            )
        avg = layers[-1]
        steps.append(
            {
                "label": f"Average ({len(members)} members)",
                "short": "Average",
                "cls": "Average",
                "kind": "merge",
                "outShape": avg["outShape"],
                "params": avg["params"],
                "detail": f"Built-in Keras Average layer averages the {len(members)} members' 9-class probability vectors inside one saved .keras model.",
                "branch": "merge",
                "skipFrom": None,
            }
        )
        return steps

    # 2. Pretrained MobileNetV3Small
    if diagram_kind == "pretrained":
        for l in layers:
            if l["cls"] == "Functional":
                frozen = l["subTrainableCount"] == 0 or not l["trainable"]
                steps.extend(summarize_mobilenet_backbone(l["subLayers"], frozen=frozen))
            else:
                steps.append(_single_layer_step(l))
        return steps

    # 3. Dual-branch fused models (two separate conv stems concatenated at GAP)
    if diagram_kind == "dual_branch":
        # Walk layers and assign each to shared, top (branch A), bottom (branch B), or merge.
        concat_idx = next(i for i, l in enumerate(layers) if l["cls"] == "Concatenate")
        c_in = layers[concat_idx]["inbounds"]
        # Trace ancestors of each concat input back to the InputLayer (idx 0)
        def ancestors(start_idx: int) -> set[int]:
            seen = {start_idx}
            stack = [start_idx]
            while stack:
                u = stack.pop()
                for p in layers[u]["inbounds"]:
                    if p != 0 and p not in seen:
                        seen.add(p)
                        stack.append(p)
            return seen

        top_set = ancestors(c_in[0])
        bot_set = ancestors(c_in[1])

        def condense_branch(indices: list[int], bname: str, btitle: str) -> list[dict[str, Any]]:
            blayers = [layers[i] for i in sorted(indices)]
            out_s: list[dict[str, Any]] = []
            # Group transforms at front, then each spatial stage (32x32, 16x16, 8x8), then GAP
            trans = [x for x in blayers if x["kind"] == "transform"]
            if trans:
                out_s.append(
                    {
                        "label": f"{btitle} input prep",
                        "short": f"{btitle} prep",
                        "cls": trans[0]["cls"],
                        "kind": "transform",
                        "outShape": trans[-1]["outShape"],
                        "params": sum(x["params"] for x in trans),
                        "detail": " -> ".join(f"{x['cls']}" for x in trans) + f" yielding shape {trans[-1]['outShape']}.",
                        "branch": bname,
                        "skipFrom": None,
                    }
                )
            body = [x for x in blayers if x["kind"] not in ("transform", "head_pool")]
            # Group body layers by spatial resolution
            groups: list[list[dict[str, Any]]] = []
            cur_g: list[dict[str, Any]] = []
            for x in body:
                cur_g.append(x)
                if x["cls"] == "MaxPooling2D":
                    groups.append(cur_g)
                    cur_g = []
            if cur_g:
                groups.append(cur_g)
            for gi, grp in enumerate(groups, 1):
                has_skip = any(x["cls"] == "Add" for x in grp)
                has_pool = any(x["cls"] == "MaxPooling2D" for x in grp)
                convs = [x for x in grp if x["cls"] == "Conv2D" and x["meta"].get("kernel") != [1, 1]]
                f_last = convs[-1]["meta"]["filters"] if convs else grp[-1]["outShape"][-1]
                out_s.append(
                    {
                        "label": f"{btitle} stage {gi} ({'Res ' if has_skip else ''}{f_last})",
                        "short": f"{btitle} S{gi} ({f_last})",
                        "cls": "ResidualStage" if has_skip else "ConvStage",
                        "kind": "conv",
                        "outShape": grp[-1]["outShape"],
                        "params": sum(x["params"] for x in grp),
                        "detail": f"{len(convs)} 3x3 convs at {f_last} channels" + (" with 1x1 residual skip" if has_skip else "") + (" + 2x2 MaxPool" if has_pool else "") + ".",
                        "branch": bname,
                        "skipFrom": None,
                        "hasSkip": has_skip,
                    }
                )
            pool_heads = [x for x in blayers if x["kind"] == "head_pool"]
            for ph in pool_heads:
                s = _single_layer_step(ph)
                s["branch"] = bname
                s["short"] = f"{btitle} GAP"
                out_s.append(s)
            return out_s

        steps.append({**_single_layer_step(layers[0]), "branch": "shared"})
        # Determine readable branch names
        top_has_inv = any(layers[i]["cls"] == "InverseSpectrum2D" for i in top_set)
        bot_has_inv = any(layers[i]["cls"] == "InverseSpectrum2D" for i in bot_set)
        bot_has_zoom = any(layers[i]["cls"] == "Resizing" for i in bot_set)
        top_has_zoom = any(layers[i]["cls"] == "Resizing" for i in top_set)
        top_name = "Autocorr" if top_has_inv else ("Zoom" if top_has_zoom else "Spectrum")
        bot_name = "Autocorr" if bot_has_inv else ("Zoom" if bot_has_zoom else "Spectrum")
        steps.extend(condense_branch(list(top_set), "top", top_name))
        steps.extend(condense_branch(list(bot_set), "bottom", bot_name))
        for i in range(concat_idx, len(layers)):
            s = _single_layer_step(layers[i])
            s["branch"] = "merge"
            steps.append(s)
        return steps

    # 3b. Step 5 stages 5I to 5K: fixed inner-disk branch, BN-folded backbones, and
    #     convnets whose activation is a separate layer after each convolution.
    #     (diagram_kind keeps naming the backbone family, so the disk branch is detected by its layer.)
    if any(l["cls"] == "InnerDiskExtract" for l in layers):
        return _disk_branch_steps(layers, arch_id)
    if (
        diagram_kind in ("linear_cnn", "xception", "residual")
        and _conv_act_pairs(layers)
        and not any(l["cls"] == "BatchNormalization" for l in layers)
    ):
        return _condense_chain(layers, layers, arch_id, "main")

    # 4. Deep residual / Xception / ConvNeXt / SE / BN-2x2 models: group into clean blocks
    #    while keeping simple <= 14-layer models completely layer-by-layer!
    if len(layers) <= 14 and diagram_kind not in ("residual", "xception", "convnext"):
        for l in layers:
            steps.append(_single_layer_step(l))
        return steps

    # For models with residual Add / Xception / ConvNeXt / Polar circular pads / BN stacks:
    # Build clean block-level steps where every layer is accounted for once (exact param sum).
    if diagram_kind == "polar":
        # Merge CircularAnglePad2D + Conv2D pairs into one step each!
        i = 0
        while i < len(layers):
            l = layers[i]
            if l["cls"] == "CircularAnglePad2D" and i + 1 < len(layers) and layers[i + 1]["cls"] == "Conv2D":
                c_layer = layers[i + 1]
                s = _single_layer_step(c_layer)
                s["label"] = f"CircPad + Conv 3x3 ({c_layer['meta']['filters']})"
                s["short"] = f"CircConv {c_layer['meta']['filters']}"
                s["params"] = l["params"] + c_layer["params"]
                s["detail"] = f"Circular angle wrap padding (pad_r={l['meta']['padR']}, pad_theta={l['meta']['padTheta']}) followed by valid 3x3 Conv2D ({c_layer['meta']['filters']} filters)."
                steps.append(s)
                i += 2
            else:
                steps.append(_single_layer_step(l))
                i += 1
        return steps

    if diagram_kind == "bilinear":
        # Keep linear backbone through conv2d_5, then show GAP & 1x1->SecondOrderPool -> Concat -> Dense
        for l in layers:
            s = _single_layer_step(l)
            if l["name"] in ("bilin_proj", "second_order_pool"):
                s["branch"] = "bottom"
            elif l["cls"] == "GlobalAveragePooling2D":
                s["branch"] = "top"
            elif l["cls"] in ("Concatenate", "Dense"):
                s["branch"] = "merge"
            else:
                s["branch"] = "shared"
            steps.append(s)
        return steps

    # Residual / Xception / ConvNeXt / 2x2_bn / SE / GAP+GMP / inv_concat:
    # Group front transforms (including early channel-concat before first conv) individually.
    i = 0
    while i < len(layers) and layers[i]["kind"] in ("input", "transform", "merge"):
        if layers[i]["kind"] == "merge" and any(l["cls"] == "Conv2D" for l in layers[:i]):
            break
        steps.append(_single_layer_step(layers[i]))
        i += 1

    # Tail: GAP/GMP/Concat/LayerNorm(1D)/Dense at end
    tail_start = len(layers)
    while tail_start > i and (
        layers[tail_start - 1]["kind"] in ("head_pool", "dense")
        or (layers[tail_start - 1]["cls"] == "Concatenate")
        or (layers[tail_start - 1]["cls"] == "LayerNormalization" and len(layers[tail_start - 1]["outShape"]) == 1)
    ):
        tail_start -= 1

    body = layers[i:tail_start]
    # Split body into blocks at MaxPooling2D, or Add (residual block end), or ConvNeXt/Xception block ends.
    # For ResNet-20 (75 layers, 9 residual blocks across 3 stages), group by spatial stage so diagram stays ~9 steps!
    if "resnet20" in arch_id:
        # Group into stem + 3 stages (32x32, 16x16, 8x8)
        stage_groups: list[tuple[str, list[dict[str, Any]]]] = []
        # Stem: up to first layer before first Add block starts (usually conv + bn + relu = 3 layers, or 1 conv for preact)
        first_add = next(idx for idx, x in enumerate(body) if x["cls"] == "Add")
        # Stem ends at first inbound of the first residual branch
        stem_end = 1 if "preact" in arch_id else 3
        stage_groups.append(("Stem", body[:stem_end]))
        rem = body[stem_end:]
        cur_res: tuple[int, int] | None = None
        cur_blk: list[dict[str, Any]] = []
        s_num = 0
        for x in rem:
            res = tuple(x["outShape"][:2])
            # Detect start of a new resolution stage (stride-2 conv or projection)
            if cur_res is None:
                cur_res = res
                s_num = 1
            elif res != cur_res and x["cls"] in ("Conv2D",):
                stage_groups.append((f"Stage {s_num}", cur_blk))
                cur_blk = []
                cur_res = res
                s_num += 1
            cur_blk.append(x)
        if cur_blk:
            stage_groups.append((f"Stage {s_num}", cur_blk))
        for label_prefix, grp in stage_groups:
            n_adds = sum(1 for x in grp if x["cls"] == "Add")
            n_bn = sum(1 for x in grp if x["cls"] == "BatchNormalization")
            c_out = grp[-1]["outShape"][-1]
            h_out, w_out = grp[-1]["outShape"][:2]
            if n_adds == 0:
                steps.append(
                    {
                        "label": f"Stem Conv 3x3 ({c_out})" + (" + BN" if n_bn else ""),
                        "short": f"Stem ({c_out})",
                        "cls": "Conv2D",
                        "kind": "conv",
                        "outShape": grp[-1]["outShape"],
                        "params": sum(x["params"] for x in grp),
                        "detail": f"Initial 3x3 convolution producing {h_out}x{w_out}x{c_out} feature map.",
                        "branch": "main",
                        "skipFrom": None,
                    }
                )
            else:
                style = "pre-act residual" if "preact" in arch_id else "BN residual"
                steps.append(
                    {
                        "label": f"{label_prefix}: {n_adds} {style} blocks ({c_out})",
                        "short": f"{label_prefix} ({n_adds}xRes {c_out})",
                        "cls": "ResidualStage",
                        "kind": "conv",
                        "outShape": grp[-1]["outShape"],
                        "params": sum(x["params"] for x in grp),
                        "detail": f"{n_adds} residual blocks ({len(grp)} layers, {n_bn} BatchNorm) at {h_out}x{w_out}x{c_out} with skip additions.",
                        "branch": "main",
                        "skipFrom": None,
                        "hasSkip": True,
                        "hasBN": n_bn > 0,
                    }
                )
    elif diagram_kind == "xception":
        # Stem + each SeparableConv2D residual block (ends at Add) + exit conv
        cur_grp: list[dict[str, Any]] = []
        blk_idx = 0
        for x in body:
            cur_grp.append(x)
            if x["cls"] == "Add":
                blk_idx += 1
                n_sep = sum(1 for y in cur_grp if y["cls"] == "SeparableConv2D")
                n_bn = sum(1 for y in cur_grp if y["cls"] == "BatchNormalization")
                c_out = cur_grp[-1]["outShape"][-1]
                # If this is block 1 and starts with stem Conv2D before SeparableConv2D, split stem out
                first_sep_idx = next((idx for idx, y in enumerate(cur_grp) if y["cls"] == "SeparableConv2D"), 0)
                if blk_idx == 1 and first_sep_idx >= 3:
                    # Stem is conv + bn + relu (first 3 layers)
                    stem = cur_grp[:3]
                    blk = cur_grp[3:]
                    steps.append(
                        {
                            "label": f"Stem Conv + BN ({stem[-1]['outShape'][-1]})",
                            "short": f"Stem ({stem[-1]['outShape'][-1]})",
                            "cls": "Conv2D",
                            "kind": "conv",
                            "outShape": stem[-1]["outShape"],
                            "params": sum(y["params"] for y in stem),
                            "detail": "Entry 3x3 Conv2D + BatchNorm + ReLU.",
                            "branch": "main",
                            "skipFrom": None,
                            "hasBN": True,
                        }
                    )
                    cur_grp = blk
                n_sep = sum(1 for y in cur_grp if y["cls"] == "SeparableConv2D")
                n_bn = sum(1 for y in cur_grp if y["cls"] == "BatchNormalization")
                steps.append(
                    {
                        "label": f"SepConv block {blk_idx} + skip ({c_out})",
                        "short": f"SepRes {blk_idx} ({c_out})",
                        "cls": "SeparableResBlock",
                        "kind": "conv",
                        "outShape": cur_grp[-1]["outShape"],
                        "params": sum(y["params"] for y in cur_grp),
                        "detail": f"{n_sep} depthwise-separable 3x3 convs, {n_bn} BatchNorm, 3x3 MaxPool + 1x1 stride-2 skip projection.",
                        "branch": "main",
                        "skipFrom": None,
                        "hasSkip": True,
                        "hasBN": n_bn > 0,
                    }
                )
                cur_grp = []
        if cur_grp:
            c_out = cur_grp[-1]["outShape"][-1]
            steps.append(
                {
                    "label": f"Exit SepConv + BN ({c_out})",
                    "short": f"Exit Sep ({c_out})",
                    "cls": "SeparableConv2D",
                    "kind": "conv",
                    "outShape": cur_grp[-1]["outShape"],
                    "params": sum(y["params"] for y in cur_grp),
                    "detail": "Final depthwise-separable 3x3 convolution + BatchNorm + ReLU before global pooling.",
                    "branch": "main",
                    "skipFrom": None,
                    "hasBN": any(y["cls"] == "BatchNormalization" for y in cur_grp),
                }
            )
    elif diagram_kind == "convnext":
        # Group ConvNeXt blocks between spatial downsampling layers
        groups = []
        cur_g = []
        cur_res = tuple(body[0]["outShape"][:2])
        for x in body:
            res = tuple(x["outShape"][:2])
            if res != cur_res and cur_g:
                groups.append(cur_g)
                cur_g = []
                cur_res = res
            cur_g.append(x)
        if cur_g:
            groups.append(cur_g)
        for gi, grp in enumerate(groups, 1):
            n_dw = sum(1 for y in grp if y["cls"] == "DepthwiseConv2D")
            n_ln = sum(1 for y in grp if y["cls"] == "LayerNormalization")
            c_out = grp[-1]["outShape"][-1]
            steps.append(
                {
                    "label": f"ConvNeXt stage {gi} ({n_dw}x DW7x7, {c_out})",
                    "short": f"CNX S{gi} ({c_out})",
                    "cls": "ConvNeXtStage",
                    "kind": "conv",
                    "outShape": grp[-1]["outShape"],
                    "params": sum(y["params"] for y in grp),
                    "detail": f"ConvNeXt-style blocks with {n_dw} depthwise convs, {n_ln} LayerNorm, 1x1 inverted bottlenecks, and residual adds.",
                    "branch": "main",
                    "skipFrom": None,
                    "hasSkip": any(y["cls"] == "Add" for y in grp),
                }
            )
    else:
        # 2x2_bn, 2x2_res, 2x2_bn_res, explore_res_*, SE, GN, LN, k5stem, strided:
        # Group each stage cleanly into Conv/Res block + optional MaxPool2D
        cur_grp = []
        stage_idx = 0
        for x in body:
            if x["cls"] == "MaxPooling2D":
                if cur_grp:
                    stage_idx += 1
                    steps.append(_summarize_stage_block(cur_grp, stage_idx))
                    cur_grp = []
                steps.append(_single_layer_step(x))
            else:
                # For strided residual (no MaxPool2D), split when spatial resolution halves
                if cur_grp and len(x["outShape"]) == 3 and x["outShape"][0] > 1:
                    prev_3d = next((y["outShape"] for y in reversed(cur_grp) if len(y["outShape"]) == 3 and y["outShape"][0] > 1), None)
                    if prev_3d and tuple(x["outShape"][:2]) != tuple(prev_3d[:2]) and any(y["cls"] == "Add" for y in cur_grp):
                        stage_idx += 1
                        steps.append(_summarize_stage_block(cur_grp, stage_idx))
                        cur_grp = []
                cur_grp.append(x)
        if cur_grp:
            stage_idx += 1
            steps.append(_summarize_stage_block(cur_grp, stage_idx))

    # Tail layers
    for l in layers[tail_start:]:
        steps.append(_single_layer_step(l))

    return steps


ACT_NAMES = {"relu": "ReLU", "gelu": "GELU", "silu": "SiLU", "softmax": "softmax", "sigmoid": "sigmoid", "tanh": "tanh"}


def _conv_act_pairs(layers: list[dict[str, Any]]) -> dict[int, int]:
    """Map conv layer idx -> idx of the standalone Activation layer that completes it."""
    consumers: Counter[int] = Counter(p for l in layers for p in l["inbounds"])
    pairs: dict[int, int] = {}
    for l in layers:
        if l["cls"] != "Activation" or len(l["inbounds"]) != 1:
            continue
        src = layers[l["inbounds"][0]]
        if src["cls"] in ("Conv2D", "SeparableConv2D") and "activation" not in src["meta"] and consumers[src["idx"]] == 1:
            pairs[src["idx"]] = l["idx"]
    return pairs


def _fused_conv_step(conv: dict[str, Any], act: dict[str, Any]) -> dict[str, Any]:
    """One diagram step for Conv2D(linear) followed by its own Activation layer."""
    s = _single_layer_step(conv)
    act_name = ACT_NAMES.get(act["meta"]["activation"], act["meta"]["activation"])
    assert s["detail"].endswith(" with ReLU activation."), s["detail"]
    s["detail"] = s["detail"][: -len(" with ReLU activation.")] + f", followed by a separate {act_name} Activation layer (drawn as one step)."
    s["params"] = conv["params"] + act["params"]
    s["outShape"] = act["outShape"]
    return s


def _condense_chain(
    chain: list[dict[str, Any]],
    layers: list[dict[str, Any]],
    arch_id: str,
    branch: str,
) -> list[dict[str, Any]]:
    """Diagram steps for one path of a Stage 5I to 5K model (every layer counted once).

    `chain` is the path's layers in graph order; `layers` is the whole model (needed to
    pair each linear convolution with its standalone Activation layer).
    """
    pairs = _conv_act_pairs(layers)
    act_of = {c: a for c, a in pairs.items()}
    fused_acts = set(pairs.values())
    folded_bn = arch_id.startswith("5ibn_")
    fold_note = " BatchNorm was folded into the convolution weights before saving, so no BatchNorm layer remains." if folded_bn else ""

    n_front = 0
    while n_front < len(chain) and chain[n_front]["kind"] in ("input", "transform"):
        n_front += 1
    n_tail = len(chain)
    while n_tail > n_front and chain[n_tail - 1]["kind"] in ("head_pool", "dense"):
        n_tail -= 1
    front, body, tail = chain[:n_front], chain[n_front:n_tail], chain[n_tail:]

    steps: list[dict[str, Any]] = [_single_layer_step(l) for l in front]

    def plain_steps(seq: list[dict[str, Any]]) -> list[dict[str, Any]]:
        out = []
        for x in seq:
            if x["idx"] in fused_acts:
                continue
            if x["idx"] in act_of:
                out.append(_fused_conv_step(x, layers[act_of[x["idx"]]]))
            else:
                out.append(_single_layer_step(x))
        return out

    def res_of(x: dict[str, Any]) -> tuple[int, int]:
        return (x["outShape"][0], x["outShape"][1])

    add_pos = [i for i, x in enumerate(body) if x["cls"] == "Add"]
    if not add_pos:
        steps.extend(plain_steps(body))
    elif any(x["cls"] == "SeparableConv2D" for x in body):
        # Mini-Xception: plain stem convolutions, then one step per separable residual block.
        first_sep = next(i for i, x in enumerate(body) if x["cls"] == "SeparableConv2D")
        steps.extend(plain_steps(body[:first_sep]))
        cur: list[dict[str, Any]] = []
        blk_idx = 0
        rest = body[first_sep:]
        for j, x in enumerate(rest):
            cur.append(x)
            is_add = x["cls"] == "Add"
            next_is_act = j + 1 < len(rest) and rest[j + 1]["cls"] == "Activation" and rest[j + 1]["inbounds"] == [x["idx"]]
            closes = (is_add and not next_is_act) or (
                x["cls"] == "Activation" and len(cur) >= 2 and cur[-2]["cls"] == "Add"
            )
            if not closes:
                continue
            blk_idx += 1
            n_sep = sum(1 for y in cur if y["cls"] == "SeparableConv2D")
            pools = [y for y in cur if y["cls"] == "MaxPooling2D"]
            projs = [y for y in cur if y["cls"] == "Conv2D" and y["meta"]["kernel"] == [1, 1]]
            assert len(projs) == 1 and len(cur) == n_sep + len(pools) + 1 + sum(1 for y in cur if y["cls"] in ("Add", "Activation")), (
                f"Unexpected separable block layout in {arch_id}: {[y['cls'] for y in cur]}"
            )
            c_out = cur[-1]["outShape"][-1]
            proj_stride = (projs[0]["meta"].get("strides") or [1, 1])[0]
            if pools:
                p = pools[0]["meta"]
                down = f"a {p['pool'][0]}x{p['pool'][1]} stride-{p['strides'][0]} MaxPool on the main path and a 1x1 stride-{proj_stride} convolution on the skip path"
            else:
                down = "no pooling on the main path and a 1x1 convolution on the skip path"
            steps.append(
                {
                    "label": f"SepConv block {blk_idx} + skip ({c_out})",
                    "short": f"SepRes {blk_idx} ({c_out})",
                    "cls": "SeparableResBlock",
                    "kind": "conv",
                    "outShape": cur[-1]["outShape"],
                    "params": sum(y["params"] for y in cur),
                    "detail": f"{n_sep} depthwise-separable 3x3 convolutions ({c_out} channels) with {down}; the two paths are added and passed through ReLU.{fold_note}",
                    "branch": "main",
                    "skipFrom": None,
                    "hasSkip": True,
                    "hasBN": False,
                }
            )
            cur = []
        assert not cur, f"Layers left over after the last separable block in {arch_id}: {[y['cls'] for y in cur]}"
    else:
        # CIFAR-style residual stack: stem, then one step per spatial resolution.
        first_add = body[add_pos[0]]
        stem_last_idx = min(first_add["inbounds"])
        stem = [x for x in body if x["idx"] <= stem_last_idx]
        steps.extend(plain_steps(stem))
        groups: list[list[dict[str, Any]]] = []
        cur = []
        for x in body[len(stem):]:
            if cur and x["cls"] == "Conv2D" and res_of(x) != res_of(cur[-1]) and x["inbounds"] == [cur[-1]["idx"]]:
                groups.append(cur)
                cur = []
            cur.append(x)
        if cur:
            groups.append(cur)
        for gi, grp in enumerate(groups, 1):
            n_adds = sum(1 for y in grp if y["cls"] == "Add")
            n_conv3 = sum(1 for y in grp if y["cls"] == "Conv2D" and y["meta"]["kernel"] == [3, 3])
            projs = [y for y in grp if y["cls"] == "Conv2D" and y["meta"]["kernel"] == [1, 1]]
            assert n_adds >= 1 and n_conv3 == 2 * n_adds, f"Unexpected residual stage layout in {arch_id}"
            h_out, w_out, c_out = grp[-1]["outShape"]
            proj_txt = ""
            if projs:
                st = (projs[0]["meta"].get("strides") or [1, 1])[0]
                proj_txt = f"; the first block halves the resolution with stride-{st} convolutions and a 1x1 stride-{st} skip projection" if st > 1 else "; the first block uses a 1x1 skip projection"
            steps.append(
                {
                    "label": f"Stage {gi}: {n_adds} residual blocks ({c_out})",
                    "short": f"Stage {gi} ({n_adds}xRes {c_out})",
                    "cls": "ResidualStage",
                    "kind": "conv",
                    "outShape": grp[-1]["outShape"],
                    "params": sum(y["params"] for y in grp),
                    "detail": f"{n_adds} residual blocks ({n_conv3} 3x3 convolutions, {len(grp)} layers) at {h_out}x{w_out}x{c_out} with skip additions{proj_txt}.{fold_note}",
                    "branch": "main",
                    "skipFrom": None,
                    "hasSkip": True,
                    "hasBN": False,
                }
            )

    steps.extend(_single_layer_step(l) for l in tail)
    for s in steps:
        s["branch"] = branch
    return steps


def _disk_branch_steps(layers: list[dict[str, Any]], arch_id: str) -> list[dict[str, Any]]:
    """Champion-style models: a convolutional path on the inverse-FFT input (top track)
    beside a fixed inner-disk frequency branch (bottom track), concatenated before softmax."""
    concat_idx = next(i for i, l in enumerate(layers) if l["cls"] == "Concatenate")
    c_in = layers[concat_idx]["inbounds"]
    assert len(c_in) == 2 and layers[0]["cls"] == "InputLayer", f"Unexpected disk-branch layout in {arch_id}"

    def ancestors(start_idx: int) -> set[int]:
        seen = {start_idx}
        stack = [start_idx]
        while stack:
            u = stack.pop()
            for p in layers[u]["inbounds"]:
                if p != 0 and p not in seen:
                    seen.add(p)
                    stack.append(p)
        return seen

    sets = [ancestors(c_in[0]), ancestors(c_in[1])]
    assert not (sets[0] & sets[1]), f"Disk branch and conv path share layers in {arch_id}"
    disk_i = next(i for i, s in enumerate(sets) if any(layers[j]["cls"] == "InnerDiskExtract" for j in s))
    disk_set, main_set = sets[disk_i], sets[1 - disk_i]
    assert len(disk_set) + len(main_set) + 1 + (len(layers) - concat_idx) == len(layers), (
        f"Layers outside both branches in {arch_id}"
    )

    steps: list[dict[str, Any]] = [{**_single_layer_step(layers[0]), "branch": "shared"}]
    steps.extend(_condense_chain([layers[i] for i in sorted(main_set)], layers, arch_id, "top"))
    for i in sorted(disk_set):
        l = layers[i]
        s = _single_layer_step(l)
        if l["cls"] == "Dense" and not l["trainable"]:
            n_in = l["inShape"][0]
            s["label"] = f"Frozen PCA projection ({n_in} to {l['meta']['units']})"
            s["short"] = f"PCA {l['meta']['units']}"
            s["detail"] = (
                f"Fixed Dense layer ({l['params']:,} non-trainable weights): standardises the {n_in} disk pixels and projects them onto "
                f"{l['meta']['units']} principal components fitted once on clean-band training images; never updated by gradient descent."
            )
            s["frozen"] = True
        elif l["cls"] == "Dense":
            s["label"] = f"Disk Dense {l['meta']['units']} ({l['meta'].get('activation', 'linear')})"
            s["short"] = f"Disk D{l['meta']['units']}"
        s["branch"] = "bottom"
        steps.append(s)
    for i in range(concat_idx, len(layers)):
        s = _single_layer_step(layers[i])
        if layers[i]["cls"] == "Concatenate":
            a, b = (layers[j]["outShape"][-1] for j in c_in)
            s["detail"] = f"Concatenates the {a} pooled convolution features with the {b} inner-disk features into one {a + b}-vector."
        s["branch"] = "merge"
        steps.append(s)
    return steps


def _summarize_stage_block(grp: list[dict[str, Any]], stage_idx: int) -> dict[str, Any]:
    has_skip = any(x["cls"] == "Add" for x in grp)
    has_se = any(x["cls"] == "Multiply" for x in grp)
    has_bn = any(x["cls"] == "BatchNormalization" for x in grp)
    has_gn = any(x["cls"] == "GroupNormalization" for x in grp)
    has_ln = any(x["cls"] == "LayerNormalization" for x in grp)
    norm_tag = "+BN" if has_bn else ("+GN" if has_gn else ("+LN" if has_ln else ""))
    se_tag = "+SE" if has_se else ""
    last_3d = next((x["outShape"] for x in reversed(grp) if len(x["outShape"]) == 3 and x["outShape"][0] > 1), grp[-1]["outShape"])
    c_out = last_3d[-1]
    n_conv3 = sum(1 for x in grp if x["cls"] == "Conv2D" and x["meta"].get("kernel") != [1, 1])
    k5 = any(x["cls"] == "Conv2D" and x["meta"].get("kernel") == [5, 5] for x in grp)
    strided = any(x["cls"] == "Conv2D" and x["meta"].get("strides") == [2, 2] for x in grp)
    kind_name = "Res block" if has_skip else "Conv block"
    if k5:
        kind_name = "5x5 stem Res"
    elif strided:
        kind_name = "Stride-2 Res"
    parts = [f"{n_conv3} spatial convs ({c_out} ch)"]
    if has_bn:
        parts.append("BatchNorm")
    if has_gn:
        parts.append("GroupNorm")
    if has_ln:
        parts.append("LayerNorm")
    if has_se:
        parts.append("Squeeze-and-Excitation")
    if has_skip:
        parts.append("1x1/identity skip Add")
    if strided:
        parts.append("stride-2 downsampling")
    return {
        "label": f"Stage {stage_idx}: {kind_name}{norm_tag}{se_tag} ({c_out})",
        "short": f"S{stage_idx} {'Res' if has_skip else 'Conv'}{norm_tag}{se_tag} {c_out}",
        "cls": "ResidualBlock" if has_skip else "ConvBlock",
        "kind": "conv",
        "outShape": last_3d,
        "params": sum(x["params"] for x in grp),
        "detail": ", ".join(parts) + f" -> {last_3d[0]}x{last_3d[1]}x{last_3d[2]}.",
        "branch": "main",
        "skipFrom": None,
        "hasSkip": has_skip,
        "hasBN": has_bn,
        "hasSE": has_se,
    }


def _single_layer_step(l: dict[str, Any]) -> dict[str, Any]:
    cn = l["class_name"] if "class_name" in l else l["cls"]
    m = l["meta"]
    sh = l["outShape"]
    if cn == "InputLayer":
        label = "5 global stats" if sh == [5] else f"Input ({'x'.join(str(d) for d in sh)})"
        short = "5 stats" if sh == [5] else "Input"
        detail = (
            "Five global summary statistics per image (mean, SD, central share, border mean, line_ratio)."
            if sh == [5]
            else "Single-channel 32x32 centred Fourier magnitude spectrum (float32 in [0, 1])."
        )
    elif cn == "Normalization":
        scope = m.get("scope", "global")
        label = f"Normalization ({scope})"
        short = "Norm"
        detail = f"Train-adapted {scope} z-score standardisation stored inside the saved .keras model."
    elif cn == "AddCoords2D":
        ch = ",".join(m.get("channels", ["u", "v", "r"]))
        label = f"AddCoords2D ({ch})"
        short = f"Coords ({ch})"
        detail = f"Appends fixed frequency-coordinate channels ({ch}) centred at the Fourier origin (16, 16) at zero parameter cost."
    elif cn == "AddPolarCoords2D":
        label = "AddPolarCoords2D (r, 2θ)"
        short = "PolarCoords"
        detail = "Appends radius r, cos(2θ), and sin(2θ) channels matching the spectrum's 180-degree point symmetry."
    elif cn == "AddPolarGridCoords2D":
        label = "AddPolarGridCoords2D"
        short = "PolarGrid"
        detail = "Appends normalised radial and angular coordinate channels onto the 16x64 polar grid."
    elif cn == "InverseSpectrum2D":
        mode = m.get("mode", "autocorr")
        label = "InverseSpectrum2D (sq-inv)" if mode == "autocorr" else "InverseSpectrum2D (zero-phase)"
        short = "Sq-Inv FFT" if mode == "autocorr" else "Zero-Phase"
        detail = (
            "Fixed in-model 2-D inverse FFT of squared input (autocorrelation if raw magnitudes), changing what is local to 3x3 convolutions."
            if mode == "autocorr"
            else "Fixed in-model 2-D inverse FFT of the raw magnitude (zero-phase inverse), zero trainable weights."
        )
    elif cn == "SpectralInverse2D":
        mode = m.get("mode", "lin_exp_ifft")
        k_s = f"{m.get('expK', 6.0):g}"
        l2_s = ", then divides each image by its root-mean-square value (per-image L2 normalisation)" if m.get("perImgL2", True) else ""
        if mode == "lin_exp_ifft":
            label = f"SpectralInverse2D (expm1({k_s}x) + iFFT)"
            short = "Decomp. + iFFT"
            detail = (
                f"Fixed in-model transform with zero weights: undoes the log compression of the stored spectrum with expm1({k_s}x), "
                "zeroes the DC pixel (16, 16), applies a 2-D inverse FFT to reach lag space (the autocorrelation if the decompressed values are a power spectrum)"
                f"{l2_s}."
            )
        elif mode == "lin_exp":
            label = f"SpectralInverse2D (expm1({k_s}x), no iFFT)"
            short = "Decompress"
            detail = (
                f"Fixed in-model transform with zero weights: undoes the log compression with expm1({k_s}x) and zeroes the DC pixel (16, 16), "
                f"staying in the frequency domain (no inverse FFT){l2_s}."
            )
        elif mode == "autocorr":
            label = "SpectralInverse2D (sq-inv)"
            short = "Sq-Inv FFT"
            detail = (
                "Fixed in-model 2-D inverse FFT of the squared input (autocorrelation if raw magnitudes) with zero weights; "
                f"no decompression and the DC pixel is kept{l2_s}."
            )
        else:
            assert mode == "sq_only", f"Unknown SpectralInverse2D mode: {mode}"
            label = "SpectralInverse2D (x², no iFFT)"
            short = "Square"
            detail = (
                "Fixed in-model transform with zero weights: squares the input and zeroes the DC pixel (16, 16), "
                f"staying in the frequency domain (no inverse FFT){l2_s}."
            )
    elif cn == "InnerDiskExtract":
        label = f"InnerDiskExtract (r ≤ {m['radius']:g})"
        short = "Inner disk"
        detail = (
            f"Fixed gather with zero weights: keeps the {m['nPixels']} unique pixels within radius {m['radius']:g} of the Fourier origin (16, 16), "
            "one from each point-symmetric pair, as a flat vector."
        )
    elif cn == "CenterCrop2D":
        cs = m["cropSize"]
        label = f"CenterCrop2D ({cs}x{cs})"
        short = f"Crop {cs}"
        detail = f"Crops the central {cs}x{cs} low-to-mid frequencies around DC (16, 16) inside the model."
    elif cn == "HalfPlaneSlice":
        label = "HalfPlaneSlice (17x32)"
        short = "Half-plane"
        detail = "Slices the upper 17x32 half-plane, exploiting exact conjugate point symmetry."
    elif cn == "PolarHalfPlane2D":
        kind_s = "log-radius" if m.get("logRadius") else "linear-radius"
        label = f"PolarHalfPlane2D ({kind_s})"
        short = "Polar 16x64"
        detail = f"Resamples the upper spectral half-plane onto a {m['nRadii']}x{m['nAngles']} {kind_s} polar grid."
    elif cn == "SqrtTransform":
        label = "SqrtTransform (√x)"
        short = "Sqrt(x)"
        detail = "Compresses dynamic range inside the model with element-wise square root."
    elif cn == "Log1pTransform":
        sc = m.get("scale", 1.0)
        label = f"Log1pTransform ({'10x' if sc != 1.0 else '1x'})"
        short = f"Log1p({int(sc)}x)" if sc != 1.0 else "Log1p"
        detail = f"Applies log(1 + {sc:g}x) inside the model to compress bright central peaks."
    elif cn == "Resizing":
        label = f"Resizing ({m['height']}x{m['width']})"
        short = f"Resize {m['height']}"
        detail = f"Bilinearly resizes the spatial map to {m['height']}x{m['width']} inside the model."
    elif cn == "ChannelRepeat3":
        label = "ChannelRepeat3 (RGB)"
        short = "Repeat x3"
        detail = "Replicates the single-channel spectrum across 3 channels for ImageNet-pretrained MobileNetV3Small."
    elif cn == "Rescaling":
        label = f"Rescaling (x{m['scale']:g})"
        short = f"Scale x{m['scale']:g}"
        detail = f"Scales pixel values by {m['scale']:g} to match MobileNetV3Small's expected [0, 255] input range."
    elif cn == "Conv2D":
        k = m["kernel"]
        f = m["filters"]
        d = m.get("dilation")
        st = m.get("strides")
        pad = m.get("padding", "same")
        extra = []
        if d:
            extra.append(f"d={d[0]}")
        if st:
            extra.append(f"s={st[0]}")
        if pad == "valid":
            extra.append("valid")
        ext_s = (" " + ",".join(extra)) if extra else ""
        label = f"Conv2D {k[0]}x{k[1]} ({f}{ext_s})"
        short = f"Conv {f}" + (f" d{d[0]}" if d else (f" s{st[0]}" if st else ""))
        act_s = ACT_NAMES.get(m.get("activation", "relu"), m.get("activation", "relu"))
        detail = f"{f} learned {k[0]}x{k[1]} filters ({pad} padding" + (f", dilation {d[0]}" if d else "") + (f", stride {st[0]}" if st else "") + f") with {act_s} activation."
    elif cn == "MaxPooling2D":
        p = m["pool"]
        label = f"MaxPooling2D ({p[0]}x{p[1]})"
        short = "MaxPool 2x2"
        detail = f"Downsamples height and width by {m['strides'][0]}x using {p[0]}x{p[1]} max pooling (zero parameters)."
    elif cn == "GlobalAveragePooling2D":
        label = "GlobalAveragePooling2D"
        short = "GAP"
        detail = f"Averages each of the {sh[-1]} spatial feature maps into one scalar per channel (zero parameters)."
    elif cn == "GlobalMaxPooling2D":
        label = "GlobalMaxPooling2D"
        short = "GMP"
        detail = f"Takes the maximum activation in each of the {sh[-1]} feature maps (zero parameters)."
    elif cn == "CompactSecondOrderPool":
        label = "CompactSecondOrderPool"
        short = "2nd-Order"
        detail = f"Computes a signed-sqrt L2-normalised channel Gram matrix ({sh[0]} texture features, zero parameters)."
    elif cn == "Flatten":
        label = f"Flatten ({sh[0]:,})"
        short = "Flatten"
        detail = f"Unrolls the spatial map into a {sh[0]:,}-element vector keeping every grid position separate."
    elif cn == "Concatenate":
        label = f"Concatenate ({sh[-1]})"
        short = "Concat"
        detail = f"Concatenates parallel branches along the channel axis to {sh[-1]} features."
    elif cn == "Dense":
        act = m.get("activation", "linear")
        label = f"Dense {m['units']} ({act})"
        short = "Softmax 9" if act == "softmax" else f"Dense {m['units']}"
        detail = (
            "Final linear projection + softmax over the 9 pattern classes {a, b, c, d, e, f, g, h, k}."
            if act == "softmax"
            else f"Fully connected layer with {m['units']} units and {act} activation."
        )
    else:
        label = cn
        short = cn[:12]
        detail = f"{cn} layer producing shape {sh}."
    return {
        "label": label,
        "short": short,
        "cls": cn,
        "kind": l["kind"],
        "outShape": sh,
        "params": l["params"],
        "detail": detail,
        "branch": "main",
        "skipFrom": None,
    }


def classify_diagram_kind(arch_id: str, layers: list[dict[str, Any]]) -> str:
    classes = {l["cls"] for l in layers}
    if "Average" in classes and any(l["cls"] == "Functional" for l in layers):
        return "ensemble"
    if any(l["cls"] == "Functional" for l in layers):
        return "pretrained"
    if "PolarHalfPlane2D" in classes:
        return "polar"
    if "CompactSecondOrderPool" in classes:
        return "bilinear"
    if "convnext" in arch_id:
        return "convnext"
    if "SeparableConv2D" in classes:
        return "xception"
    if "dual_branch" in arch_id or "center_zoom_dual" in arch_id:
        return "dual_branch"
    if "Add" in classes:
        return "residual"
    if "Conv2D" not in classes:
        return "dense"
    return "linear_cnn"


def classify_stage(step: int, first_key: str) -> tuple[str, str]:
    if step == 3:
        if first_key.startswith("rung"):
            return "step3_ladder", "Step 3 · Baseline Ladder"
        return "step3_screens", "Step 3 · Exploratory Screens"
    if step == 4:
        if first_key.startswith("grid_"):
            return "step4_grid", "Step 4 · Plain CoordConv Grid"
        if first_key.startswith("2x2_"):
            return "step4_2x2", "Step 4 · BatchNorm and Residual 2x2"
        if first_key.startswith("resnet20_"):
            return "step4_resnet", "Step 4 · ResNet-20 Family"
        if first_key.startswith("xcep_"):
            return "step4_xception", "Step 4 · Mini-Xception Family"
        return "step4_explore", "Step 4 · Free Exploration"
    if first_key.startswith("item18_"):
        return "step5_item18", "Step 5 · Item 18 Inverse Transforms"
    if first_key.startswith("5d_"):
        return "step5_pretrained", "Step 5 · Stage 5D Pretrained"
    if first_key.startswith("5e_"):
        return "step5_shrink", "Step 5 · Stage 5E Shrinking"
    if first_key.startswith("5f_"):
        return "step5_explore", "Step 5 · Stage 5F Exploration"
    if first_key.startswith("5g_"):
        return "step5_finalists", "Step 5 · Stage 5G Finalists"
    if first_key.startswith("5h_"):
        return "step5_5h", "Step 5 · Stage 5H Augmentation Sweep"
    if first_key.startswith("5ibn_"):
        return "step5_5ibn", "Step 5 · Stage 5I-BN BatchNorm Backbones (Folded)"
    if first_key.startswith("5i_"):
        return "step5_5i", "Step 5 · Stage 5I Decompressed-Input Champions"
    if first_key.startswith("5j_"):
        return "step5_5j", "Step 5 · Stage 5J Noise Handling"
    if first_key.startswith("5k_"):
        return "step5_5k", "Step 5 · Stage 5K Width and Activation Re-Tuning"
    raise ValueError(f"No stage defined for step {step} run group: {first_key}")


# Curated plain names, purposes, changes, and decisions grounded in PROGRESS.md,
# report/highlights.md, and notebooks/03_baseline.ipynb, 04_capacity.ipynb, 05_tune.ipynb.
CURATED_META: dict[str, dict[str, str]] = {
    "rung1": {
        "plainName": "Five-statistic logistic regression",
        "purpose": "Check whether five simple global image statistics already predict the class (shortcut test).",
        "changed": "First trained model: linear softmax on 5 summary numbers instead of guessing.",
        "decision": "reference",
        "decisionReason": "Scored far below pixel 1-NN, proving no brightness or contrast shortcut explains the classes.",
    },
    "rung2": {
        "plainName": "Linear pixel softmax",
        "purpose": "Measure how much linear signal sits at fixed frequency coordinates across all 1,024 pixels.",
        "changed": "Replaces the 5 summary statistics with all 32x32 normalised pixels flattened to a 1,024-vector.",
        "baseId": "rung1",
        "baseContext": "Rung 1's 5-statistic baseline",
        "decision": "reference",
        "decisionReason": "Cleared pixel 1-NN and set the linear reference, showing non-linear structure is needed next.",
    },
    "rung3": {
        "plainName": "One-hidden-layer dense network",
        "purpose": "Test whether adding one non-linear hidden layer (128 ReLU units) unlocks class texture.",
        "changed": "Inserts a 128-unit ReLU hidden layer between the flattened 1,024 pixels and the 9-class head.",
        "baseId": "rung2",
        "baseContext": "Rung 2's linear pixel baseline",
        "decision": "dropped",
        "decisionReason": "Gained only +2.81 pp over five paired seeds while jumping to 132,361 parameters and overfitting quickly.",
    },
    "rung4": {
        "plainName": "Book Listing 8.7 convnet with GAP",
        "purpose": "Test whether shared 3x3 local convolutions and global average pooling capture 2-D spectral streaks.",
        "changed": "Replaces dense pixel weights with three Conv2D (32, 64, 128) stages, two MaxPool2D layers, and GAP.",
        "baseId": "rung3",
        "baseContext": "Rung 3's dense baseline",
        "decision": "carried",
        "decisionReason": "Jumped +12.37 pp over Rung 3 (five paired seeds) with 29% fewer parameters, proving convolution is essential.",
    },
    "rung5": {
        "plainName": "Step 3 CoordConv baseline (the anchor)",
        "purpose": "Restore absolute frequency coordinates (u, v, r) that global average pooling discards.",
        "changed": "Appends AddCoords2D (u, v, r) centred at DC (16, 16) before the first convolution (+864 weights).",
        "baseId": "rung4",
        "baseContext": "Rung 4's GAP convnet",
        "decision": "kept",
        "decisionReason": "Added +0.98 pp over Rung 4 (five paired seeds; 10-seed mean 82.21%) at negligible cost and became the Step 3 winner and Step 4 anchor.",
    },
    "screen_dense_w32": {
        "plainName": "Narrow dense screen (32 units)",
        "purpose": "Check whether shrinking the dense hidden layer curbs overfitting.",
        "changed": "Cuts Rung 3 hidden width from 128 to 32 units.",
        "baseId": "rung3",
        "baseContext": "Rung 3's 128-unit baseline",
        "decision": "dropped",
        "decisionReason": "Scored 68.33% at seed 0 (+0.31 pp paired at seed 0 vs Rung 3 68.01%), confirming dense pixel weights cannot match convolution.",
    },
    "screen_dense_w64": {
        "plainName": "Medium dense screen (64 units)",
        "purpose": "Test an intermediate dense width between 32 and 128 units.",
        "changed": "Sets Rung 3 hidden width to 64 units.",
        "baseId": "rung3",
        "baseContext": "Rung 3's 128-unit baseline",
        "decision": "dropped",
        "decisionReason": "Scored 68.59% at seed 0 (+0.58 pp paired at seed 0 vs Rung 3 68.01%), far behind the convolutional rungs.",
    },
    "screen_dense_w256": {
        "plainName": "Wide dense screen (256 units)",
        "purpose": "Test whether doubling dense hidden units unlocks more spectral patterns.",
        "changed": "Doubles Rung 3 hidden width from 128 to 256 units.",
        "baseId": "rung3",
        "baseContext": "Rung 3's 128-unit baseline",
        "decision": "dropped",
        "decisionReason": "Doubled parameters to 264,713 (68.99% at seed 0, +0.98 pp paired at seed 0 vs Rung 3 68.01%; Rung 3 5-seed mean is 69.28%).",
    },
    "screen_dense_d2": {
        "plainName": "Two-hidden-layer dense screen",
        "purpose": "Test whether a second dense hidden layer (128 -> 64) closes the gap to convnets.",
        "changed": "Adds a second 64-unit ReLU hidden layer after Dense 128.",
        "baseId": "rung3",
        "baseContext": "Rung 3's 128-unit baseline",
        "decision": "dropped",
        "decisionReason": "Gained +1.64 pp paired at seed 0 vs Rung 3 (69.66% vs 68.01%) yet stayed 13.71 pp below Rung 4 at seed 0 (83.36%).",
    },
    "screen_dense_d3": {
        "plainName": "Three-hidden-layer dense screen",
        "purpose": "Check whether a deeper 3-layer MLP (128 -> 64 -> 32) learns hierarchy without convolution.",
        "changed": "Adds a third 32-unit ReLU layer to the dense stack.",
        "baseId": "rung3",
        "baseContext": "Rung 3's 128-unit baseline",
        "decision": "dropped",
        "decisionReason": "Scored 69.28% at seed 0 (-14.08 pp paired at seed 0 vs Rung 4 83.36%), ruling out pure MLP baselines.",
    },
    "screen_conv_flatten": {
        "plainName": "Convnet with Flatten head",
        "purpose": "Compare a position-preserving Flatten head against global average pooling.",
        "changed": "Replaces Rung 4's GAP with Flatten (8x8x128 -> 8,192 -> Dense 9, +17,280 weights).",
        "baseId": "rung4",
        "baseContext": "Rung 4's GAP convnet",
        "decision": "dropped",
        "decisionReason": "Tied CoordConv (+1.14 pp over Rung 4, five paired seeds) but cost 20x more extra parameters than CoordConv.",
    },
    "screen_conv_coord_flatten": {
        "plainName": "CoordConv with Flatten head",
        "purpose": "Check whether CoordConv and Flatten position cues add up when combined.",
        "changed": "Combines AddCoords2D (u, v, r) with a Flatten head instead of GAP.",
        "baseId": "rung5",
        "baseContext": "Rung 5's GAP CoordConv",
        "decision": "dropped",
        "decisionReason": "Gains did not stack (+0.31 pp over Rung 5 on five paired seeds, within noise), so CoordConv + GAP won on efficiency.",
    },
    "screen_conv_valid_gap": {
        "plainName": "Valid-padding convnet",
        "purpose": "Check whether removing zero-padding cuts FLOPs without hurting accuracy.",
        "changed": "Switches Rung 4's three Conv2D layers from same padding to valid padding.",
        "baseId": "rung4",
        "baseContext": "Rung 4's same-padding baseline",
        "decision": "dropped",
        "decisionReason": "Halved FLOPs at seed 0 (-0.20 pp paired at seed 0 vs Rung 4 83.36%), kept as a note while CoordConv stayed primary.",
    },
    "screen_conv_coord_uv": {
        "plainName": "CoordConv with (u, v) only",
        "purpose": "Ablate whether the radial frequency channel r adds value beyond Cartesian (u, v).",
        "changed": "Drops radius r from AddCoords2D, leaving 2 coordinate channels (u, v).",
        "baseId": "rung5",
        "baseContext": "Rung 5's (u, v, r) CoordConv",
        "decision": "dropped",
        "decisionReason": "At patience 30 scored 83.36% (-0.58 pp paired at seed 0 vs Rung 5 patience-30 83.94%); keeping r costs only 288 weights.",
    },
    "screen_conv_coord_r": {
        "plainName": "CoordConv with radius r only",
        "purpose": "Check whether frequency radius alone (without angle u, v) suffices.",
        "changed": "Keeps only the radial distance channel r in AddCoords2D.",
        "baseId": "rung5",
        "baseContext": "Rung 5's (u, v, r) CoordConv",
        "decision": "dropped",
        "decisionReason": "Scored 79.65% at seed 0 (-4.20 pp paired at seed 0 vs Rung 5 83.85%), since streak direction needs angular position as well as radius.",
    },
    "screen_conv_half_w": {
        "plainName": "Smallest grid model (3 stages, width 16, 1 conv)",
        "purpose": "Measure the low-parameter floor by halving every conv width to 16, 32, 64.",
        "changed": "Halves channel widths of Rung 5 from 32-64-128 to 16-32-64 (24,313 parameters).",
        "baseId": "rung5",
        "baseContext": "Rung 5's 32-64-128 baseline",
        "decision": "dropped",
        "decisionReason": "Seven times faster on CPU than the main model, but 2.23 pp less accurate in Step 4 (five paired seeds).",
    },
    "screen_conv_double_w": {
        "plainName": "Wide single-conv model (3 stages, width 64, 1 conv)",
        "purpose": "Check whether doubling channel width to 64, 128, 256 raises accuracy.",
        "changed": "Doubles channel widths of Rung 5 from 32-64-128 to 64-128-256 (373,705 parameters).",
        "baseId": "rung5",
        "baseContext": "Rung 5's 32-64-128 baseline",
        "decision": "dropped",
        "decisionReason": "In Step 4 scored 83.78% at seed 0 (-0.18 pp paired at seed 0 vs anchor 83.96%, -0.71 pp vs main 84.50%) at 4x anchor params.",
    },
    "screen_conv_2blocks": {
        "plainName": "Two-stage shallow convnet",
        "purpose": "Test whether only two convolutional stages (32, 64) suffice.",
        "changed": "Removes the third convolutional stage and second MaxPool2D from Rung 5.",
        "baseId": "rung5",
        "baseContext": "Rung 5's 3-stage baseline",
        "decision": "dropped",
        "decisionReason": "Underfit (76.79% at seed 0, -7.06 pp paired at seed 0 vs Rung 5 83.85%); three stages are needed for full spectral receptive field.",
    },
    "screen_conv_4blocks": {
        "plainName": "Four-stage single-conv model (width 32, 1 conv)",
        "purpose": "Check whether adding a fourth stage (256 channels, 4x4 map) improves baseline accuracy.",
        "changed": "Adds MaxPool2D and a fourth Conv2D (256 filters) after Stage 3.",
        "baseId": "rung5",
        "baseContext": "Rung 5's 3-stage baseline",
        "decision": "dropped",
        "decisionReason": "Used 4.1x more parameters than Rung 5 and in Step 4 scored 83.76% at seed 0 (-0.73 pp paired at seed 0 vs main 84.50%).",
    },
    "screen_in_sqrt": {
        "plainName": "Square-root intensity input",
        "purpose": "Test whether compressing bright spectral peaks with sqrt(x) helps learning.",
        "changed": "Inserts SqrtTransform before Normalization inside Rung 5.",
        "baseId": "rung5",
        "baseContext": "Rung 5's raw-magnitude baseline",
        "decision": "dropped",
        "decisionReason": "Lost 1.42 pp paired at seed 0 vs linear Rung 5 (82.43% vs 83.85%).",
    },
    "screen_in_log1p": {
        "plainName": "Log(1 + x) intensity input",
        "purpose": "Test mild logarithmic compression of spectral magnitudes.",
        "changed": "Inserts Log1pTransform (scale 1) before Normalization inside Rung 5.",
        "baseId": "rung5",
        "baseContext": "Rung 5's raw-magnitude baseline",
        "decision": "dropped",
        "decisionReason": "Lost 1.18 pp paired at seed 0 vs linear Rung 5 (82.67% vs 83.85%).",
    },
    "screen_in_log1p_10x": {
        "plainName": "Log(1 + 10x) intensity input",
        "purpose": "Test stronger logarithmic compression to amplify faint high-frequency energy.",
        "changed": "Inserts Log1pTransform (scale 10) before Normalization inside Rung 5.",
        "baseId": "rung5",
        "baseContext": "Rung 5's raw-magnitude baseline",
        "decision": "dropped",
        "decisionReason": "Lost 3.78 pp paired at seed 0 vs linear Rung 5 (80.08% vs 83.85%) because boosting faint outer pixels amplified noise.",
    },
    "screen_in_halfplane": {
        "plainName": "Half-plane input (17x32)",
        "purpose": "Exploit exact point symmetry by feeding only the independent upper 17x32 half-plane.",
        "changed": "Inserts HalfPlaneSlice (32x32 -> 17x32) before Normalization inside Rung 5.",
        "baseId": "rung5",
        "baseContext": "Rung 5's full 32x32 baseline",
        "decision": "dropped",
        "decisionReason": "Halved FLOPs and CPU time, but at patience 30 trailed full-plane Rung 5 by 0.60 pp paired at seed 0 (83.34% vs 83.94%).",
    },
    "screen_in_crop16": {
        "plainName": "Central 16x16 crop input",
        "purpose": "Test keeping only the central 16x16 frequencies that hold 67% of between-class variance.",
        "changed": "Inserts CenterCrop2D (32x32 -> 16x16) before Normalization inside Rung 5.",
        "baseId": "rung5",
        "baseContext": "Rung 5's full 32x32 baseline",
        "decision": "carried",
        "decisionReason": "Cut FLOPs 4x and CPU latency ~3x at Step 3 (82.82% over 5 seeds vs Rung 5 82.63% on the same 5 seeds), becoming a Step 5E lead.",
    },
    "screen_in_crop20": {
        "plainName": "Central 20x20 crop input",
        "purpose": "Test keeping the central 20x20 frequencies that hold 80% of between-class variance.",
        "changed": "Inserts CenterCrop2D (32x32 -> 20x20) before Normalization inside Rung 5.",
        "baseId": "rung5",
        "baseContext": "Rung 5's full 32x32 baseline",
        "decision": "carried",
        "decisionReason": "At patience 30 landed within 0.09 pp paired at seed 0 vs Rung 5 (83.85% vs 83.94%) with ~2.4x faster CPU; re-tested in Step 5E.",
    },
    "screen_norm_none": {
        "plainName": "Unnormalised CoordConv",
        "purpose": "Verify whether train-adapted in-model Normalization is truly needed.",
        "changed": "Removes the Normalization layer from Rung 5.",
        "baseId": "rung5",
        "baseContext": "Rung 5's globally normalised baseline",
        "decision": "dropped",
        "decisionReason": "Lost 4.95 pp paired at seed 0 vs Rung 5 (78.90% vs 83.85%, p = 2.5e-28), proving in-model normalisation is essential.",
    },
    "screen_norm_perpixel": {
        "plainName": "Per-pixel normalised CoordConv",
        "purpose": "Compare standardising every (i, j) pixel independently against global normalisation.",
        "changed": "Changes Normalization from global (axis=None, 3 params) to per-pixel (2,049 non-trainable stats).",
        "baseId": "rung5",
        "baseContext": "Rung 5's globally normalised baseline",
        "decision": "dropped",
        "decisionReason": "Tied global normalisation (-0.44 pp paired at seed 0 vs Rung 5 83.85%, p = 0.24) while adding 2,046 non-trainable stats.",
    },
    # Step 4 grid
    "grid_s3_w16_c2": {
        "plainName": "Plain grid: 3 stages, width 16, 2 convs",
        "purpose": "Test doubling convolutions per stage at the narrowest width (16-32-64).",
        "changed": "Adds a second 3x3 Conv2D inside each of the three stages of width-16 CoordConv.",
        "baseId": "screen_conv_half_w",
        "baseContext": "width-16 single-conv grid_s3_w16_c1",
        "decision": "dropped",
        "decisionReason": "Scored 83.41% at seed 0 (-0.56 pp paired at seed 0 vs anchor 83.96%, -1.09 pp vs main 84.50%); residual explore_res_s3_w16 won the compact slot.",
    },
    "grid_s3_w32_c2": {
        "plainName": "The main model (3 stages, width 32, 2 convs)",
        "purpose": "Test two 3x3 convolutions per stage at width 32-64-128 (~0.3M parameters).",
        "changed": "Doubles convolutions per stage from 1 to 2 on Step 3's anchor (94,697 -> 288,457 params).",
        "baseId": "rung5",
        "baseContext": "Step 3's single-conv anchor_r5",
        "decision": "kept",
        "decisionReason": "Reached 84.48% ± 0.11 over five seeds (+1.12 pp over anchor on five paired seeds; within X = 0.5 pp of the 2.15M ceiling) and became the Step 5 main model.",
    },
    "grid_s3_w64_c2": {
        "plainName": "Plain grid: 3 stages, width 64, 2 convs",
        "purpose": "Test whether quadrupling parameters to 1.15M beats the 0.3M main model.",
        "changed": "Doubles every stage width of the main model from 32-64-128 to 64-128-256.",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the 288k main model",
        "decision": "dropped",
        "decisionReason": "Changed by -0.03 ± 0.18 pp over five paired seeds vs main at 4x the parameters and 3.3x slower CPU, proving capacity saturates near 0.3M.",
    },
    "grid_s4_w16_c1": {
        "plainName": "Plain grid: 4 stages, width 16, 1 conv",
        "purpose": "Test adding a fourth downsampling stage at narrow width 16 (98,745 params).",
        "changed": "Adds a fourth stage (128 filters, 4x4 map) to grid_s3_w16_c1.",
        "baseId": "screen_conv_half_w",
        "baseContext": "3-stage width-16 grid_s3_w16_c1",
        "decision": "dropped",
        "decisionReason": "1.7x faster than anchor_r5 despite more params, but trailed explore_res_s3_w16 by 0.70 pp over five paired seeds.",
    },
    "grid_s4_w64_c1": {
        "plainName": "Plain grid: 4 stages, width 64, 1 conv",
        "purpose": "Explore wide single-convolution 4-stage capacity (1.56M parameters).",
        "changed": "Adds a fourth stage (512 filters, 4x4 map) to width-64 single-conv CoordConv.",
        "baseId": "screen_conv_double_w",
        "baseContext": "3-stage width-64 grid_s3_w64_c1",
        "decision": "dropped",
        "decisionReason": "Scored 83.87% at seed 0 (-0.09 pp paired at seed 0 vs anchor 83.96%, -0.62 pp vs main 84.50%); trailed the smaller 3-stage main model.",
    },
    "grid_s4_w16_c2": {
        "plainName": "Plain grid: 4 stages, width 16, 2 convs",
        "purpose": "Compare a deep narrow 4-stage 2-conv network (~295k) against the 3-stage main model (~288k).",
        "changed": "Trades width 32 in 3 stages for width 16 across 4 stages (4x4 final map).",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the equal-size 3-stage main model",
        "decision": "dropped",
        "decisionReason": "Scored 83.41% at seed 0 (-1.09 pp paired at seed 0 vs main 84.50%; -0.56 pp vs anchor 83.96%) at equal parameter count.",
    },
    "grid_s4_w32_c2": {
        "plainName": "Plain grid: 4 stages, width 32, 2 convs",
        "purpose": "Test adding a fourth 2-conv stage (256 channels, 4x4 map) to the main model.",
        "changed": "Appends MaxPool2D and two 256-filter Conv2D layers to the main model (1.17M params).",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the 3-stage main model",
        "decision": "dropped",
        "decisionReason": "Scored 84.18% at seed 0 (-0.31 pp paired at seed 0 vs main 84.50%) while quadrupling parameters.",
    },
    "grid_s4_w64_c2": {
        "plainName": "Largest plain grid model (4 stages, width 64, 2 convs)",
        "purpose": "Push plain CoordConv to 4.69M parameters and run 200 full epochs to expose overfitting.",
        "changed": "Doubles all four stage widths to 64-128-256-512 (4,690,569 parameters).",
        "baseId": "grid_s4_w32_c2",
        "baseContext": "4-stage width-32 grid_s4_w32_c2",
        "decision": "dropped",
        "decisionReason": "Scored 84.23% at seed 0 (-0.27 pp paired at seed 0 vs main 84.50%); in a 200-epoch run it memorised 100% of random labels and val loss rose 3.4x.",
    },
    # Step 4 2x2
    "2x2_bn": {
        "plainName": "Main model + BatchNorm",
        "purpose": "Test whether adding BatchNorm after each convolution improves accuracy at 0.3M parameters.",
        "changed": "Inserts BatchNormalization after every Conv2D in the main model (bias disabled).",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the 288k plain main model",
        "decision": "dropped",
        "decisionReason": "Exposed Keras's stale-EMA validation bug; even after PreciseBN fixed scoring, it trailed the plain model by 0.79 pp over five paired seeds.",
    },
    "2x2_res": {
        "plainName": "Main model + residual shortcuts",
        "purpose": "Test whether adding 1x1 residual skip connections helps a 3-stage width-32 network.",
        "changed": "Wraps each 2-conv stage in a residual skip connection with 1x1 projection (+10,592 weights).",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the 288k plain main model",
        "decision": "dropped",
        "decisionReason": "Tied the plain main model over five paired seeds (84.40% vs 84.48%, -0.08 pp) with slightly more params and CPU time.",
    },
    "2x2_bn_res": {
        "plainName": "Main model + BatchNorm and residuals",
        "purpose": "Complete the 2x2 factorial by combining BatchNorm with residual skip connections.",
        "changed": "Combines BatchNormalization and 1x1 residual skip shortcuts in every stage.",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the 288k plain main model",
        "decision": "dropped",
        "decisionReason": "With PreciseBN scored 83.92% ± 0.36 over five seeds, still 0.56 pp below the BN-free main model over five paired seeds.",
    },
    # ResNet-20 family
    "resnet20_w8": {
        "plainName": "CIFAR ResNet-20 (width 8)",
        "purpose": "Test a deep 20-layer residual network at compact width 8-16-32 (68,825 params).",
        "changed": "Replaces 3 shallow stages with 9 BN residual blocks (3 per stage, stride-2 downsampling).",
        "baseId": "2x2_bn_res",
        "baseContext": "the 3-stage 2x2_bn_res baseline",
        "decision": "dropped",
        "decisionReason": "Scored 81.92% at seed 0 (-2.58 pp paired at seed 0 vs main 84.50%) while adding BN complexity.",
    },
    "resnet20_w16": {
        "plainName": "CIFAR ResNet-20 (width 16)",
        "purpose": "Compare canonical CIFAR ResNet-20 (272,553 params) against the 288k main model.",
        "changed": "Doubles ResNet-20 widths to 16-32-64 across all 9 residual blocks.",
        "baseId": "resnet20_w8",
        "baseContext": "ResNet-20 width 8",
        "decision": "dropped",
        "decisionReason": "Reached 83.56% at seed 0 with PreciseBN (-0.93 pp paired at seed 0 vs main 84.50%), trailing the simpler 6-conv main model.",
    },
    "resnet20_w32": {
        "plainName": "CIFAR ResNet-20 (width 32)",
        "purpose": "Scale CIFAR ResNet-20 past 1M parameters (widths 32-64-128).",
        "changed": "Doubles ResNet-20 widths to 32-64-128 (1,084,745 parameters).",
        "baseId": "resnet20_w16",
        "baseContext": "ResNet-20 width 16",
        "decision": "dropped",
        "decisionReason": "Scored 84.27% at seed 0 (-0.22 pp paired at seed 0 vs main 84.50%) at 3.8x more parameters and ~5x slower CPU.",
    },
    "resnet20_w40": {
        "plainName": "CIFAR ResNet-20 (width 40)",
        "purpose": "Push the ResNet-20 family to 1.69M parameters and run a full 200-epoch overfitting curve.",
        "changed": "Widens ResNet-20 to 40-80-160 channels across all 9 residual blocks.",
        "baseId": "resnet20_w32",
        "baseContext": "ResNet-20 width 32",
        "decision": "dropped",
        "decisionReason": "With PreciseBN reached 84.33% ± 0.26 over five seeds (-0.15 pp over five paired seeds vs main), trailing the 5.9x smaller main model.",
    },
    # Mini-Xception family
    "xcep_xs": {
        "plainName": "Mini-Xception XS (depthwise separable)",
        "purpose": "Test depthwise-separable residual blocks at tiny size (48,729 params).",
        "changed": "Replaces standard Conv2D stages with SeparableConv2D + BN + 1x1 stride-2 skip blocks.",
        "baseId": "2x2_bn_res",
        "baseContext": "standard-conv 2x2_bn_res",
        "decision": "dropped",
        "decisionReason": "Scored 82.59% at seed 0 (-1.91 pp paired at seed 0 vs main 84.50%, stale EMA) and ran much slower per parameter than plain Conv2D.",
    },
    "xcep_s": {
        "plainName": "Mini-Xception S",
        "purpose": "Scale depthwise-separable mini-Xception to 183,465 parameters.",
        "changed": "Doubles mini-Xception channel widths across all separable residual blocks.",
        "baseId": "xcep_xs",
        "baseContext": "mini-Xception XS",
        "decision": "dropped",
        "decisionReason": "Scored 83.32% at seed 0 (-1.18 pp paired at seed 0 vs main 84.50%), outperformed by faster BN-free plain CoordConv.",
    },
    "xcep_m": {
        "plainName": "Mini-Xception M",
        "purpose": "Test medium mini-Xception (710,985 params), re-checked with PreciseBN.",
        "changed": "Doubles mini-Xception channel widths again to 128-256-512 separable blocks.",
        "baseId": "xcep_s",
        "baseContext": "mini-Xception S",
        "decision": "dropped",
        "decisionReason": "Scored 83.85% at seed 0 with PreciseBN (-0.64 pp paired at seed 0 vs main 84.50%), behind the 2.5x smaller main model.",
    },
    "xcep_l": {
        "plainName": "Mini-Xception L (accuracy ceiling and teacher)",
        "purpose": "Establish the highest-capacity depthwise-separable ceiling (2.15M params).",
        "changed": "Scales mini-Xception to 2,147,385 trainable parameters across deep separable residual blocks.",
        "baseId": "xcep_m",
        "baseContext": "mini-Xception M",
        "decision": "ceiling",
        "decisionReason": "Top Step 4 accuracy (84.78% ± 0.23 with PreciseBN), only +0.30 pp over five paired seeds (< X = 0.5 pp) at 7.4x params and 10.9x CPU time; kept untuned as a Step 5 teacher.",
    },
    # Step 4 free exploration
    "explore_res_s3_w16": {
        "plainName": "The compact model (3-stage residual, width 16)",
        "purpose": "Test a BN-free residual network at width 16-32-64 for the compact efficiency slot.",
        "changed": "Halves the widths of 2x2_res from 32-64-128 to 16-32-64 (75,545 parameters).",
        "baseId": "2x2_res",
        "baseContext": "32-64-128 residual 2x2_res",
        "decision": "kept",
        "decisionReason": "Reached 83.47% ± 0.21 over five seeds (-1.00 pp over five paired seeds vs main at 3.8x fewer params, 3.2x faster CPU) and carried into Step 5 as the compact model.",
    },
    "explore_res_s3_w48": {
        "plainName": "Exploration: residual width 48",
        "purpose": "Check whether a 1.5x wider BN-free residual model (670k params) improves over width 32.",
        "changed": "Widens 2x2_res from 32-64-128 to 48-96-192 channels.",
        "baseId": "2x2_res",
        "baseContext": "32-64-128 residual 2x2_res",
        "decision": "dropped",
        "decisionReason": "Scored 84.52% at seed 0 (-0.62 pp paired at seed 0 vs 2x2_res 85.14%; +0.02 pp vs main 84.50%) at 2.3x main params.",
    },
    "explore_res_s3_w64": {
        "plainName": "Exploration: residual width 64",
        "purpose": "Check whether doubling residual width to 64-128-256 (1.19M params) breaks the 0.3M plateau.",
        "changed": "Doubles 2x2_res channel widths to 64-128-256.",
        "baseId": "2x2_res",
        "baseContext": "32-64-128 residual 2x2_res",
        "decision": "dropped",
        "decisionReason": "Scored 84.74% at seed 0 (-0.40 pp paired at seed 0 vs 2x2_res 85.14%; +0.24 pp vs main 84.50%) at 4.1x main params.",
    },
    "explore_res_s3_w32_b2": {
        "plainName": "Exploration: two residual blocks per stage",
        "purpose": "Test doubling residual depth (2 blocks per stage, 12 convs) at width 32.",
        "changed": "Stacks two residual blocks per stage instead of one (686,569 parameters).",
        "baseId": "2x2_res",
        "baseContext": "single-block 2x2_res",
        "decision": "dropped",
        "decisionReason": "Scored 84.34% at seed 0 (-0.80 pp paired at seed 0 vs 2x2_res 85.14%; -0.16 pp vs main 84.50%), no gain over one block per stage.",
    },
    "explore_2x2_gn_res": {
        "plainName": "Exploration: GroupNorm residual",
        "purpose": "Test batch-independent GroupNorm to avoid BatchNorm's stale-EMA artefact.",
        "changed": "Replaces BatchNorm in 2x2_bn_res with 8-group GroupNormalization.",
        "baseId": "2x2_bn_res",
        "baseContext": "2x2_bn_res",
        "decision": "dropped",
        "decisionReason": "Avoided EMA instability (84.36% at seed 0; -0.13 pp paired at seed 0 vs main 84.50%) yet did not beat the simpler norm-free main model.",
    },
    "explore_2x2_ln_res": {
        "plainName": "Exploration: LayerNorm residual",
        "purpose": "Test per-sample LayerNorm inside the 0.3M residual backbone.",
        "changed": "Replaces BatchNorm in 2x2_bn_res with LayerNormalization.",
        "baseId": "2x2_bn_res",
        "baseContext": "2x2_bn_res",
        "decision": "dropped",
        "decisionReason": "Scored 84.21% at seed 0 (-0.29 pp paired at seed 0 vs main 84.50%), no gain over the plain main model.",
    },
    "explore_se_2x2_res": {
        "plainName": "Exploration: Squeeze-and-Excitation residual",
        "purpose": "Test lightweight channel attention (SE) inside each residual block.",
        "changed": "Adds GAP -> 1x1 squeeze -> 1x1 excite -> Multiply gating after each residual stage (+5,628 weights).",
        "baseId": "2x2_res",
        "baseContext": "2x2_res",
        "decision": "dropped",
        "decisionReason": "Scored 84.63% at seed 0 (-0.51 pp paired at seed 0 vs 2x2_res 85.14%; +0.13 pp vs main 84.50%); carried as a Step 5E shrinking lead.",
    },
    "explore_polar_2x2_res": {
        "plainName": "Exploration: polar coordinate channels",
        "purpose": "Feed symmetry-matched polar coordinates (r, cos 2θ, sin 2θ) instead of Cartesian (u, v, r).",
        "changed": "Swaps AddCoords2D for AddPolarCoords2D (r, cos 2θ, sin 2θ) on 2x2_res.",
        "baseId": "2x2_res",
        "baseContext": "Cartesian 2x2_res",
        "decision": "dropped",
        "decisionReason": "Scored 84.56% at seed 0 (-0.58 pp paired at seed 0 vs 2x2_res 85.14%; +0.07 pp vs main 84.50%), no gain over Cartesian CoordConv.",
    },
    "explore_gap_gmp_2x2_res": {
        "plainName": "Exploration: combined GAP + GMP head",
        "purpose": "Check whether concatenating global max pooling beside global average pooling captures sharp spectral peaks.",
        "changed": "Concatenates GlobalMaxPooling2D beside GlobalAveragePooling2D (128 -> 256 head features).",
        "baseId": "2x2_res",
        "baseContext": "GAP-only 2x2_res",
        "decision": "dropped",
        "decisionReason": "Scored 83.92% at seed 0 (-1.22 pp paired at seed 0 vs 2x2_res 85.14%; -0.58 pp vs main 84.50%), below GAP alone.",
    },
    "explore_k5stem_2x2_res": {
        "plainName": "Exploration: 5x5 stem convolution",
        "purpose": "Test a wider 5x5 first-layer receptive field for capturing streak angles earlier.",
        "changed": "Enlarges the first Conv2D kernel of 2x2_res from 3x3 to 5x5.",
        "baseId": "2x2_res",
        "baseContext": "3x3-stem 2x2_res",
        "decision": "dropped",
        "decisionReason": "Scored 84.05% at seed 0 (-1.09 pp paired at seed 0 vs 2x2_res 85.14%; -0.44 pp vs main 84.50%), below the 3x3 stem.",
    },
    "explore_strided_2x2_res": {
        "plainName": "Exploration: stride-2 downsampling residual",
        "purpose": "Test replacing MaxPool2D with stride-2 convolutions to cut CPU inference time.",
        "changed": "Replaces both MaxPool2D layers with stride-2 Conv2D layers and stride-2 1x1 skips.",
        "baseId": "2x2_res",
        "baseContext": "MaxPool 2x2_res",
        "decision": "dropped",
        "decisionReason": "Cut CPU time ~40% at 83.81% seed 0 (-1.33 pp paired at seed 0 vs 2x2_res 85.14%; -0.69 pp vs main 84.50%); kept as a Step 5E lead.",
    },
    "explore_convnext_micro": {
        "plainName": "Exploration: micro ConvNeXt",
        "purpose": "Test modern large-kernel depthwise ConvNeXt blocks with LayerNorm at ~0.3M params.",
        "changed": "Replaces 3x3 residual blocks with 7x7 depthwise conv + LayerNorm + 1x1 inverted bottlenecks.",
        "baseId": "2x2_res",
        "baseContext": "3x3 residual 2x2_res",
        "decision": "dropped",
        "decisionReason": "Scored 82.90% at seed 0 (-1.60 pp paired at seed 0 vs main 84.50%) and ran 7x slower on CPU due to large depthwise kernels and LayerNorm.",
    },
    "explore_preact_resnet20": {
        "plainName": "Exploration: pre-activation ResNet-20",
        "purpose": "Test BN-ReLU-Conv pre-activation ordering inside ResNet-20 (width 16).",
        "changed": "Moves BatchNorm and ReLU before each Conv2D inside the 9 ResNet-20 residual blocks.",
        "baseId": "resnet20_w16",
        "baseContext": "post-activation ResNet-20 width 16",
        "decision": "dropped",
        "decisionReason": "Scored 82.21% at seed 0 (-2.29 pp paired at seed 0 vs main 84.50%) under stale EMA and added BN complexity without promise over plain models.",
    },
    # Step 5 Item 18
    "item18_inv_zerophase": {
        "plainName": "Zero-phase inverse input (main model)",
        "purpose": "Test feeding the 2-D inverse FFT of the magnitude spectrum instead of raw frequencies.",
        "changed": "Inserts fixed InverseSpectrum2D (zero-phase ifft2) before Normalization inside the main model.",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the 5C tuned main model",
        "decision": "dropped",
        "decisionReason": "Lost 1.22 pp paired at seed 0 vs the 5C tuned spectrum model (85.27% vs 86.49%).",
    },
    "item18_inv_autocorr": {
        "plainName": "Autocorrelation / squared-input inverse main model",
        "purpose": "Test feeding the 2-D inverse FFT of squared inputs (autocorrelation if raw magnitudes) so spatial texture becomes local.",
        "changed": "Inserts fixed InverseSpectrum2D (squared-input ifft2) before Normalization inside the main model (0 extra weights).",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the 5C tuned main model",
        "decision": "finalist",
        "decisionReason": "Gained +0.26 ± 0.05 pp over five paired seeds and paired with distillation became the top 10-seed finalist (kd_autocorr, 86.64%).",
    },
    "item18_inv_concat": {
        "plainName": "Concatenated spectrum + autocorrelation input",
        "purpose": "Test stacking raw spectrum and squared-input inverse as 2 input channels.",
        "changed": "Concatenates normalised spectrum and normalised squared-input inverse before AddCoords2D (+288 weights).",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the 5C tuned main model",
        "decision": "dropped",
        "decisionReason": "Lost 0.58 pp paired at seed 0 vs the 5C tuned spectrum model (85.92% vs 86.49%) because mixing frequency and spatial lag coordinates in one shared first conv hurts locality.",
    },
    # Step 5D Pretrained
    "5d_mnv3_fe_full": {
        "plainName": "Pretrained MobileNetV3Small (frozen full backbone)",
        "purpose": "Test ImageNet-pretrained features directly as a frozen feature extractor.",
        "changed": "Adds Resize(96x96) -> Repeat3 -> Scale(255) -> frozen 175-layer MobileNetV3Small -> GAP -> Dense 9 (5,193 trainable).",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "our from-scratch main model",
        "decision": "dropped",
        "decisionReason": "Scored 63.35% at seed 0 (-23.15 pp paired at seed 0 vs 5C tuned main 86.49%) because natural-photo ImageNet features transfer poorly to Fourier spectra.",
    },
    "5d_mnv3_fe_early": {
        "plainName": "Pretrained MobileNetV3Small (frozen early layers)",
        "purpose": "Test cutting off the frozen backbone early (88 layers) where generic edge/stripe filters live.",
        "changed": "Truncates MobileNetV3Small to its first 88 layers and adds a 128-unit ReLU head (6,409 trainable).",
        "baseId": "5d_mnv3_fe_full",
        "baseContext": "frozen full MobileNetV3Small",
        "decision": "dropped",
        "decisionReason": "Scored 62.26% at seed 0 (-1.09 pp paired at seed 0 vs full frozen 63.35%); even early natural-image filters miss centred spectral geometry.",
    },
    "5d_mnv3_ft_2stage": {
        "plainName": "Pretrained MobileNetV3Small (2-stage fine-tuned)",
        "purpose": "Unfreeze the pretrained MobileNetV3Small backbone to see if fine-tuning catches scratch CNNs.",
        "changed": "Unfreezes all 897,161 backbone parameters of MobileNetV3Small for end-to-end fine-tuning.",
        "baseId": "5d_mnv3_fe_full",
        "baseContext": "frozen full MobileNetV3Small",
        "decision": "dropped",
        "decisionReason": "Reached 80.32% at seed 0 (-6.18 pp paired at seed 0 vs 5C tuned main 86.49%) at 3.1x the parameters and ~2x slower CPU.",
    },
    # Step 5E Shrinking & compact autocorr
    "5e_compact_kd_T4_s5_dual10_T4_autocorr": {
        "plainName": "Compact residual model with autocorrelation input",
        "purpose": "Combine the 75.5k compact residual architecture with the winning squared-input inverse transform.",
        "changed": "Inserts InverseSpectrum2D (squared-input) before Normalization inside explore_res_s3_w16.",
        "baseId": "explore_res_s3_w16",
        "baseContext": "the 75.5k compact residual model",
        "decision": "finalist",
        "decisionReason": "Reached 85.53% ± 0.09 over ten seeds at 75,545 parameters (efficiency-end Stage 5G finalist).",
    },
    "5e_shrink_compact_w12": {
        "plainName": "Shrunk compact residual (width 12)",
        "purpose": "Push the compact residual model down to 42,789 parameters.",
        "changed": "Narrows explore_res_s3_w16 from width 16-32-64 to 12-24-48.",
        "baseId": "explore_res_s3_w16",
        "baseContext": "explore_res_s3_w16 at width 16-32-64",
        "decision": "dropped",
        "decisionReason": "Lost 0.96 pp paired at seed 0 vs 5C tuned compact width 16 (84.30% vs 85.25%), too far below the main finalists.",
    },
    "5e_shrink_compact_w20": {
        "plainName": "Widened compact residual (width 20)",
        "purpose": "Check whether slightly widening the compact residual model closes the gap to the main model.",
        "changed": "Widens explore_res_s3_w16 from 16-32-64 to 20-40-80 (117,549 parameters).",
        "baseId": "explore_res_s3_w16",
        "baseContext": "explore_res_s3_w16 at width 16-32-64",
        "decision": "finalist",
        "decisionReason": "Reached 85.68% ± 0.19 over ten seeds as a Stage 5G efficiency finalist, though trailed plain w20_autocorr (-0.56 pp over 10 paired seeds).",
    },
    "5e_shrink_compact_w24": {
        "plainName": "Widened compact residual (width 24)",
        "purpose": "Test compact residual at width 24-48-96 (~169k) against plain main w24 (~163k).",
        "changed": "Widens explore_res_s3_w16 to 24-48-96 (168,801 parameters).",
        "baseId": "explore_res_s3_w16",
        "baseContext": "explore_res_s3_w16 at width 16-32-64",
        "decision": "dropped",
        "decisionReason": "Scored 85.52% at seed 0, trailing plain width-24 by 0.71 pp paired at seed 0 (85.52% vs 86.23%; plain w24 5-seed mean is 86.10%).",
    },
    "5e_shrink_compact_crop24": {
        "plainName": "Compact residual with 24x24 crop",
        "purpose": "Cut FLOPs by 44% on the 75.5k compact residual model by cropping the outer spectral rim.",
        "changed": "Inserts CenterCrop2D (32x32 -> 24x24) before Normalization inside explore_res_s3_w16.",
        "baseId": "explore_res_s3_w16",
        "baseContext": "full-32x32 explore_res_s3_w16",
        "decision": "finalist",
        "decisionReason": "Fastest Stage 5G finalist (11.7M FLOPs, 75,545 params, 85.30% ± 0.15 over ten seeds).",
    },
    "5e_shrink_compact_crop20": {
        "plainName": "Compact residual with 20x20 crop",
        "purpose": "Test an aggressive 20x20 central crop (~2.6x fewer FLOPs) on the compact residual model.",
        "changed": "Tightens CenterCrop2D from 24x24 to 20x20 inside explore_res_s3_w16.",
        "baseId": "explore_res_s3_w16",
        "baseContext": "full-32x32 explore_res_s3_w16",
        "decision": "dropped",
        "decisionReason": "Scored 84.90% at seed 0 (-0.47 pp paired at seed 0 vs compact crop24 85.36%); 24x24 kept a better accuracy-speed trade.",
    },
    "5e_shrink_compact_crop16": {
        "plainName": "Compact residual with 16x16 crop",
        "purpose": "Test extreme 4x FLOP reduction via a 16x16 central crop on the compact residual model.",
        "changed": "Tightens CenterCrop2D to 16x16 inside explore_res_s3_w16.",
        "baseId": "explore_res_s3_w16",
        "baseContext": "full-32x32 explore_res_s3_w16",
        "decision": "dropped",
        "decisionReason": "Scored 84.70% at seed 0 (-0.67 pp paired at seed 0 vs compact crop24 85.36%), losing outer streak detail.",
    },
    "5e_shrink_compact_strided": {
        "plainName": "Compact residual with stride-2 downsampling",
        "purpose": "Re-test Step 4's stride-2 lead on the tuned compact residual model.",
        "changed": "Replaces MaxPool2D with stride-2 convolutions inside explore_res_s3_w16.",
        "baseId": "explore_res_s3_w16",
        "baseContext": "MaxPool explore_res_s3_w16",
        "decision": "dropped",
        "decisionReason": "Scored 84.63% at seed 0 (-0.73 pp paired at seed 0 vs compact crop24 85.36%) at comparable speed.",
    },
    "5e_shrink_compact_se4": {
        "plainName": "Compact residual + Squeeze-and-Excitation",
        "purpose": "Re-test Step 4's SE channel-attention lead on the tuned compact residual model.",
        "changed": "Adds SE (reduction 4) channel gating to each stage of explore_res_s3_w16 (+2,828 params).",
        "baseId": "explore_res_s3_w16",
        "baseContext": "explore_res_s3_w16",
        "decision": "dropped",
        "decisionReason": "Scored 84.43% at seed 0 (-0.82 pp paired at seed 0 vs 5C compact width 16 85.25%), losing accuracy while adding latency.",
    },
    "5e_shrink_main_w24": {
        "plainName": "Narrowed main model (width 24, spectrum)",
        "purpose": "Shrink the main model by 44% in parameters (width 24-48-96) without changing depth.",
        "changed": "Narrows grid_s3_w32_c2 from 32-64-128 to 24-48-96 (162,777 parameters).",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the 32-64-128 main model",
        "decision": "finalist",
        "decisionReason": "Reached 86.17% ± 0.20 over ten seeds (-0.48 pp over 10 paired seeds vs top), inside X = 0.5 pp as a standalone 1-model finalist.",
    },
    "5e_shrink_main_crop24": {
        "plainName": "Main model with 24x24 crop",
        "purpose": "Cut main-model FLOPs by 44% via in-model 24x24 cropping.",
        "changed": "Inserts CenterCrop2D (24x24) before Normalization in grid_s3_w32_c2.",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the full-32x32 main model",
        "decision": "dropped",
        "decisionReason": "Scored 85.78% at seed 0 (-0.44 pp paired at seed 0 vs main width 24 86.23%); narrowing width beat cropping on both accuracy and params.",
    },
    "5e_shrink_main_crop20": {
        "plainName": "Main model with 20x20 crop",
        "purpose": "Cut main-model FLOPs 2.6x via in-model 20x20 cropping.",
        "changed": "Inserts CenterCrop2D (20x20) before Normalization in grid_s3_w32_c2.",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the full-32x32 main model",
        "decision": "dropped",
        "decisionReason": "Scored 85.63% at seed 0 (-0.60 pp paired at seed 0 vs main width 24 86.23%), behind width narrowing.",
    },
    "5e_shrink_main_crop16": {
        "plainName": "Main model with 16x16 crop",
        "purpose": "Cut main-model FLOPs 4x via in-model 16x16 cropping.",
        "changed": "Inserts CenterCrop2D (16x16) before Normalization in grid_s3_w32_c2.",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the full-32x32 main model",
        "decision": "dropped",
        "decisionReason": "Scored 85.72% at seed 0 (-0.51 pp paired at seed 0 vs main width 24 86.23%), behind width narrowing.",
    },
    "5e_shrink_main_strided": {
        "plainName": "Main model with stride-2 downsampling",
        "purpose": "Replace MaxPool2D with stride-2 convolutions on the tuned main model.",
        "changed": "Swaps both MaxPool2D layers for stride-2 convolutions in grid_s3_w32_c2.",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the MaxPool main model",
        "decision": "dropped",
        "decisionReason": "Scored 85.78% at seed 0 (-0.44 pp paired at seed 0 vs main width 24 86.23%), trailing width-24 narrowing at similar CPU cost.",
    },
    # Step 5F exploration
    "5f_dilated_s3": {
        "plainName": "Dilated Stage-3 autocorrelation model",
        "purpose": "Keep 16x16 resolution into Stage 3 using dilation rate 2 to help separate fine f and k texture.",
        "changed": "Drops the second MaxPool2D and sets dilation_rate=2 in Stage 3 of item18_inv_autocorr (0 extra params).",
        "baseId": "item18_inv_autocorr",
        "baseContext": "standard-pooled item18_inv_autocorr",
        "decision": "dropped",
        "decisionReason": "Scored 86.34% at seed 0 (-0.27 pp paired at seed 0 vs item18_inv_autocorr 86.61%), no gain over standard pooling while tripling CPU time.",
    },
    "5f_nopool1_w24": {
        "plainName": "Deferred-pooling width-24 autocorrelation model",
        "purpose": "Keep full 32x32 resolution through Stage 1 before the first MaxPool2D.",
        "changed": "Removes the first MaxPool2D on width-24 autocorr so Stage 2 runs at 32x32.",
        "baseId": "5f_mem_w24_autocorr",
        "baseContext": "standard-pooled width-24 autocorr",
        "decision": "dropped",
        "decisionReason": "Scored 86.32% at seed 0 (-0.27 pp paired at seed 0 vs mem_w24_autocorr 86.58%) at ~2.8x slower CPU.",
    },
    "5f_bilin_pool": {
        "plainName": "Second-order bilinear pooling model",
        "purpose": "Capture stationary texture correlations separating f and k with a channel Gram matrix beside GAP.",
        "changed": "Adds a 1x1 projection (128->32) and CompactSecondOrderPool (1,024 Gram features) concatenated beside GAP.",
        "baseId": "item18_inv_autocorr",
        "baseContext": "GAP-only item18_inv_autocorr",
        "decision": "dropped",
        "decisionReason": "Scored 86.47% at seed 0 (-0.13 pp paired at seed 0 vs item18_inv_autocorr 86.61%), tied with plain GAP while adding 13,344 head parameters.",
    },
    "5f_dual_branch_w20": {
        "plainName": "Dual-branch fused network (width 20)",
        "purpose": "Give spectrum and autocorrelation separate stems fused after GAP to avoid mixed-coordinate conflict.",
        "changed": "Runs two parallel width-20 3-stage stems (spectrum + sq-inv) concatenated after GAP (226,649 params).",
        "baseId": "5f_mem_w20_autocorr",
        "baseContext": "single-branch width-20 autocorr",
        "decision": "dropped",
        "decisionReason": "Scored 86.23% ± 0.14 over five seeds; a same-sized packaged 2-member ensemble scored +0.14 pp higher over the same five paired seeds (86.37%; 10-seed mean 86.39%).",
    },
    "5f_dual_branch_res16": {
        "plainName": "Dual-branch compact residual network (width 16)",
        "purpose": "Test dual-domain feature fusion using two lightweight width-16 residual stems (151k params).",
        "changed": "Runs two parallel width-16 residual stems (spectrum + sq-inv) concatenated after GAP.",
        "baseId": "explore_res_s3_w16",
        "baseContext": "single-branch compact residual",
        "decision": "dropped",
        "decisionReason": "Scored 86.07% at seed 0 (-0.38 pp paired at seed 0 vs mem_w20_autocorr 86.45%), behind single-branch narrow autocorrelation models.",
    },
    "5f_ens2_compact_dual": {
        "plainName": "Packaged 2-member compact ensemble",
        "purpose": "Average a spectrum and an autocorrelation compact model inside one .keras file (151k params).",
        "changed": "Packages two trained 75.5k residual models inside one Functional model ending in Average.",
        "baseId": "explore_res_s3_w16",
        "baseContext": "a single 75.5k compact model",
        "decision": "dropped",
        "decisionReason": "Scored 86.01% at seed 0 (-0.44 pp paired at seed 0 vs single-model mem_w20_autocorr 86.45%, 113k params).",
    },
    "5f_ens3_compact_dual": {
        "plainName": "Packaged 3-member compact ensemble",
        "purpose": "Average three diverse compact models (crop24, full spectrum, autocorr) inside one .keras file.",
        "changed": "Packages three 75.5k compact residual models into one 226,635-param model ending in Average.",
        "baseId": "5f_ens2_compact_dual",
        "baseContext": "the 2-member compact ensemble",
        "decision": "dropped",
        "decisionReason": "Scored 86.01% at seed 0 (-0.51 pp paired at seed 0 vs 2-member width-20 ensemble ens2_w20_dual 86.52%).",
    },
    "5f_mem_w20_spec": {
        "plainName": "Narrow standalone model (width 20, spectrum)",
        "purpose": "Train a 113k width-20 spectrum convnet as both a standalone contender and ensemble member.",
        "changed": "Narrows grid_s3_w32_c2 to width 20-40-80 (113,329 parameters).",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the 32-64-128 main model",
        "decision": "finalist",
        "decisionReason": "Reached 85.95% ± 0.23 over ten seeds, providing the paired spectrum control against mem_w20_autocorr.",
    },
    "5f_mem_w20_autocorr": {
        "plainName": "Narrow standalone model (width 20, autocorrelation)",
        "purpose": "Combine the 113k width-20 architecture with the squared-input inverse transform.",
        "changed": "Inserts InverseSpectrum2D (squared-input) before Normalization in the width-20 model.",
        "baseId": "5f_mem_w20_spec",
        "baseContext": "width-20 spectrum mem_w20_spec",
        "decision": "finalist",
        "decisionReason": "Scored 86.24% ± 0.17 over ten seeds (-0.41 pp over 10 paired seeds from top, inside X = 0.5 pp): the X-rule pick by parameters, training only 1 model in Cell 1.",
    },
    "5f_ens2_w20_dual": {
        "plainName": "Packaged 2-member dual-domain ensemble (width 20)",
        "purpose": "Package w20 spectrum + w20 autocorrelation inside one 227k .keras model with zero distillation.",
        "changed": "Runs both 113k width-20 networks in parallel and averages their probabilities inside one .keras file.",
        "baseId": "5f_mem_w20_autocorr",
        "baseContext": "a single 113k width-20 model",
        "decision": "finalist",
        "decisionReason": "Reached 86.39% ± 0.16 over ten seeds (-0.25 pp over 10 paired seeds from top) with only 2 models trained in Cell 1.",
    },
    "5f_mem_w24_autocorr": {
        "plainName": "Mid-size standalone model (width 24, autocorrelation)",
        "purpose": "Combine the 163k width-24 architecture with the squared-input inverse transform.",
        "changed": "Inserts InverseSpectrum2D (squared-input) before Normalization in the width-24 model.",
        "baseId": "5e_shrink_main_w24",
        "baseContext": "width-24 spectrum 5e_shrink_main_w24",
        "decision": "finalist",
        "decisionReason": "Reached 86.41% ± 0.19 over ten seeds (-0.23 pp over 10 paired seeds from top, 1 model in Cell 1); chosen as the Stage 5H augmentation-sweep base.",
    },
    "5f_ens2_w24_dual": {
        "plainName": "Packaged 2-member dual-domain ensemble (width 24)",
        "purpose": "Test packaging width-24 spectrum + width-24 autocorrelation (325.6k params).",
        "changed": "Averages two 162.8k width-24 members inside one .keras file.",
        "baseId": "5f_mem_w24_autocorr",
        "baseContext": "a single 163k width-24 model",
        "decision": "dropped",
        "decisionReason": "Scored 86.38% at seed 0 (-0.20 pp paired at seed 0 vs single-model mem_w24_autocorr 86.58%) at twice the cost.",
    },
    "5f_ens2_main_dual": {
        "plainName": "Packaged 2-member dual-domain ensemble (width 32)",
        "purpose": "Measure the upper accuracy bound of a 2-member packaged ensemble at full width 32 (577k params).",
        "changed": "Averages two 288.5k width-32 members (spectrum + autocorr) inside one .keras file.",
        "baseId": "item18_inv_autocorr",
        "baseContext": "a single 288k main model",
        "decision": "dropped",
        "decisionReason": "Reached 86.55% over five seeds (tied with 5-seed distilled kd_autocorr 86.54%, +0.01 pp over five paired seeds; 10-seed kd_autocorr mean is 86.64%) at twice the size.",
    },
    "5f_polar_lin": {
        "plainName": "Linear-radius polar half-plane CNN",
        "purpose": "Convert rotations into horizontal shifts by resampling the half-plane onto a 16x64 polar grid.",
        "changed": "Replaces Cartesian input with PolarHalfPlane2D (16x64 linear r), AddPolarGridCoords2D, and CircularAnglePad2D.",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the Cartesian 32x32 main model",
        "decision": "dropped",
        "decisionReason": "Lost 1.09 pp paired at seed 0 vs 5C tuned main (85.41% vs 86.49%) because polar resampling distorts fine low-frequency streaks near DC.",
    },
    "5f_polar_log": {
        "plainName": "Log-radius polar half-plane CNN",
        "purpose": "Concentrate polar rows on radii 1.5 to 3.5 px where classes f and k differ most.",
        "changed": "Switches PolarHalfPlane2D from linear radius spacing to geometric log-radius spacing.",
        "baseId": "5f_polar_lin",
        "baseContext": "linear-radius polar CNN",
        "decision": "dropped",
        "decisionReason": "Lost 0.84 pp paired at seed 0 vs 5C tuned main (85.65% vs 86.49%); still trailed Cartesian convolutions.",
    },
    "5f_center_zoom_only": {
        "plainName": "Centre-zoom 2x upsampled CNN",
        "purpose": "Magnify the central 16x16 frequencies to 32x32 so 3x3 kernels see fine f/k rings clearly.",
        "changed": "Inserts CenterCrop2D(16) -> bilinear Resizing(32x32) before Normalization in the main model.",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the full-32x32 main model",
        "decision": "dropped",
        "decisionReason": "Lost 0.60 pp paired at seed 0 vs 5C tuned main (85.90% vs 86.49%) by discarding the outer 16-pixel spectral rim.",
    },
    "5f_center_zoom_dual": {
        "plainName": "Dual-branch spectrum + centre-zoom CNN",
        "purpose": "Keep full 32x32 context in one branch (w=24) while giving a second branch (w=16) 2x magnified centre.",
        "changed": "Runs a width-24 full-spectrum branch beside a width-16 centre-zoom branch, concatenated at GAP (235.6k params).",
        "baseId": "grid_s3_w32_c2",
        "baseContext": "the full-32x32 main model",
        "decision": "dropped",
        "decisionReason": "Scored 86.25% at seed 0 (-0.24 pp paired at seed 0 vs 5C tuned main 86.49%), confirming the remaining f/k errors are label overlap rather than resolution.",
    },
    "5i_champC": {
        "plainName": "Champion C / A network (decompressed input + inner-disk branch)",
        "purpose": "Reproduce the autoresearch champions under the project protocol: feed the convnet the decompressed, inverse-transformed spectrum and add a small fixed branch that reads the central frequencies directly.",
        "changed": "Replaces InverseSpectrum2D with SpectralInverse2D (expm1(6x), DC removed, per-image L2, inverse FFT), uses widths 34-34-68-68-136 with one Stage 3 convolution, and concatenates a frozen PCA-72 projection of the 99 inner-disk pixels (plus a 32-unit Dense layer) to the pooled features.",
        "baseId": "5f_mem_w24_autocorr",
        "baseContext": "the width-24 squared-input model of Stage 5F",
        "decision": "carried",
        "decisionReason": "Champion C (one model) scored 86.45% ± 0.15 and Champion A (the same network distilled, 11 models in Cell 1) 86.82% ± 0.13 over ten seeds; the ablations then removed the inner disk and Forward-T, giving the simpler network that every later stage uses.",
    },
    "5i_ablate_no_disk": {
        "plainName": "C-simple network (width-34 plain CoordConv on decompressed input)",
        "purpose": "Test whether the inner-disk branch earns its 2,624 trainable weights, and serve as the settled base for Stages 5H (H2 to H4), 5J, and 5K.",
        "changed": "Removes the whole inner-disk branch (SpectralInverse2D, InnerDiskExtract, frozen PCA projection, Dense 32, Concatenate), leaving one plain path: SpectralInverse2D, Normalization, AddCoords2D, five 3x3 convolutions (34-34-68-68-136), GAP, softmax.",
        "baseId": "5i_champC",
        "baseContext": "Champion C with its inner-disk branch",
        "decision": "kept",
        "decisionReason": "Without the disk it tied Champion C over five seeds; without Forward-T as well (C-simple) it reached 86.70% ± 0.12 over ten seeds, and with shot-noise augmentation and distillation (A-simple + shot noise) 87.14% ± 0.11, the most accurate ten-seed model. Ten of these networks are the teachers of the final model. Runs saved with a separate Activation layer and runs saved with the activation inside Conv2D compute the same function and are grouped here.",
    },
    "5i_ablate_autocorr_input": {
        "plainName": "Champion C with the squared input instead of decompression",
        "purpose": "Isolate how much of Champion C's accuracy comes from the expm1(6x) decompression rather than from the rest of the recipe.",
        "changed": "Switches both SpectralInverse2D layers to the earlier squared input (inverse FFT of x² on the convolution path, x² with DC removed on the disk branch) with no per-image L2 normalisation.",
        "baseId": "5i_champC",
        "baseContext": "Champion C with the decompressed input",
        "decision": "dropped",
        "decisionReason": "Scored 86.03% at seed 0, 0.36 pp below Champion C at the same seed (86.38%), so the decompressed input stays.",
    },
    "5ibn_resnet20_w16_bn": {
        "plainName": "ResNet-20 (width 16) on Champion C's recipe, BN folded",
        "purpose": "Check whether a BatchNorm ResNet-20 stops memorising random labels once it trains with Champion C's input, augmentation, and Forward-T loss.",
        "changed": "Swaps the five-convolution backbone for a CIFAR ResNet-20 (9 residual blocks, widths 16-32-64) trained with BatchNorm and PreciseBN; BatchNorm is folded into the convolutions before saving, so the saved model has none.",
        "baseId": "5i_champC",
        "baseContext": "Champion C's plain five-convolution backbone",
        "decision": "dropped",
        "decisionReason": "Scored 86.61% at seed 0 with 274,393 trainable parameters, no better than the 161,481-parameter Champion C, so it received no further seeds.",
    },
    "5ibn_minixcep_bn": {
        "plainName": "Mini-Xception on Champion C's recipe, BN folded",
        "purpose": "Check whether a small depthwise-separable network with BatchNorm matches Champion C at fewer parameters.",
        "changed": "Swaps the backbone for two stem convolutions and three separable residual blocks (48-96-160) trained with BatchNorm and PreciseBN, keeping the inner-disk branch; BatchNorm is folded into the convolutions before saving.",
        "baseId": "5i_champC",
        "baseContext": "Champion C's plain five-convolution backbone",
        "decision": "carried",
        "decisionReason": "Scored 86.67% ± 0.20 over five seeds at 99,865 trainable parameters (+0.19 pp against Champion C), so the variant without the disk and Forward-T was run next.",
    },
    "5ibn_minixcep_bn_simple": {
        "plainName": "Mini-Xception, BN folded (no inner disk, no Forward-T)",
        "purpose": "Give the mini-Xception the same simplification as C-simple and confirm it over ten seeds.",
        "changed": "Removes the inner-disk branch from the BN-folded mini-Xception: two stem convolutions, three separable residual blocks (48-96-160), GAP, softmax.",
        "baseId": "5ibn_minixcep_bn",
        "baseContext": "the mini-Xception with the inner-disk branch",
        "decision": "finalist",
        "decisionReason": "Scored 87.08% ± 0.18 over ten seeds as one undistilled model with 97,241 parameters, a tie with the most accurate candidate; it was not chosen because its interleaved CPU time is the slowest of the candidates (0.120 ms per image).",
    },
    "5k_w16": {
        "plainName": "C-simple at width 16",
        "purpose": "Lowest point of the Stage 5K width curve on the decompressed input.",
        "changed": "Narrows C-simple from widths 34-68-136 to 16-32-64 (35,881 parameters).",
        "baseId": "5i_ablate_no_disk",
        "baseContext": "C-simple at width 34",
        "decision": "dropped",
        "decisionReason": "Scored 86.04% over two seeds, too far below the width-34 base.",
    },
    "5k_w20": {
        "plainName": "C-simple at width 20",
        "purpose": "Test whether width 20 stays within X = 0.50 pp of the most accurate model.",
        "changed": "Narrows C-simple to widths 20-40-80 (55,649 parameters).",
        "baseId": "5i_ablate_no_disk",
        "baseContext": "C-simple at width 34",
        "decision": "dropped",
        "decisionReason": "Scored 86.56% ± 0.12 over eight seeds and 86.46% when distilled (two seeds), which cannot reach the 86.64% bar.",
    },
    "5k_w24": {
        "plainName": "Final model network: width-24 plain CoordConv on decompressed input",
        "purpose": "Find the smallest plain convnet that stays within X = 0.50 pp of the most accurate ten-seed model once it is distilled.",
        "changed": "Narrows C-simple to widths 24-24-48-48-96 (79,737 trainable parameters, 33.8M FLOPs); the layers are otherwise identical.",
        "baseId": "5i_ablate_no_disk",
        "baseContext": "C-simple at width 34",
        "decision": "kept",
        "decisionReason": "Final model. Standalone it scored 86.52% (two seeds); distilled it reached 86.80% ± 0.09 and 86.79% ± 0.16 over ten seeds, inside the X band at half the parameters of the most accurate candidate. The submitted pipeline (5g_reh_kd1_w24: one generation of distillation from ten width-34 teachers, fixed epochs, no early stopping) scored 86.70% ± 0.19 over five seeds.",
    },
    "5k_w28": {
        "plainName": "C-simple at width 28",
        "purpose": "Middle point of the Stage 5K width curve.",
        "changed": "Narrows C-simple to widths 28-56-112 (108,145 parameters).",
        "baseId": "5i_ablate_no_disk",
        "baseContext": "C-simple at width 34",
        "decision": "reference",
        "decisionReason": "Scored 86.90% ± 0.09 over three seeds as one undistilled model; kept as context in the final comparison because it was not run at ten seeds.",
    },
    "5k_w40": {
        "plainName": "C-simple at width 40",
        "purpose": "Check whether the decompressed input rewards more width than 34.",
        "changed": "Widens C-simple to widths 40-80-160 (219,289 parameters).",
        "baseId": "5i_ablate_no_disk",
        "baseContext": "C-simple at width 34",
        "decision": "dropped",
        "decisionReason": "Scored 86.77% over two seeds, no gain over width 34 at 38% more parameters.",
    },
    "5k_act_gelu": {
        "plainName": "C-simple with GELU activations",
        "purpose": "Screen GELU against ReLU on the decompressed input.",
        "changed": "Replaces ReLU with GELU in all five convolutions; layers and parameter count are unchanged.",
        "baseId": "5i_ablate_no_disk",
        "baseContext": "C-simple with ReLU",
        "decision": "dropped",
        "decisionReason": "Scored 86.95% over two seeds, inside the screening noise of about 0.2 pp around the base (86.90%), so ReLU stays.",
    },
    "5k_act_silu": {
        "plainName": "C-simple with SiLU activations",
        "purpose": "Screen SiLU against ReLU on the decompressed input.",
        "changed": "Replaces ReLU with SiLU in all five convolutions; layers and parameter count are unchanged.",
        "baseId": "5i_ablate_no_disk",
        "baseContext": "C-simple with ReLU",
        "decision": "dropped",
        "decisionReason": "Scored 87.11% over two seeds (+0.21 pp unpaired), the size of the largest gain expected by chance across about 20 two-seed screens; recorded as screening noise, not confirmed.",
    },
}


def compute_acc_stats(rows: list[dict[str, str]]) -> dict[str, Any]:
    """Recompute every accuracy strictly from integer counts in float64.

    Validation rows (Steps 3-5) enforce strict checks on val_correct / val_total,
    band counts, and infer_cpu_ms_per_img. Step 6 rows carry no validation fields
    (validation is inside the 25,498-image training set): the final student enforces
    strict checks on test_correct / test_total, and the ten teachers are marked
    training-only.
    """
    has_val = [r.get("val_correct", "") != "" for r in rows]
    if not any(has_val):
        assert all(int(r["step"]) == 6 for r in rows), "Non-Step-6 rows missing validation fields"
        assert all(r.get("val_acc", "") == "" and r.get("val_total", "") == "" for r in rows)
        has_test = [r.get("test_correct", "") != "" for r in rows]
        train_times = [float(r["train_time_s"]) for r in rows]
        if all(has_test):
            assert len(rows) == 1, f"Expected single test-evaluated Step 6 student, got {len(rows)}"
            r = rows[0]
            tc = int(float(r["test_correct"]))
            tt = int(float(r["test_total"]))
            t_acc = tc / tt
            assert math.isclose(t_acc, float(r["test_acc"]), rel_tol=0.0, abs_tol=1e-9), (
                f"test_acc mismatch on {r['run_id']}: {t_acc} vs {r['test_acc']}"
            )
            bc_c, bc_t = int(float(r["band_clean_correct"])), int(float(r["band_clean_total"]))
            bt_c, bt_t = int(float(r["band_streak_correct"])), int(float(r["band_streak_total"]))
            cpu_ms = float(r["infer_cpu_ms_per_img"])
            return {
                "evalSplit": "test",
                "nSeeds": 1,
                "meanPct": None,
                "sdPct": None,
                "seed0Pct": None,
                "bySeed": {},
                "testPct": t_acc * 100.0,
                "testCorrect": tc,
                "testTotal": tt,
                "testMacroF1": float(r["test_macro_f1"]),
                "testLoss": float(r["test_loss"]),
                "cleanTestPct": (bc_c / bc_t) * 100.0,
                "tauTestPct": (bt_c / bt_t) * 100.0,
                "cpuMsMed": cpu_ms,
                "cpuMsMin": cpu_ms,
                "cpuMsMax": cpu_ms,
                "trainTimeTotalS": sum(train_times),
            }
        assert not any(has_test), "Mixed test/train-only rows in Step 6 group"
        assert all(r.get("test_acc", "") == "" for r in rows)
        return {
            "evalSplit": "train_only",
            "nSeeds": len(rows),
            "meanPct": None,
            "sdPct": None,
            "seed0Pct": None,
            "bySeed": {},
            "cpuMsMed": None,
            "cpuMsMin": None,
            "cpuMsMax": None,
            "trainTimeTotalS": sum(train_times),
        }

    assert all(has_val), "Mixed validation and non-validation rows in one run group"
    accs_pct = []
    clean_pcts = []
    tau_pcts = []
    cpu_vals = []
    tot_c = 0
    tot_n = 0
    by_seed: dict[str, float] = {}
    seeds_unique = len({int(r["seed"]) for r in rows}) == len(rows)
    for r in rows:
        vc = int(float(r["val_correct"]))
        vt = int(float(r["val_total"]))
        acc = vc / vt
        csv_acc = float(r["val_acc"])
        assert math.isclose(acc, csv_acc, rel_tol=0.0, abs_tol=1e-9), (
            f"val_acc mismatch on {r['run_id']}: {acc} vs {csv_acc}"
        )
        pct = acc * 100.0
        accs_pct.append(pct)
        if seeds_unique:
            by_seed[str(int(r["seed"]))] = pct
        tot_c += vc
        tot_n += vt
        bc_c, bc_t = int(float(r["band_clean_correct"])), int(float(r["band_clean_total"]))
        bt_c, bt_t = int(float(r["band_streak_correct"])), int(float(r["band_streak_total"]))
        clean_pcts.append((bc_c / bc_t) * 100.0)
        tau_pcts.append((bt_c / bt_t) * 100.0)
        cpu_vals.append(float(r["infer_cpu_ms_per_img"]))

    if seeds_unique:
        by_seed = dict(sorted(by_seed.items(), key=lambda kv: int(kv[0])))

    n = len(accs_pct)
    mean_pct = sum(accs_pct) / n
    sd_pct = statistics.stdev(accs_pct) if n >= 2 else None
    return {
        "evalSplit": "val",
        "nSeeds": n,
        "meanPct": mean_pct,
        "sdPct": sd_pct,
        "seed0Pct": by_seed.get("0"),
        "bySeed": by_seed,
        "valCorrectSum": tot_c,
        "valTotalSum": tot_n,
        "cleanMeanPct": sum(clean_pcts) / n,
        "tauMeanPct": sum(tau_pcts) / n,
        "cpuMsMed": statistics.median(cpu_vals),
        "cpuMsMin": min(cpu_vals),
        "cpuMsMax": max(cpu_vals),
    }


def variant_stage_tag(step: int, key: str) -> str:
    if step == 3:
        if key == "screen_r5_patience30":
            return "Step 3 · Patience 30"
        if key == "screen_label_shuffle":
            return "Step 3 · Shuffled-label control"
        if key.startswith("screen_"):
            return "Step 3 · Training screen"
        return "Step 3 · Baseline ladder"
    if step == 4:
        if key.startswith("pbn_"):
            return "Step 4 · PreciseBN validation"
        if key.startswith("full200_"):
            return "Step 4 · Full 200 epochs"
        if key == "anchor_r5":
            return "Step 4 · Anchor"
        return "Step 4 · Capacity sweep"
    if key.startswith("5a_"):
        return "5A · Cleaning / OOF"
    if key.startswith("5b_"):
        return "5B · Optimiser / schedule / EMA"
    if key.startswith("5c_"):
        return "5C · Regularisation / aug"
    if key.startswith("item18_"):
        return "Item 18 · Inverse input"
    if key.startswith("5d_"):
        return "5D · Pretrained"
    if key.startswith("5e_"):
        if "born_again" in key:
            return "5E · Born-Again KD"
        if "_kd_" in key:
            return "5E · Distillation"
        return "5E · Shrinking"
    if key.startswith("5f_"):
        if "soup" in key:
            return "5F · Model soup"
        return "5F · Exploration"
    if key.startswith("5g_reh_"):
        return "5G · Fixed-epoch rehearsal"
    if key.startswith("5g_"):
        return "5G · Finalist confirmation"
    if key.startswith("5h_"):
        if key.startswith("5h_h1_"):
            return "5H · H1 schedule"
        if "_h4_" in key:
            return "5H · H4 ten-seed confirmation"
        if "_h3_" in key:
            return "5H · H3 stacks and policies"
        if "_neg_" in key:
            return "5H · Negative control"
        return "5H · H2 single augmentation"
    if key.startswith("5ibn_"):
        return "5I-BN · BatchNorm backbone"
    if key.startswith("5i_"):
        if key.startswith("5i_ablate_"):
            return "5I · Ablation"
        if key.startswith("5i_ext_"):
            return "5I-Extra · Settled base"
        return "5I · Champion reproduction"
    if key.startswith("5j_"):
        return "5J · Noise handling"
    if key.startswith("5k_"):
        if "_kd" in key:
            return "5K · Distillation"
        if key.startswith("5k_hp_"):
            return "5K · Hyperparameter"
        if key.startswith("5k_act_"):
            return "5K · Activation"
        return "5K · Width curve"
    if step == 6:
        if key == "6_final_student":
            return "Step 6 · Final deployed model (test)"
        if key == "6_final_teacher":
            return "Step 6 · Final teachers (train+val only)"
    raise ValueError(f"No stage tag defined for step {step} run group: {key}")


def main() -> None:
    with CSV_PATH.open("r", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    rows.sort(key=lambda r: (r["timestamp"], r["run_id"]))

    missing_keras: list[dict[str, Any]] = []
    by_sig: dict[Any, list[dict[str, Any]]] = {}
    sig_order: list[Any] = []
    parsed_graphs: dict[Any, dict[str, Any]] = {}
    sig_by_rung: dict[tuple[int, str], Any] = {}

    for row in rows:
        step = int(row["step"])
        rid = row["run_id"]
        csv_total = int(row["total_params"])
        csv_train = int(row["trainable_params"])
        csv_nontrain = int(row["non_trainable_params"])
        assert csv_train + csv_nontrain == csv_total, f"Param sum error on {rid}"

        # Ephemeral Step 6 training-only teachers share the exact architecture of 5g_reh_teacher_e60.
        if step == 6 and row["rung_or_screen"] == "6_final_teacher":
            ref_sig = sig_by_rung[(5, "5g_reh_teacher_e60")]
            ref_row = by_sig[ref_sig][0]
            assert (
                csv_train == int(ref_row["trainable_params"])
                and csv_total == int(ref_row["total_params"])
                and int(row["flops_per_image"]) == int(ref_row["flops_per_image"])
            ), f"Step 6 teacher {rid} params/FLOPs disagree with 5g_reh_teacher_e60"
            by_sig[ref_sig].append(row)
            sig_by_rung[(step, row["rung_or_screen"])] = ref_sig
            continue

        kpath = find_keras_path(rid, step)
        if kpath is None:
            missing_keras.append(
                {
                    "step": step,
                    "run_id": rid,
                    "rung_or_screen": row["rung_or_screen"],
                    "trainable_params": csv_train,
                    "total_params": csv_total,
                }
            )
            sig = ("MISSING_KERAS", step, row["rung_or_screen"], csv_train, csv_total)
            if sig not in by_sig:
                by_sig[sig] = []
                sig_order.append(sig)
                parsed_graphs[sig] = {"hasKeras": False, "layers": [], "visualSteps": []}
            by_sig[sig].append(row)
            continue

        with zipfile.ZipFile(kpath, "r") as zf:
            cfg = json.loads(zf.read("config.json"))
            wbytes = zf.read("model.weights.h5")
            with h5py.File(io.BytesIO(wbytes), "r") as hf:
                h5_total = sum_h5_total(hf)
                assert h5_total == csv_total, (
                    f"H5 weight count mismatch on {rid}: h5={h5_total} != csv={csv_total}"
                )
                sig = canonical_signature(cfg)
                if sig not in by_sig:
                    layers, mapped_total, _ = parse_functional_graph(cfg, hf["layers"])
                    assert mapped_total == csv_total, (
                        f"Per-layer mapped param mismatch on {rid}: mapped={mapped_total} != csv={csv_total}"
                    )
                    by_sig[sig] = []
                    sig_order.append(sig)
                    parsed_graphs[sig] = {
                        "hasKeras": True,
                        "layers": layers,
                        "sampleKeras": kpath.name,
                    }
        by_sig[sig].append(row)
        sig_by_rung.setdefault((step, row["rung_or_screen"]), sig)

    # Assemble canonical architecture records in exact first-run timestamp order.
    architectures: list[dict[str, Any]] = []
    arch_by_config_key: dict[tuple[int, str], str] = {}
    arch_by_id: dict[str, dict[str, Any]] = {}
    step_arch_counts: Counter[int] = Counter()

    for order_idx, sig in enumerate(sig_order, start=1):
        arch_rows = by_sig[sig]
        first = arch_rows[0]
        first_step = int(first["step"])
        first_key = first["rung_or_screen"]
        arch_id = first_key
        step_arch_counts[first_step] += 1

        # Group runs of this architecture by (step, rung_or_screen) in first-appearance order.
        cfg_groups: dict[tuple[int, str], list[dict[str, str]]] = {}
        cfg_order: list[tuple[int, str]] = []
        for r in arch_rows:
            ck = (int(r["step"]), r["rung_or_screen"])
            if ck not in cfg_groups:
                cfg_groups[ck] = []
                cfg_order.append(ck)
            cfg_groups[ck].append(r)
            arch_by_config_key[ck] = arch_id

        variants: list[dict[str, Any]] = []
        for ck_step, ck_key in cfg_order:
            grows = cfg_groups[(ck_step, ck_key)]
            st = compute_acc_stats(grows)
            variants.append(
                {
                    "step": ck_step,
                    "stageTag": variant_stage_tag(ck_step, ck_key),
                    "configKey": ck_key,
                    "firstTimestamp": grows[0]["timestamp"],
                    "hypothesis": grows[0]["hypothesis"],
                    "notes": grows[0]["notes"],
                    **st,
                }
            )

        # Primary stats: the introducing configuration.
        primary_var = variants[0]
        # Best variant on this exact architecture: prefer multi-seed (>= 5 seeds)
        # confirmed validation runs so a 1-seed screen, greedy soup, or non-val Step 6 run never dominates.
        valid_vars = [v for v in variants if "shuffle" not in v["configKey"] and v["meanPct"] is not None]
        multi_vars = [v for v in valid_vars if v["nSeeds"] >= 5]
        best_var = max(multi_vars or valid_vars, key=lambda v: v["meanPct"])

        ginfo = parsed_graphs[sig]
        layers = ginfo["layers"]
        dkind = classify_diagram_kind(arch_id, layers) if ginfo["hasKeras"] else "missing"
        vsteps = build_visual_steps(layers, dkind, arch_id) if ginfo["hasKeras"] else []
        if ginfo["hasKeras"]:
            vsum = sum(s["params"] for s in vsteps)
            assert vsum == int(first["total_params"]), (
                f"Visual steps param sum mismatch for {arch_id}: {vsum} != {first['total_params']}"
            )

        stage_id, stage_label = classify_stage(first_step, first_key)
        cmeta = CURATED_META.get(arch_id, {})
        plain_name = cmeta.get("plainName", first_key.replace("_", " "))
        purpose = cmeta.get("purpose", first["hypothesis"])
        changed = cmeta.get("changed", "New architectural configuration tested at this stage.")
        decision = cmeta.get("decision", "dropped")
        decision_reason = cmeta.get("decisionReason", first["notes"] or "Logged in experiments.csv.")

        # Strip verbose nested subLayers from MobileNetV3 in JSON to keep JS lean
        # (keep subLayerCount, subTrainableCount, params, shapes, and visualSteps).
        compact_layers = []
        for l in layers:
            cl = {k: v for k, v in l.items() if k != "subLayers"}
            compact_layers.append(cl)

        rec = {
            "id": arch_id,
            "order": order_idx,
            "firstTimestamp": first["timestamp"],
            "step": first_step,
            "stage": stage_id,
            "stageLabel": stage_label,
            "plainName": plain_name,
            "purpose": purpose,
            "changed": changed,
            "baseId": cmeta.get("baseId"),
            "baseContext": cmeta.get("baseContext"),
            "decision": decision,
            "decisionReason": decision_reason,
            "diagramKind": dkind,
            "hasKeras": ginfo["hasKeras"],
            "trainableParams": int(first["trainable_params"]),
            "nonTrainableParams": int(first["non_trainable_params"]),
            "totalParams": int(first["total_params"]),
            "flopsPerImage": int(first["flops_per_image"]),
            "configKeys": [v["configKey"] for v in variants],
            "totalRuns": len(arch_rows),
            "hypothesis": first["hypothesis"],
            "primary": primary_var,
            "best": best_var,
            "variants": variants,
            "layers": compact_layers,
            "visualSteps": vsteps,
        }
        architectures.append(rec)
        arch_by_id[arch_id] = rec

    # Build Step 4 12-model plain CoordConv grid matrix (exact Step 4 runs).
    grid4_map = {
        (3, 16, 1): "grid_s3_w16_c1",
        (3, 32, 1): "anchor_r5",
        (3, 64, 1): "grid_s3_w64_c1",
        (3, 16, 2): "grid_s3_w16_c2",
        (3, 32, 2): "grid_s3_w32_c2",
        (3, 64, 2): "grid_s3_w64_c2",
        (4, 16, 1): "grid_s4_w16_c1",
        (4, 32, 1): "grid_s4_w32_c1",
        (4, 64, 1): "grid_s4_w64_c1",
        (4, 16, 2): "grid_s4_w16_c2",
        (4, 32, 2): "grid_s4_w32_c2",
        (4, 64, 2): "grid_s4_w64_c2",
    }
    grid4: list[dict[str, Any]] = []
    for (st_n, w_n, c_n), cfg_key in grid4_map.items():
        s4_rows = [r for r in rows if int(r["step"]) == 4 and r["rung_or_screen"] == cfg_key]
        assert s4_rows, f"Missing Step 4 rows for {cfg_key}"
        stats = compute_acc_stats(s4_rows)
        # For grid_s3_w32_c2 also store 5-seed mean (seeds 0..4) beside 10-seed mean
        s5_sub = [r for r in s4_rows if int(r["seed"]) in (0, 1, 2, 3, 4)]
        stats_5 = compute_acc_stats(s5_sub) if len(s5_sub) == 5 else None
        aid = arch_by_config_key[(4, cfg_key)]
        grid4.append(
            {
                "stages": st_n,
                "width": w_n,
                "convs": c_n,
                "step4Key": cfg_key,
                "archId": aid,
                "trainableParams": int(s4_rows[0]["trainable_params"]),
                "totalParams": int(s4_rows[0]["total_params"]),
                "flopsPerImage": int(s4_rows[0]["flops_per_image"]),
                "nSeeds": stats["nSeeds"],
                "meanPct": stats["meanPct"],
                "sdPct": stats["sdPct"],
                "seed0Pct": stats["seed0Pct"],
                "bySeed": stats["bySeed"],
                "mean5Pct": stats_5["meanPct"] if stats_5 else None,
                "sd5Pct": stats_5["sdPct"] if stats_5 else None,
                "cpuMsMed": stats["cpuMsMed"],
                "isMain": cfg_key == "grid_s3_w32_c2",
                "isAnchor": cfg_key == "anchor_r5",
            }
        )

    # Build Stage 5G 10-seed finalists from step5_finalists_10seed.json, recomputing
    # EVERY accuracy strictly from val_correct / val_total in experiments.csv!
    rows_by_rid = {r["run_id"]: r for r in rows}
    finalists5g: list[dict[str, Any]] = []
    if FINALISTS_JSON.is_file():
        fjson = json.loads(FINALISTS_JSON.read_text(encoding="utf-8"))
        FIN_PLAIN = {
            "kd_autocorr": ("Main + autocorr (distilled)", "Distilled 10-teacher dual ensemble into 288k sq-inv main model"),
            "born_again_gen2": ("Main + autocorr (Born-Again Gen 2)", "Second-generation self-distillation on 288k sq-inv main model"),
            "mem_w24_autocorr": ("Mid-size w=24 + autocorr", "Standalone 163k width-24 sq-inv model (Stage 5H base)"),
            "kd_spec": ("Main spectrum (distilled)", "Distilled 10-teacher dual ensemble into 288k pure-spectrum main model"),
            "ens2_w20_dual": ("Packaged 2-member w=20 dual", "Two 113k width-20 models (spectrum + sq-inv) averaged inside one .keras file"),
            "mem_w20_autocorr": ("Narrow w=20 + autocorr", "Standalone 113k width-20 sq-inv model (X-rule pick by parameters)"),
            "main_w24": ("Mid-size w=24 (spectrum)", "Standalone 163k width-24 pure-spectrum model"),
            "mem_w20_spec": ("Narrow w=20 (spectrum)", "Standalone 113k width-20 pure-spectrum model"),
            "compact_w20": ("Compact residual w=20", "Standalone 118k width-20 BN-free residual model"),
            "mem_comp_autocorr": ("Compact residual w=16 + autocorr", "Standalone 75.5k compact residual sq-inv model"),
            "compact_crop24": ("Compact residual 24x24 crop", "Standalone 75.5k compact residual with 24x24 central crop (fewest FLOPs)"),
        }
        for fkey, fobj in fjson["finalists"].items():
            frows = [rows_by_rid[rid] for rid in fobj["run_ids"]]
            stats = compute_acc_stats(frows)
            assert math.isclose(stats["meanPct"], fobj["mean_pct"], rel_tol=0.0, abs_tol=1e-9), (
                f"10-seed finalist mean mismatch on {fkey}"
            )
            r0 = frows[0]
            aid = arch_by_config_key[(int(r0["step"]), r0["rung_or_screen"])]
            pname, pdesc = FIN_PLAIN.get(fkey, (fkey, fobj["label"]))
            finalists5g.append(
                {
                    "key": fkey,
                    "plainName": pname,
                    "description": pdesc,
                    "archId": aid,
                    "input": fobj["input"],
                    "trainableParams": int(r0["trainable_params"]),
                    "totalParams": int(r0["total_params"]),
                    "flopsPerImage": int(r0["flops_per_image"]),
                    "nSeeds": stats["nSeeds"],
                    "meanPct": stats["meanPct"],
                    "sdPct": stats["sdPct"],
                    "seed0Pct": stats["seed0Pct"],
                    "bySeed": stats["bySeed"],
                    "cleanMeanPct": stats["cleanMeanPct"],
                    "cpuMsMed": stats["cpuMsMed"],
                    "diffVsTopPp": fobj["diff_vs_top_pp"],
                    "cell1Models": int(fobj["cell1_models"]),
                    "withinX": abs(fobj["diff_vs_top_pp"]) <= 0.50,
                    "isTop": fkey == fjson["best_10s_key"],
                    "isXPick": fkey == fjson["pick_by_params_all"],
                }
            )
        finalists5g.sort(key=lambda x: (-x["meanPct"], x["trainableParams"]))

    # Build Step 5A-5C "same network, different training" summary straight from CSV.
    def stage_runs_summary(prefix: str, arch_id: str) -> dict[str, Any]:
        sub = [
            r
            for r in rows
            if int(r["step"]) == 5
            and r["rung_or_screen"].startswith(prefix)
            and arch_by_config_key[(5, r["rung_or_screen"])] == arch_id
        ]
        by_k: dict[str, list[dict[str, str]]] = defaultdict(list)
        for r in sub:
            by_k[r["rung_or_screen"]].append(r)
        cfgs = []
        for k, g in by_k.items():
            st = compute_acc_stats(g)
            cfgs.append({"configKey": k, **st})
        best = max(cfgs, key=lambda x: x["meanPct"]) if cfgs else None
        return {"nConfigs": len(cfgs), "nRuns": len(sub), "best": best}

    stage5abc = {
        "main5a": stage_runs_summary("5a_", "grid_s3_w32_c2"),
        "compact5a": stage_runs_summary("5a_", "explore_res_s3_w16"),
        "main5b": stage_runs_summary("5b_", "grid_s3_w32_c2"),
        "compact5b": stage_runs_summary("5b_", "explore_res_s3_w16"),
        "main5c": stage_runs_summary("5c_", "grid_s3_w32_c2"),
        "compact5c": stage_runs_summary("5c_", "explore_res_s3_w16"),
    }

    # Training-only diagram data (Distillation/Born-Again, Model Soups, Packaged Ensembles)
    def cfg_stat(step: int, key: str) -> dict[str, Any]:
        sub = [r for r in rows if int(r["step"]) == step and r["rung_or_screen"] == key]
        assert sub, f"Missing config S{step}:{key}"
        st = compute_acc_stats(sub)
        return {
            "configKey": key,
            "trainableParams": int(sub[0]["trainable_params"]),
            "flopsPerImage": int(sub[0]["flops_per_image"]),
            **st,
        }

    fin_by_key = {f["key"]: f for f in finalists5g}
    training_diagrams = {
        "distillation": {
            "teacherT1": cfg_stat(4, "grid_s3_w32_c2"),
            "teacherT2": cfg_stat(5, "5a_oof_fold"),
            "teacherT3": cfg_stat(4, "pbn_xcep_l"),
            "studentSpecBase": cfg_stat(5, "5c_main_combo_mixup02_radial_mask"),
            "studentAutocorrBase": cfg_stat(5, "item18_inv_autocorr"),
            "kdSpec5s": cfg_stat(5, "5e_main_kd_T4_s5_dual10_T2"),
            "kdSpec10s": fin_by_key.get("kd_spec"),
            "kdAutocorr5s": cfg_stat(5, "5e_main_kd_T4_s5_dual10_T2_a05_autocorr"),
            "kdAutocorr10s": fin_by_key.get("kd_autocorr"),
            "bornAgainGen2_5s": cfg_stat(5, "5e_main_born_again_gen2"),
            "bornAgainGen2_10s": fin_by_key.get("born_again_gen2"),
            "bornAgainGen3_s0": cfg_stat(5, "5e_main_born_again_gen3"),
            "narrowKdW20": cfg_stat(5, "5g_kd_w20_autocorr"),
            "narrowKdW24": cfg_stat(5, "5g_kd_w24_autocorr"),
        },
        "soups": {
            "parent": compute_acc_stats(
                [r for r in rows if r["run_id"] == "s5_5e_main_born_again_gen2_s0"]
            ),
            "uniform": cfg_stat(5, "5f_soup_uniform"),
            "greedy": cfg_stat(5, "5f_soup_greedy"),
            "nMembers": 6,
            "trainableParams": 288457,
        },
        "ensembles": [
            {
                "id": "5f_ens2_w20_dual",
                "plainName": "2-member width-20 dual ensemble",
                "members": [fin_by_key.get("mem_w20_spec"), fin_by_key.get("mem_w20_autocorr")],
                "packaged": fin_by_key.get("ens2_w20_dual"),
            },
            {
                "id": "5f_ens3_compact_dual",
                "plainName": "3-member compact dual ensemble",
                "members": [
                    cfg_stat(5, "5e_shrink_compact_crop24"),
                    cfg_stat(5, "5c_compact_combo_mixup02_radial_mask"),
                    cfg_stat(5, "5f_mem_comp_autocorr"),
                ],
                "packaged": cfg_stat(5, "5f_ens3_compact_dual"),
            },
            {
                "id": "5f_ens2_main_dual",
                "plainName": "2-member width-32 main dual ensemble",
                "members": [
                    cfg_stat(5, "5c_main_combo_mixup02_radial_mask"),
                    cfg_stat(5, "item18_inv_autocorr"),
                ],
                "packaged": cfg_stat(5, "5f_ens2_main_dual"),
            },
        ],
    }

    # Stages 5H to 5K and the 5G rehearsal: one card per stage, driven by run-group prefix.
    def multi_stat(keys: list[str]) -> dict[str, Any]:
        sub = [r for r in rows if int(r["step"]) == 5 and r["rung_or_screen"] in keys]
        assert sub, f"Missing step 5 run groups {keys}"
        assert len({int(r["seed"]) for r in sub}) == len(sub), f"Duplicate seeds across {keys}"
        assert len({(r["trainable_params"], r["flops_per_image"]) for r in sub}) == 1, f"Mixed networks across {keys}"
        aids = {arch_by_config_key[(5, k)] for k in keys}
        assert len(aids) == 1, f"Run groups {keys} span several architectures: {aids}"
        return {
            "configKeys": keys,
            "archId": aids.pop(),
            "trainableParams": int(sub[0]["trainable_params"]),
            "totalParams": int(sub[0]["total_params"]),
            "flopsPerImage": int(sub[0]["flops_per_image"]),
            **compute_acc_stats(sub),
        }

    def stage_configs(prefixes: tuple[str, ...]) -> list[dict[str, Any]]:
        seen: dict[str, list[dict[str, str]]] = {}
        for r in rows:
            k = r["rung_or_screen"]
            if int(r["step"]) == 5 and k.startswith(prefixes):
                seen.setdefault(k, []).append(r)
        return [
            {
                "configKey": k,
                "stageTag": variant_stage_tag(5, k),
                "archId": arch_by_config_key[(5, k)],
                "trainableParams": int(g[0]["trainable_params"]),
                "hypothesis": g[0]["hypothesis"],
                **compute_acc_stats(g),
            }
            for k, g in seen.items()
        ]

    def fmt(st: dict[str, Any]) -> str:
        if st["nSeeds"] >= 3:
            return f"{st['meanPct']:.2f}% ± {st['sdPct']:.2f} over {st['nSeeds']} seeds"
        return f"{st['meanPct']:.2f}% over {st['nSeeds']} seed{'s' if st['nSeeds'] > 1 else ''}"

    part2 = json.loads(PART2_JSON.read_text(encoding="utf-8"))
    rehearsal = json.loads(REHEARSAL_JSON.read_text(encoding="utf-8"))

    # Final comparison table of Stage 5G part 2. Accuracies are recomputed from the CSV;
    # the JSON supplies only Cell 1 model counts and interleaved CPU medians.
    CAND_RUNS: dict[str, tuple[list[str], str, str]] = {
        "champA_nodisk_nofwdT_5h": (["5h_a_h4_carry"], "A-simple + shot noise (width 34, distilled)", "C-simple network distilled from the ten Stage 5E dual-domain teachers, trained with shot-noise augmentation"),
        "minixcep_bn_simple": (["5ibn_minixcep_bn_simple"], "Mini-Xception, BN folded", "One undistilled depthwise-separable model; BatchNorm folded into the convolutions before saving"),
        "champA_nodisk_nofwdT": (["5i_ext_champA_simple"], "A-simple (width 34, distilled)", "C-simple network distilled from the ten Stage 5E dual-domain teachers"),
        "champC_nodisk_nofwdT_5h": (["5h_c_m_shot_noise", "5h_c_h4_h2_m"], "C-simple + shot noise (width 34)", "One undistilled width-34 plain CoordConv model trained with shot-noise augmentation; ten of these are the final model's teachers"),
        "champA": (["5i_champA"], "Champion A (inner disk, Forward-T, distilled)", "Width-34 network with the inner-disk branch, Forward-T loss, and distillation"),
        "5k_kd_w24": (["5k_kd_w24"], "Width 24, distilled from A-simple (two generations)", "Final model network distilled from ten A-simple models, which were themselves distilled"),
        "5k_kd1_w24_t4": (["5k_kd1_w24_t4"], "Width 24, distilled from the Stage 5E teachers (one generation)", "Final model network distilled in one generation from the ten Stage 5E dual-domain teachers"),
        "champC_nodisk_nofwdT": (["5i_ablate_nodisk_nofwdT"], "C-simple (width 34)", "One undistilled width-34 plain CoordConv model on the decompressed input"),
        "5k_w28_3s": (["5k_w28"], "Width 28 standalone (three seeds)", "One undistilled width-28 model; context only because it was not run at ten seeds"),
    }
    # Row labels short enough for the 250 px name column of Lab 4.
    CAND_SHORT = {
        "champA_nodisk_nofwdT_5h": "A-simple + shot noise (w34, KD)",
        "minixcep_bn_simple": "Mini-Xception, BN folded",
        "champA_nodisk_nofwdT": "A-simple (w34, KD)",
        "champC_nodisk_nofwdT_5h": "C-simple + shot noise (w34)",
        "champA": "Champion A (disk, Fwd-T, KD)",
        "5k_kd_w24": "Width 24, KD from A-simple",
        "5k_kd1_w24_t4": "Width 24, KD from 5E teachers",
        "champC_nodisk_nofwdT": "C-simple (w34)",
        "5k_w28_3s": "Width 28 standalone",
    }
    final_candidates: list[dict[str, Any]] = []
    table_keys = [row["Model"] for row in part2["comparison_table_rows"]]
    assert sorted(table_keys) == sorted(CAND_RUNS), f"Stage 5G part 2 table changed: {table_keys}"
    for row in part2["comparison_table_rows"]:
        ckey = row["Model"]
        keys, pname, pdesc = CAND_RUNS[ckey]
        st = multi_stat(keys)
        audit = part2["fp32_audit"][ckey]
        assert st["nSeeds"] == audit["n_seeds"], f"Seed count mismatch on candidate {ckey}"
        assert math.isclose(st["meanPct"], audit["gpu_tf32_mean_pct"], rel_tol=0.0, abs_tol=1e-9), (
            f"Candidate mean mismatch on {ckey}: {st['meanPct']} vs {audit['gpu_tf32_mean_pct']}"
        )
        assert st["trainableParams"] == int(row["Params (folded)"]), f"Parameter mismatch on candidate {ckey}"
        assert st["flopsPerImage"] == int(row["FLOPs"]), f"FLOPs mismatch on candidate {ckey}"
        final_candidates.append(
            {
                "key": ckey,
                "plainName": pname,
                "shortName": CAND_SHORT[ckey],
                "description": pdesc,
                "isCandidate": row["Status"].startswith("Candidate"),
                "cell1Models": int(row["Cell 1 Models"]),
                "cpuInterleavedMs": float(row["CPU med (ms/img)"]),
                **st,
            }
        )
    final_candidates.sort(key=lambda x: (-x["meanPct"], x["trainableParams"]))
    top_cand = max((c for c in final_candidates if c["nSeeds"] == 10), key=lambda x: x["meanPct"])
    assert top_cand["key"] == part2["top_cpu_fp32_key"], "Most accurate ten-seed candidate differs from Stage 5G part 2"
    for c in final_candidates:
        c["diffVsTopPp"] = c["meanPct"] - top_cand["meanPct"]
        c["isTop"] = c["key"] == top_cand["key"]
        c["withinX"] = c["nSeeds"] == 10 and -c["diffVsTopPp"] <= 0.50
        assert c["withinX"] == c["isCandidate"], f"X-band status of {c['key']} differs from Stage 5G part 2"

    # The final model: the fixed-epoch rehearsal of the submitted pipeline.
    fspec = rehearsal["final_model_spec"]
    final_st = multi_stat([fspec["student_config"]])
    teacher_st = multi_stat([fspec["teacher_config"]])
    assert final_st["trainableParams"] == int(fspec["student_params"]), "Final model parameter count mismatch"
    assert final_st["flopsPerImage"] == int(fspec["student_flops"]), "Final model FLOPs mismatch"
    assert final_st["nSeeds"] == int(rehearsal["student_kd1_w24"]["n_seeds"]), "Final model seed count mismatch"
    assert math.isclose(final_st["meanPct"], rehearsal["student_kd1_w24"]["gpu_mean_pct"], rel_tol=0.0, abs_tol=1e-9), (
        "Final model rehearsal mean differs from the CSV"
    )
    assert math.isclose(teacher_st["meanPct"], rehearsal["teachers_e60"]["indiv_gpu_mean_pct"], rel_tol=0.0, abs_tol=1e-9), (
        "Rehearsal teacher mean differs from the CSV"
    )
    n_teachers = teacher_st["nSeeds"]
    same_net = [c for c in final_candidates if c["archId"] == final_st["archId"] and c["nSeeds"] == 10]
    assert same_net, "No ten-seed candidate shares the final model's network"
    # Attach Step 6 deployed student (test accuracy) and its 10 training-only teachers when present.
    s6_stu_rows = [r for r in rows if int(r["step"]) == 6 and r["rung_or_screen"] == "6_final_student"]
    s6_tch_rows = [r for r in rows if int(r["step"]) == 6 and r["rung_or_screen"] == "6_final_teacher"]
    step6_final: dict[str, Any] | None = None
    if s6_stu_rows and s6_tch_rows:
        s6_stu_st = compute_acc_stats(s6_stu_rows)
        s6_tch_st = compute_acc_stats(s6_tch_rows)
        assert s6_stu_st["evalSplit"] == "test" and s6_tch_st["evalSplit"] == "train_only"
        assert arch_by_config_key[(6, "6_final_student")] == final_st["archId"]
        assert arch_by_config_key[(6, "6_final_teacher")] == teacher_st["archId"]
        if STEP6_EVAL_JSON.is_file():
            s6_ev = json.loads(STEP6_EVAL_JSON.read_text(encoding="utf-8"))
            assert s6_stu_st["testCorrect"] == int(s6_ev["test_correct"])
            assert math.isclose(s6_stu_st["testPct"], float(s6_ev["test_acc_pct"]), rel_tol=0.0, abs_tol=1e-9)
            wilson_lo = float(s6_ev["wilson_95_low_pct"])
            wilson_hi = float(s6_ev["wilson_95_high_pct"])
        else:
            wilson_lo = wilson_hi = None
        cell1_gpu_min = (s6_stu_st["trainTimeTotalS"] + s6_tch_st["trainTimeTotalS"]) / 60.0
        if STEP6_TRAIN_JSON.is_file():
            s6_tr = json.loads(STEP6_TRAIN_JSON.read_text(encoding="utf-8"))
            cell1_gpu_min = float(s6_tr["timing_summary"]["cell1_total_min"])
        step6_final = {
            "modelFile": "s4126139_project1_model.keras",
            "fitImages": 25498,
            "cell1GpuMin": cell1_gpu_min,
            "student": {
                "configKey": "6_final_student",
                "runId": s6_stu_rows[0]["run_id"],
                "archId": arch_by_config_key[(6, "6_final_student")],
                "trainableParams": int(s6_stu_rows[0]["trainable_params"]),
                "totalParams": int(s6_stu_rows[0]["total_params"]),
                "flopsPerImage": int(s6_stu_rows[0]["flops_per_image"]),
                "wilsonLowPct": wilson_lo,
                "wilsonHighPct": wilson_hi,
                **s6_stu_st,
            },
            "teachers": {
                "configKey": "6_final_teacher",
                "archId": arch_by_config_key[(6, "6_final_teacher")],
                "trainableParams": int(s6_tch_rows[0]["trainable_params"]),
                "totalParams": int(s6_tch_rows[0]["total_params"]),
                "flopsPerImage": int(s6_tch_rows[0]["flops_per_image"]),
                **s6_tch_st,
            },
        }

    final_model = {
        "key": fspec["student_config"],
        "plainName": "Final model: width-24 plain CoordConv, distilled from ten width-34 teachers",
        "shortName": "Final model (width 24, distilled)",
        "description": (
            f"Width-24 plain CoordConv convnet on the decompressed inverse-transform input, distilled in one generation from "
            f"{n_teachers} width-34 C-simple + shot noise teachers; fixed epochs, no early stopping"
        ),
        "teacherKey": fspec["teacher_config"],
        "teacher": teacher_st,
        "nTeachers": n_teachers,
        "cell1Models": n_teachers + 1,
        "teacherStopEpoch": int(fspec["teacher_stop_epoch"]),
        "studentEpochs": int(fspec["student_epochs"]),
        "predictBatchSize": int(fspec["predict_fn_batch_size"]),
        "tenSeedSameNetworkKeys": [c["key"] for c in same_net],
        "cpuInterleavedMs": min(c["cpuInterleavedMs"] for c in same_net),
        "diffVsTopPp": final_st["meanPct"] - top_cand["meanPct"],
        "step6": step6_final,
        **final_st,
    }
    arch_by_id[final_st["archId"]]["isFinalModel"] = True

    c_simple = next(c for c in final_candidates if c["key"] == "champC_nodisk_nofwdT")
    c_shot = next(c for c in final_candidates if c["key"] == "champC_nodisk_nofwdT_5h")
    a_shot = top_cand
    xcep = next(c for c in final_candidates if c["key"] == "minixcep_bn_simple")
    kd1 = next(c for c in final_candidates if c["key"] == "5k_kd1_w24_t4")
    champ_c, champ_a = cfg_stat(5, "5i_champC"), cfg_stat(5, "5i_champA")
    w24_base = fin_by_key["mem_w24_autocorr"]

    def stage_card(sid: str, prefixes: tuple[str, ...], stage_ids: tuple[str, ...], **text: Any) -> dict[str, Any]:
        cfgs = stage_configs(prefixes)
        assert cfgs, f"No runs for stage card {sid}"
        return {
            "id": sid,
            "archIds": [a["id"] for a in architectures if a["stage"] in stage_ids],
            "nConfigs": len(cfgs),
            "nRuns": sum(c["nSeeds"] for c in cfgs),
            "configs": cfgs,
            **text,
        }

    stage5late = [
        stage_card(
            "5i", ("5i_", "5ibn_"), ("step5_5i", "step5_5ibn"),
            title="Stage 5I · Decompressed input, the champions, and their ablations",
            purpose="Reproduce two models found by a separate automated search: the stored spectra are log-compressed, so undoing the compression inside the model before the inverse FFT gives the convolutions a cleaner input. Then test which parts of those models are needed, and whether BatchNorm backbones work on the same recipe.",
            changed="Adds SpectralInverse2D (expm1(6x), DC removed, per-image L2, inverse FFT) in place of InverseSpectrum2D, an optional fixed inner-disk branch (InnerDiskExtract and a frozen PCA projection), and BatchNorm ResNet-20 and mini-Xception backbones saved with BatchNorm folded into the convolutions.",
            spotlightId="5i_champC",
            spotlightPrevId="5f_mem_w24_autocorr",
            decision="carried",
            decisionText=(
                f"Champion C scored {fmt(champ_c)} and Champion A (distilled) {fmt(champ_a)}. Removing the inner-disk branch and the Forward-T loss gave C-simple "
                f"({c_simple['trainableParams']:,} parameters, {fmt(c_simple)}), the base for every later stage. The BN-folded mini-Xception without the disk reached {fmt(xcep)} "
                f"with {xcep['trainableParams']:,} parameters as one undistilled model."
            ),
        ),
        stage_card(
            "5h", ("5h_",), ("step5_5h",),
            title="Stage 5H · Longer schedules and the complete augmentation sweep",
            purpose="Test longer cosine schedules and every spectrum-safe augmentation family (rotations, radial scaling, masks, noise, mixing, repeated views, policies), with a left-right flip and a 90° rotation as negative controls.",
            changed="No inference layer changes: every augmentation is a training-only layer stripped before saving. H1 ran on the width-24 squared-input model; H2 to H4 were re-based on C-simple once Stage 5I had settled it.",
            spotlightId="5i_ablate_no_disk",
            spotlightPrevId="5f_mem_w24_autocorr",
            decision="kept",
            decisionText=(
                f"Shot noise on the power spectrum was the only augmentation confirmed at ten seeds: C-simple + shot noise scored {fmt(c_shot)} and the distilled A-simple + shot noise {fmt(a_shot)}, "
                f"the most accurate ten-seed model. Stacks, RandAugment, and TrivialAugment added nothing beyond shot noise, and both negative controls lowered accuracy as Step 1 predicted. "
                f"For comparison, the earlier width-24 squared-input model scored {fmt(w24_base)}."
            ),
        ),
        stage_card(
            "5j", ("5j_",), ("step5_5j",),
            title="Stage 5J · Noise-handling methods not yet tried",
            purpose="Screen the remaining label-noise families on C-simple + shot noise: co-teaching, a reduced DivideMix, a class-dependent Forward-T for the f and k pair, dropping or relabelling 187 flagged f and k images, and the Active-Passive loss.",
            changed="No inference layer changes: only the loss, the sample selection, or the training labels differ.",
            decision="dropped",
            decisionText=f"None of the five families beat C-simple + shot noise ({c_shot['meanPct']:.2f}% over ten seeds) at two seeds, so the training recipe stayed as it was.",
        ),
        stage_card(
            "5k", ("5k_",), ("step5_5k",),
            title="Stage 5K · Re-tuning, the width curve, and distillation into width 24",
            purpose="Re-tune C-simple on the decompressed input (learning rate, weight decay, EMA, batch size, epochs, activation), measure accuracy against width from 16 to 40, and distil the best teachers into the narrow widths.",
            changed="Narrows or widens the five convolutions (base width 16, 20, 24, 28, or 40 instead of 34) or swaps ReLU for GELU or SiLU; the hyperparameter and distillation runs change no layer.",
            spotlightId="5k_w24",
            spotlightPrevId="5i_ablate_no_disk",
            decision="kept",
            decisionText=(
                f"No hyperparameter or activation screen stood clear of the two-seed screening noise. Width 24 ({kd1['trainableParams']:,} parameters) distilled in one generation reached "
                f"{fmt(kd1)}, {abs(kd1['diffVsTopPp']):.2f} pp below the most accurate model and inside X = 0.50 pp, at half its parameters and about half its CPU time per image "
                f"({kd1['cpuInterleavedMs']:.3f} against {a_shot['cpuInterleavedMs']:.3f} ms, interleaved)."
            ),
        ),
        stage_card(
            "5g_reh", ("5g_reh_",), (),
            title="Stage 5G · Fixed-epoch rehearsal of the final pipeline",
            purpose="Run the exact pipeline that Step 6 will run, with no early stopping on validation: train the teachers for a fixed number of epochs, then distil the width-24 student for its full schedule.",
            changed="No inference layer changes: the teachers are the C-simple network and the student is the width-24 network of Stage 5K.",
            spotlightId=final_model["archId"],
            spotlightPrevId=teacher_st["archId"],
            decision="kept",
            decisionText=(
                f"The {n_teachers} width-34 teachers stopped at epoch {final_model['teacherStopEpoch']} scored {fmt(teacher_st)} each; the width-24 student scored {fmt(final_st)} "
                f"with {final_st['trainableParams']:,} trainable parameters. This is the final model."
            ),
        ),
    ]
    # Page order follows the stage letters (5H started before 5I and was re-based on its result).
    stage5late.sort(key=lambda card: ["5h", "5i", "5j", "5k", "5g_reh"].index(card["id"]))
    covered = {c["configKey"] for card in stage5late for c in card["configs"]}
    late_keys = {r["rung_or_screen"] for r in rows if int(r["step"]) == 5 and r["rung_or_screen"].startswith(("5h_", "5i_", "5ibn_", "5j_", "5k_", "5g_reh_"))}
    assert covered == late_keys, f"Stage cards miss run groups: {sorted(late_keys - covered)}"

    has_5h = any(r["rung_or_screen"].startswith("5h_") for r in rows)
    payload = {
        "generatedFrom": "artifacts/experiments.csv",
        "summary": {
            "totalRuns": len(rows),
            "totalArchitectures": len(architectures),
            "architecturesByStep": {
                "3": step_arch_counts[3],
                "4": step_arch_counts[4],
                "5": step_arch_counts[5],
            },
            "missingKerasCount": len(missing_keras),
            "missingKerasRuns": missing_keras,
            "stage5hStatus": "logged" if has_5h else "in_progress",
            "valTotal": int(rows[0]["val_total"]),
        },
        "architectures": architectures,
        "grid4": grid4,
        "finalists5g": finalists5g,
        "stage5abc": stage5abc,
        "trainingDiagrams": training_diagrams,
        "stage5late": stage5late,
        "finalCandidates": final_candidates,
        "finalModel": final_model,
    }

    js_text = (
        "/* Auto-generated by explainer/tools/build_models_data.py -- do not edit by hand.\n"
        "   Source: artifacts/experiments.csv and saved .keras archives.\n"
        "*/\n"
        "window.MODELS_DATA = "
        + json.dumps(payload, separators=(",", ":"), ensure_ascii=False)
        + ";\n"
    )
    OUT_JS.write_text(js_text, encoding="utf-8")

    # Print required summary.
    print(f"Wrote {OUT_JS} ({len(js_text):,} bytes)")
    print(f"Total logged runs verified: {len(rows)}")
    print(f"Distinct canonical architectures: {len(architectures)}")
    for st in (3, 4, 5):
        print(f"  Step {st} first-appearance architectures: {step_arch_counts[st]}")
    print(f"Runs without a .keras file: {len(missing_keras)}")
    if missing_keras:
        for m in missing_keras[:20]:
            print("  MISSING:", m)
    print("Stage 5H status:", payload["summary"]["stage5hStatus"])
    print("All asserts PASSED (H5 total params == CSV total_params; per-layer sums match; shapes match; val_correct/val_total == val_acc).")


if __name__ == "__main__":
    main()
