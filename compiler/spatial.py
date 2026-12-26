"""Fixed CH48 voxel ABI, footprint dilation and directed pad interference."""

import numpy as np
from numba import njit


def enc(x, y, z):
    return (int(x) * 224 + int(y)) * 1024 + int(z)


def pressure(t):
    return (
        t[1] / 14000
        + t[2] / 21400
        + 0.15 * t[3] / 35700
        + 0.15 * t[4] / 64600
        + 0.2 * t[5] / 142800
    ) / 0.9936185629687193


@njit(cache=True)
def spread(a, w):
    nx, nz = a.shape
    buf = np.zeros(nz, np.uint64)
    for i in range(nx):
        s = np.uint64(0)
        for j in range(nz - 1, -1, -1):
            if j % w == w - 1:
                s = np.uint64(0)
            s |= a[i, j]
            buf[j] = s
        s = np.uint64(0)
        for j in range(nz):
            if j % w == 0:
                s = np.uint64(0)
            s |= a[i, j]
            if j >= w:
                a[i, j] = s | buf[j - w + 1]
            else:
                a[i, j] = s


@njit(cache=True)
def measures(points):
    nx = points[:, 0].max() + 1
    nz = points[:, 2].max() + 1
    out = np.zeros(6, np.int64)
    for k in range(3):
        w = (8, 12, 24)[k]
        h = (6, 8, 16)[k]
        g = np.zeros((nx + w - 1, nz + w - 1), np.uint64)
        for i in range(len(points)):
            x, y, z = points[i]
            start = max(31, y - h + 1)
            end = min(64, y)
            if end >= start:
                mask = (
                    (np.uint64(1) << np.uint64(end - start + 1)) - np.uint64(1)
                ) << np.uint64(start - 31)
                g[x, z] |= mask
        spread(g, w)
        spread(g.T, w)
        for i in range(g.shape[0]):
            for j in range(g.shape[1]):
                v = g[i, j]
                if v != 0:
                    out[k] += 1
                    while v:
                        out[k + 3] += 1
                        v &= v - np.uint64(1)
    return out


def calc(x):
    q = x.copy()
    q[:, 0] -= x[:, 0].min()
    q[:, 2] -= x[:, 2].min()
    return measures(q)


@njit(cache=True)
def trace(padmap, rows):
    # rows are origin xyz, origin y extension, target xyz and target radius in blocks.
    out = np.zeros((len(rows), 64), np.int32)
    for i in range(len(rows)):
        v = rows[i]
        a = v[:3]
        u = v[4:7] - v[7]
        b = a.copy()
        b[1] += v[3]
        d = v[4:7] + v[7]
        lo = np.floor(np.minimum(a, u) - 1e-8).astype(np.int64)
        hi = np.floor(np.maximum(b, d) + 1e-8).astype(np.int64)
        n = 0
        for x in range(lo[0], hi[0] + 1):
            for y in range(lo[1], hi[1] + 1):
                for z0 in range(lo[2], hi[2] + 1):
                    q = (x, y, z0)
                    if (
                        not (192 <= x < 832 and 192 <= z0 < 832 and 0 <= y < 224)
                        or not padmap[x - 192, y, z0 - 192]
                    ):
                        continue
                    left = 0.0
                    right = 1.0
                    for j in range(3):
                        for h, k in (
                            (u[j] - a[j], q[j] + 1 - a[j]),
                            (b[j] - d[j], b[j] - q[j]),
                        ):
                            if h > 0:
                                right = min(right, k / h)
                            elif h < 0:
                                left = max(left, k / h)
                            elif k < -1e-9:
                                left = 10.0
                    if left <= right + 1e-8 and (v[7] > 0 or left < 1 - 1e-8):
                        assert n < 64
                        out[i, n] = (x * 224 + y) * 1024 + z0
                        n += 1
    return out


def protections(pads, aims, padmap, geo):
    paths = []
    labels = []

    def warp(i, p, n):
        x, y, z = p
        paths.append(
            [
                x + 0.5,
                y + geo["eye"],
                z + 0.5,
                geo["extension"],
                n[0] + 0.5,
                n[1] + 0.5,
                n[2] + 0.5,
                geo["warp_tolerance"],
            ]
        )
        labels.append(i)

    out = {}
    for i, p in enumerate(pads):
        x, y, z = p
        warp(i, p, pads[(i + 1) % len(pads)])
        for h in (0, 1, 2):
            out[enc(x, y + h, z)] = i
        for v in aims[i]:
            paths.append([x + 0.5, y + geo["eye"], z + 0.5, 0, *v, 0.0])
            labels.append(i)
    hits = trace(padmap, np.array(paths, dtype=np.float64))
    a, b = np.nonzero(hits)
    for j, k in zip(a, b):
        out[int(hits[j, k])] = labels[j]
    return out
