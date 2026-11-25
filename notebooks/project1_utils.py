"""Shared helpers for the COSC3007 Project 1 notebooks.

Only data loading and bookkeeping live here; model and training code stay in
the notebooks so that the report (a PDF of a notebook) shows it.
"""

import hashlib
import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
DATASET_PATH = ROOT / "student_dataset.npz"
ARTIFACTS = ROOT / "artifacts"
FIGURES = ARTIFACTS / "figures"

# Fixed class order: model outputs map to these labels by index, in every notebook.
CLASS_NAMES = np.array(list("abcdefghk"))


def load_dataset(path: Path = DATASET_PATH) -> tuple[np.ndarray, np.ndarray]:
    """Return (images, labels): float32 (N, 32, 32) in [0, 1] and string labels (N,)."""
    with np.load(path) as data:
        images, labels = data["images"], data["labels"]
    unknown = set(np.unique(labels)) - set(CLASS_NAMES)
    if unknown:
        raise ValueError(f"unexpected labels: {sorted(unknown)}")
    return images, labels


def label_indices(labels: np.ndarray) -> np.ndarray:
    """Map string labels to integer class indices in CLASS_NAMES order."""
    return np.searchsorted(CLASS_NAMES, labels)


def dataset_sha256(path: Path = DATASET_PATH) -> str:
    """SHA-256 of the dataset file, recorded so results can be tied to the exact data."""
    digest = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def save_figure(fig, name: str) -> Path:
    """Save a Matplotlib figure as artifacts/figures/<name>.png (used by report and explainer)."""
    FIGURES.mkdir(parents=True, exist_ok=True)
    path = FIGURES / f"{name}.png"
    fig.savefig(path, dpi=150, bbox_inches="tight")
    return path


def load_split(
    path: Path = ARTIFACTS / "split.json",
) -> tuple[np.ndarray, np.ndarray, np.ndarray, dict]:
    """Load (train_idx, val_idx, test_idx, thresholds) and verify split SHA-256 hashes."""
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)
    arrays = {}
    for name in ("train", "val", "test"):
        arr = np.asarray(data[name], dtype=np.int64)
        if not np.all(arr[:-1] < arr[1:]):
            raise ValueError(f"{name} indices in {path} are not strictly ascending")
        got = hashlib.sha256(arr.astype("<i8").tobytes()).hexdigest()
        expected = data["sha256"][name]
        if got != expected:
            raise ValueError(f"{name} SHA-256 mismatch: {got} != {expected}")
        arrays[name] = arr
    return arrays["train"], arrays["val"], arrays["test"], data["thresholds"]
