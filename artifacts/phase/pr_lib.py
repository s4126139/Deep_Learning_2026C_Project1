"""Source recovery for Project 1 spectra (post-submission exploration, 14 December 2026).

Hypothesis (from a classmate's public Project 1 repository, TrnLin/Deep_Learning_2026C_Project1, read for
the idea only; this code is written from the method's primary source): every stored image is

    x = minmax(fftshift(log1p(|fft2(s)|)))

of a small non-negative 32 x 32 source image s. The phase is lost, but a non-negative source inside a known
box can be recovered from the magnitudes by Fienup's hybrid input-output algorithm (HIO; Fienup, 1982,
Applied Optics 21(15), 2758-2769), up to a circular shift and a 180-degree turn, which leave |fft2(s)|
unchanged.

The min-max step removes the log range M = log1p(sum(s)); assuming the smallest log-magnitude is close
to 0, |fft2(s)| = expm1(M * x) in unshifted order. M is searched per image: the value whose recovered
source reproduces x best (smallest round-trip RMS error) is kept.

Nothing here uses labels. Training-time use only, unless a model explicitly consumes recovered sources.
"""

from __future__ import annotations

import numpy as np
import tensorflow as tf

SIZE = 32
CENTRE = 16


def spectrum(sources: tf.Tensor) -> tf.Tensor:
    """Forward model: (B, 32, 32) non-negative sources -> spectra stored as in the dataset."""
    mag = tf.abs(tf.signal.fft2d(tf.cast(sources, tf.complex64)))
    level = tf.signal.fftshift(tf.math.log1p(mag), axes=(1, 2))
    lo = tf.reduce_min(level, axis=(1, 2), keepdims=True)
    hi = tf.reduce_max(level, axis=(1, 2), keepdims=True)
    return (level - lo) / tf.maximum(hi - lo, 1e-12)


def round_trip_rms(sources: tf.Tensor, x: tf.Tensor) -> tf.Tensor:
    """Per-image RMS difference between spectrum(sources) and the stored spectra x."""
    return tf.sqrt(tf.reduce_mean(tf.square(spectrum(sources) - x), axis=(1, 2)))


def box_support(box: int) -> np.ndarray:
    """Boolean (32, 32) mask of a centred box of side `box` pixels."""
    lo = (SIZE - box) // 2
    mask = np.zeros((SIZE, SIZE), dtype=bool)
    mask[lo:lo + box, lo:lo + box] = True
    return mask


@tf.function(jit_compile=True)
def _hio_er(g, magnitude, support, n_hio, n_er, beta):
    """n_hio HIO steps then n_er error-reduction steps on a batch of estimates g (N, 32, 32)."""
    for i in tf.range(n_hio + n_er):
        spec = tf.signal.fft2d(tf.cast(g, tf.complex64))
        # Keep the current phase, impose the measured magnitude.
        ratio = tf.cast(magnitude / tf.maximum(tf.abs(spec), 1e-9), tf.complex64)
        g_proj = tf.math.real(tf.signal.ifft2d(ratio * spec))
        ok = tf.logical_and(support, g_proj >= 0.0)
        # HIO feeds back violated pixels; the final error-reduction steps set them to zero.
        g_bad = tf.where(i < n_hio, g - beta * g_proj, tf.zeros_like(g_proj))
        g = tf.where(ok, g_proj, g_bad)
    return g


def retrieve_at(x: np.ndarray, log_range: np.ndarray, box: int, starts: np.ndarray,
                n_hio: int, n_er: int, beta: float = 0.9) -> tuple[np.ndarray, np.ndarray]:
    """Recover sources of x (B, 32, 32) for one log range per image (B,).

    `starts` (R, 32, 32) are the shared random initial estimates (the same for every image, so the result
    for an image does not depend on the batch). The start with the smallest Fourier misfit is kept.
    Returns (sources (B, 32, 32), round-trip RMS (B,)).
    """
    b = x.shape[0]
    r = starts.shape[0]
    xt = tf.constant(x, tf.float32)
    mag = tf.signal.ifftshift(tf.math.expm1(tf.constant(log_range, tf.float32)[:, None, None] * xt), axes=(1, 2))
    mag_rep = tf.repeat(mag, r, axis=0)
    support = tf.constant(box_support(box))
    g0 = tf.tile(tf.constant(starts, tf.float32), [b, 1, 1]) * tf.cast(support, tf.float32)
    g = _hio_er(g0, mag_rep, support, tf.constant(n_hio), tf.constant(n_er), tf.constant(beta, tf.float32))
    misfit = tf.reduce_sum(tf.square(tf.abs(tf.signal.fft2d(tf.cast(g, tf.complex64))) - mag_rep), axis=(1, 2))
    best = tf.argmin(tf.reshape(misfit, [b, r]), axis=1)
    g_best = tf.gather(tf.reshape(g, [b, r, SIZE, SIZE]), best, batch_dims=1)
    g_best = tf.maximum(g_best, 0.0)
    return g_best.numpy(), round_trip_rms(g_best, xt).numpy()


def shared_starts(n: int, seed: int = 20261214) -> np.ndarray:
    """n fixed uniform random initial estimates (n, 32, 32)."""
    return np.random.default_rng(seed).uniform(0.0, 1.0, size=(n, SIZE, SIZE)).astype(np.float32)


def retrieve(x: np.ndarray, box: int, grid: np.ndarray, refine: tuple[float, ...], starts: np.ndarray,
             n_hio: int, n_er: int, chunk: int = 2048, verbose: bool = False) -> dict[str, np.ndarray]:
    """Search the log range per image (coarse grid, then +-step refinements) and keep the best fit."""
    n = len(x)
    out_src = np.zeros((n, SIZE, SIZE), np.float32)
    out_err = np.full(n, np.inf, np.float64)
    out_m = np.zeros(n, np.float64)
    for c0 in range(0, n, chunk):
        sl = slice(c0, min(n, c0 + chunk))
        xc = x[sl]
        best_err = np.full(len(xc), np.inf)
        best_m = np.zeros(len(xc))
        best_src = np.zeros((len(xc), SIZE, SIZE), np.float32)

        def attempt(m_vals: np.ndarray) -> None:
            src, err = retrieve_at(xc, m_vals.astype(np.float32), box, starts, n_hio, n_er)
            better = err < best_err
            best_err[better] = err[better]
            best_m[better] = m_vals[better]
            best_src[better] = src[better]

        for m in grid:
            attempt(np.full(len(xc), m))
        for step in refine:
            centre = best_m.copy()
            attempt(centre - step)
            attempt(centre + step)
        out_src[sl], out_err[sl], out_m[sl] = best_src, best_err, best_m
        if verbose:
            print(f"  retrieved {sl.stop}/{n}: median round-trip RMS {np.median(out_err[:sl.stop]):.4f}", flush=True)
    return {"sources": out_src, "rms": out_err, "log_range": out_m}


def centre_of_mass_roll(sources: np.ndarray) -> np.ndarray:
    """Roll each source circularly (whole pixels) so its circular centre of mass sits at (16, 16)."""
    ang = 2.0 * np.pi * np.arange(SIZE) / SIZE
    out = np.empty_like(sources)
    for i, s in enumerate(np.maximum(sources, 0.0)):
        rows = s.sum(axis=1)
        cols = s.sum(axis=0)
        r = (np.angle(np.sum(rows * np.exp(1j * ang))) % (2 * np.pi)) * SIZE / (2 * np.pi)
        c = (np.angle(np.sum(cols * np.exp(1j * ang))) % (2 * np.pi)) * SIZE / (2 * np.pi)
        out[i] = np.roll(sources[i], (CENTRE - int(round(r)), CENTRE - int(round(c))), axis=(0, 1))
    return out
