"""Source normalisation shared by training (srccnn.py) and the test evaluation, without the training harness."""

import numpy as np


def normalise(sources: np.ndarray) -> np.ndarray:
    """Scale each source to a maximum of 1 and add the channel axis."""
    peak = sources.reshape(len(sources), -1).max(axis=1)
    return (sources / np.maximum(peak, 1e-8)[:, None, None])[..., None].astype(np.float32)
