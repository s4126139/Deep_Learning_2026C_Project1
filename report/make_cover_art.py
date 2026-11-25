"""Generate the cover art in report/overleaf/cover/.

- class-<label>.png: one typical image per class (the one most correlated with the class mean),
  upscaled with nearest-neighbour so pixels stay crisp.
- wallpaper.png: a grid of typical spectra on black, fading out from the top-right corner;
  the cover lays it over the background with a "screen" blend, so black leaves the colour
  unchanged and bright pixels lighten it.
- rmit-logo-reversed.png: the RMIT logo with the black wordmark turned white (red pixel kept),
  for the dark cover background.

Run from the repository root:  uv run python report/make_cover_art.py
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

REPORT = Path(__file__).resolve().parent
sys.path.insert(0, str(REPORT.parent / "notebooks"))
from project1_utils import CLASS_NAMES, load_dataset  # noqa: E402

OUT = REPORT / "overleaf" / "cover"
SEED = 3007
TILE_SCALE = 8          # 32 px -> 256 px for the class tiles
WALL_COLS, WALL_ROWS = 11, 13
WALL_SCALE, WALL_GAP = 3, 6


def typical_order(images: np.ndarray, labels: np.ndarray) -> dict[str, np.ndarray]:
    """Indices of each class, most typical first (correlation with the class mean)."""
    flat = images.reshape(len(images), -1).astype(np.float64)
    flat -= flat.mean(1, keepdims=True)
    flat /= np.linalg.norm(flat, axis=1, keepdims=True)
    order = {}
    for name in CLASS_NAMES:
        idx = np.flatnonzero(labels == name)
        order[name] = idx[np.argsort(-(flat[idx] @ flat[idx].mean(0)))]
    return order


def to_image(array: np.ndarray, scale: int) -> Image.Image:
    tile = Image.fromarray(np.round(array * 255).astype(np.uint8), mode="L")
    return tile.resize((32 * scale, 32 * scale), Image.NEAREST)


def wallpaper(images: np.ndarray, order: dict[str, np.ndarray]) -> Image.Image:
    rng = np.random.default_rng(SEED)
    pool = np.concatenate([order[name][:20] for name in CLASS_NAMES])
    picks = rng.permutation(pool)[: WALL_COLS * WALL_ROWS]
    step = 32 * WALL_SCALE + WALL_GAP
    canvas = np.zeros((WALL_ROWS * step, WALL_COLS * step))
    for k, i in enumerate(picks):
        r, c = divmod(k, WALL_COLS)
        tile = np.asarray(to_image(images[i], WALL_SCALE), dtype=np.float64) / 255
        canvas[r * step:r * step + tile.shape[0], c * step:c * step + tile.shape[1]] = tile
    h, w = canvas.shape
    yy, xx = np.mgrid[0:h, 0:w]
    distance = np.hypot((w - xx) / w, yy / h) / np.sqrt(2)      # 0 at the top-right corner
    fade = np.clip(1 - distance / 0.85, 0, 1) ** 1.6
    return Image.fromarray(np.round(canvas * fade * 255).astype(np.uint8), mode="L")


def reversed_logo() -> Image.Image:
    logo = np.array(Image.open(REPORT / "overleaf" / "rmit-logo.png").convert("RGBA"))
    rgb = logo[..., :3].astype(int)
    dark = (rgb.max(axis=2) < 96) & (logo[..., 3] > 0)          # the black wordmark
    logo[dark, :3] = 255
    return Image.fromarray(logo, mode="RGBA")


def main() -> None:
    images, labels = load_dataset()
    order = typical_order(images, labels)
    OUT.mkdir(parents=True, exist_ok=True)
    for name in CLASS_NAMES:
        to_image(images[order[name][0]], TILE_SCALE).save(OUT / f"class-{name}.png", optimize=True)
    wallpaper(images, order).save(OUT / "wallpaper.png", optimize=True)
    reversed_logo().save(OUT / "rmit-logo-reversed.png", optimize=True)
    for path in sorted(OUT.iterdir()):
        print(f"{path.relative_to(REPORT.parent)}  {path.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
