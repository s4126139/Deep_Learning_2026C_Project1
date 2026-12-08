"""Write a candidate reduced notebook: the submitted one (repository root, HEAD) with the smallest change
that gives the student a half-plane input, and optionally a narrower student.

    uv run python artifacts/headroom/candidate/make_candidate_nb.py B_half 24
    uv run python artifacts/headroom/candidate/make_candidate_nb.py C_half_w20 20

Every edit is an exact string replacement asserted to match once; Markdown cells, Cell 3, metadata, and
cell ids are copied unchanged, and the outputs stay empty. Prints the line diff per cell.
"""

import difflib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SUBMITTED = "s4126139_project1_reduced_notebook.ipynb"

ADD_COORDS_OLD = '''    """Append fixed Fourier-centred (u, v, r) coordinate channels to (B, 32, 32, C)."""

    def call(self, inputs):
        # Construct fixed (u, v, r) coordinates centred at (16, 16) and tile over the batch.
        xs = (np.arange(32, dtype=np.float32) - 16.0) / 16.0
        ys = (16.0 - np.arange(32, dtype=np.float32)) / 16.0
        uu, vv = np.meshgrid(xs, ys, indexing="xy")
        grid = np.stack([uu, vv, np.sqrt(uu * uu + vv * vv).astype(np.float32)], axis=-1)[None]
        coords = tf.broadcast_to(
            tf.constant(grid, dtype=inputs.dtype),
            tf.concat([tf.shape(inputs)[:1], [32, 32, 3]], axis=0),
        )
        return tf.concat([inputs, coords], axis=-1)
'''
ADD_COORDS_NEW = '''    """Append fixed Fourier-centred (u, v, r) coordinate channels to (B, H, 32, C) for the map's first H rows."""

    def call(self, inputs):
        # Construct fixed (u, v, r) coordinates centred at (16, 16), keep the input's rows, and tile over the batch.
        rows = int(inputs.shape[1])
        xs = (np.arange(32, dtype=np.float32) - 16.0) / 16.0
        ys = (16.0 - np.arange(32, dtype=np.float32)) / 16.0
        uu, vv = np.meshgrid(xs, ys, indexing="xy")
        grid = np.stack([uu, vv, np.sqrt(uu * uu + vv * vv).astype(np.float32)], axis=-1)[None, :rows]
        coords = tf.broadcast_to(
            tf.constant(grid, dtype=inputs.dtype),
            tf.concat([tf.shape(inputs)[:1], [rows, 32, 3]], axis=0),
        )
        return tf.concat([inputs, coords], axis=-1)


@keras.saving.register_keras_serializable(package="project1")
class HalfPlaneCrop(keras.layers.Layer):
    """Keep rows 0 to 16 of the point-symmetric autocorrelation map, which hold every lag (no weights)."""

    def call(self, inputs):
        return inputs[:, :17, :, :]
'''


def edit(src: str, old: str, new: str) -> str:
    assert src.count(old) == 1, f"expected exactly one match for:\n{old}"
    return src.replace(old, new)


def cell1(src: str, width: int) -> str:
    src = edit(src, ADD_COORDS_OLD, ADD_COORDS_NEW)
    src = edit(src, "def _build_coordconv(ref_inv: np.ndarray, width: int, seed: int, include_aug: bool) -> keras.Model:",
               "def _build_coordconv(ref_inv: np.ndarray, width: int, seed: int, include_aug: bool, half_plane: bool = False) -> keras.Model:")
    src = edit(src, '''    inv_t = SpectralInverse2D(exp_k=6.0, name="inv_spec")(xs)
    norm_layer = keras.layers.Normalization(axis=None, name="norm_inv")
''', '''    inv_t = SpectralInverse2D(exp_k=6.0, name="inv_spec")(xs)
    # Student only: keep rows 0 to 16 of the map and adapt the Normalization on the same rows.
    if half_plane:
        inv_t = HalfPlaneCrop(name="half_plane")(inv_t)
        ref_inv = ref_inv[:, :17]
    norm_layer = keras.layers.Normalization(axis=None, name="norm_inv")
''')
    src = edit(src, "def _strip_augmentations(trained_mdl: keras.Model, ref_inv: np.ndarray, width: int, check_batch: np.ndarray) -> keras.Model:",
               "def _strip_augmentations(trained_mdl: keras.Model, ref_inv: np.ndarray, width: int, check_batch: np.ndarray, half_plane: bool = False) -> keras.Model:")
    src = edit(src, "    clean = _build_coordconv(ref_inv=ref_inv, width=width, seed=0, include_aug=False)",
               "    clean = _build_coordconv(ref_inv=ref_inv, width=width, seed=0, include_aug=False, half_plane=half_plane)")
    src = edit(src, "def _train_single(ref_inv: np.ndarray, y_target: np.ndarray, width: int, seed: int, stop_epoch: int, schedule_epochs: int = 100):",
               "def _train_single(ref_inv: np.ndarray, y_target: np.ndarray, width: int, seed: int, stop_epoch: int, schedule_epochs: int = 100, half_plane: bool = False):")
    src = edit(src, "    mdl = _build_coordconv(ref_inv=ref_inv, width=width, seed=seed, include_aug=True)",
               "    mdl = _build_coordconv(ref_inv=ref_inv, width=width, seed=seed, include_aug=True, half_plane=half_plane)")
    src = edit(src, "    clean = _strip_augmentations(mdl, ref_inv=ref_inv, width=width, check_batch=X_fit[:256])",
               "    clean = _strip_augmentations(mdl, ref_inv=ref_inv, width=width, check_batch=X_fit[:256], half_plane=half_plane)")
    src = edit(src, "# Train the final width-24 student (seed 0, 100 epochs, debiased EMA weights; no file written).",
               f"# Train the final width-{width} half-plane student (seed 0, 100 epochs, debiased EMA weights; no file written).")
    src = edit(src, '''    width=24,
    seed=0,
    stop_epoch=100,
    schedule_epochs=100,
)''', f'''    width={width},
    seed=0,
    stop_epoch=100,
    schedule_epochs=100,
    half_plane=True,
)''')
    if width != 24:
        src = edit(src, "# Cell 1: Define and Train the final width-24 CoordConv model from student_dataset.npz.",
                   f"# Cell 1: Define and Train the final width-{width} CoordConv model from student_dataset.npz.")
        src = edit(src, "# Construct the 3-stage plain CoordConv architecture (width 34 teachers or width 24 student).",
                   f"# Construct the 3-stage plain CoordConv architecture (width 34 teachers or width {width} student).")
    return src


H16_CLASS = '''

@keras.saving.register_keras_serializable(package="project1")
class HalfPlaneCrop(keras.layers.Layer):
    """Keep rows 1 to 16 of the point-symmetric map and its coordinates (lags 15 to 0; drops row 0, lag -16; no weights)."""

    def call(self, inputs):
        return inputs[:, 1:17, :, :]
'''


def cell1_h16(src: str, width: int) -> str:
    """Rows 1 to 16: AddCoords2D stays as submitted; the crop follows the coordinates, so map and coordinates are cut together."""
    src = edit(src, ADD_COORDS_OLD, ADD_COORDS_OLD + H16_CLASS)
    src = edit(src, "def _build_coordconv(ref_inv: np.ndarray, width: int, seed: int, include_aug: bool) -> keras.Model:",
               "def _build_coordconv(ref_inv: np.ndarray, width: int, seed: int, include_aug: bool, half_plane: bool = False) -> keras.Model:")
    src = edit(src, '''    norm_layer.adapt(ref_inv)
    x = AddCoords2D(name="add_coords")(norm_layer(inv_t))
''', '''    # Student only: adapt on rows 1 to 16 and keep those rows of the normalised map and its coordinates.
    norm_layer.adapt(ref_inv[:, 1:17] if half_plane else ref_inv)
    x = AddCoords2D(name="add_coords")(norm_layer(inv_t))
    if half_plane:
        x = HalfPlaneCrop(name="half_plane")(x)
''')
    for old, new in (
        ("def _strip_augmentations(trained_mdl: keras.Model, ref_inv: np.ndarray, width: int, check_batch: np.ndarray) -> keras.Model:",
         "def _strip_augmentations(trained_mdl: keras.Model, ref_inv: np.ndarray, width: int, check_batch: np.ndarray, half_plane: bool = False) -> keras.Model:"),
        ("    clean = _build_coordconv(ref_inv=ref_inv, width=width, seed=0, include_aug=False)",
         "    clean = _build_coordconv(ref_inv=ref_inv, width=width, seed=0, include_aug=False, half_plane=half_plane)"),
        ("def _train_single(ref_inv: np.ndarray, y_target: np.ndarray, width: int, seed: int, stop_epoch: int, schedule_epochs: int = 100):",
         "def _train_single(ref_inv: np.ndarray, y_target: np.ndarray, width: int, seed: int, stop_epoch: int, schedule_epochs: int = 100, half_plane: bool = False):"),
        ("    mdl = _build_coordconv(ref_inv=ref_inv, width=width, seed=seed, include_aug=True)",
         "    mdl = _build_coordconv(ref_inv=ref_inv, width=width, seed=seed, include_aug=True, half_plane=half_plane)"),
        ("    clean = _strip_augmentations(mdl, ref_inv=ref_inv, width=width, check_batch=X_fit[:256])",
         "    clean = _strip_augmentations(mdl, ref_inv=ref_inv, width=width, check_batch=X_fit[:256], half_plane=half_plane)"),
        ("# Train the final width-24 student (seed 0, 100 epochs, debiased EMA weights; no file written).",
         f"# Train the final width-{width} student on rows 1 to 16 of the map (seed 0, 100 epochs, debiased EMA weights; no file written)."),
        ('''    width=24,
    seed=0,
    stop_epoch=100,
    schedule_epochs=100,
)''', f'''    width={width},
    seed=0,
    stop_epoch=100,
    schedule_epochs=100,
    half_plane=True,
)'''),
    ):
        src = edit(src, old, new)
    return src


def cell2_h16(src: str, width: int) -> str:
    src = edit(src, ADD_COORDS_OLD, ADD_COORDS_OLD + H16_CLASS)
    src = edit(src, '''    x = AddCoords2D(name="add_coords")(x)
''', '''    x = AddCoords2D(name="add_coords")(x)
    x = HalfPlaneCrop(name="half_plane")(x)
''')
    src = edit(src, "# Inference-only width-24 CoordConv builder used if cross-version load_model falls back to weights.",
               f"# Inference-only width-{width} CoordConv builder (rows 1 to 16) used if cross-version load_model falls back to weights.")
    return src
def cell2(src: str, width: int) -> str:
    src = edit(src, ADD_COORDS_OLD, ADD_COORDS_NEW)
    src = edit(src, '''    x = SpectralInverse2D(exp_k=6.0, name="inv_spec")(inp)
''', '''    x = SpectralInverse2D(exp_k=6.0, name="inv_spec")(inp)
    x = HalfPlaneCrop(name="half_plane")(x)
''')
    src = edit(src, "# Inference-only width-24 CoordConv builder used if cross-version load_model falls back to weights.",
               f"# Inference-only width-{width} half-plane CoordConv builder used if cross-version load_model falls back to weights.")
    if width != 24:
        src = edit(src, "    for stage, (n_conv, channels) in enumerate([(2, 24), (2, 48), (1, 96)], 1):",
                   f"    for stage, (n_conv, channels) in enumerate([(2, {width}), (2, {2 * width}), (1, {4 * width})], 1):")
        src = edit(src, '        name="coordconv_w24",', f'        name="coordconv_w{width}",')
    return src


def main(name: str, width: int, rows: int = 17) -> None:
    global ADD_COORDS_NEW
    if rows != 17:
        # Same edits with a taller crop: rows 0 to rows-1 (rows 0 to 16 hold every lag; the rest repeat mirrored rows).
        ADD_COORDS_NEW = ADD_COORDS_NEW.replace(
            '    """Keep rows 0 to 16 of the point-symmetric autocorrelation map, which hold every lag (no weights)."""',
            f'    """Keep rows 0 to {rows - 1} of the point-symmetric autocorrelation map; rows 0 to 16 hold every lag (no weights)."""',
        ).replace("        return inputs[:, :17, :, :]", f"        return inputs[:, :{rows}, :, :]")
    nb = json.loads(subprocess.run(["git", "show", f"HEAD:{SUBMITTED}"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    codes = [i for i, c in enumerate(nb["cells"]) if c["cell_type"] == "code"]
    assert len(codes) == 3
    out = json.loads(json.dumps(nb))
    for k, fn in ((0, cell1), (1, cell2)):
        old = "".join(nb["cells"][codes[k]]["source"])
        new = fn(old, width)
        if rows != 17 and k == 0:
            new = edit(new, "    # Student only: keep rows 0 to 16 of the map and adapt the Normalization on the same rows.",
                       f"    # Student only: keep rows 0 to {rows - 1} of the map and adapt the Normalization on the same rows.")
            new = edit(new, "        ref_inv = ref_inv[:, :17]", f"        ref_inv = ref_inv[:, :{rows}]")
        out["cells"][codes[k]]["source"] = new.splitlines(keepends=True)
        diff = list(difflib.unified_diff(old.splitlines(), new.splitlines(), lineterm="", n=0))
        added = sum(1 for l in diff if l.startswith("+") and not l.startswith("+++"))
        removed = sum(1 for l in diff if l.startswith("-") and not l.startswith("---"))
        print(f"Cell {k + 1}: {added} lines added, {removed} removed (a changed line counts once in each)")
        print("\n".join(diff))
    assert out["cells"][codes[2]] == nb["cells"][codes[2]]
    for i, c in enumerate(nb["cells"]):
        if c["cell_type"] == "markdown":
            assert out["cells"][i] == c
    path = ROOT / "artifacts" / "headroom" / "candidate" / name / SUBMITTED
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print("written", path.relative_to(ROOT))


if __name__ == "__main__":
    if len(sys.argv) > 3 and sys.argv[3] == "rows1to16":
        cell1, cell2 = cell1_h16, cell2_h16
        main(sys.argv[1], int(sys.argv[2]))
    else:
        main(sys.argv[1], int(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 17)
