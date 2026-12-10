"""Which country is a point in? Offline, from Natural Earth (public domain)
1:50m country outlines, so it costs nothing and needs no API."""

import json
from functools import lru_cache
from pathlib import Path


@lru_cache(maxsize=1)
def _shapes():
    data = json.loads((Path(__file__).parent / 'data' / 'countries.json').read_text())
    shapes = []
    for code, rings in data.items():
        for ring in rings:
            xs = [p[0] for p in ring]
            ys = [p[1] for p in ring]
            box = (min(xs), min(ys), max(xs), max(ys))
            area = (box[2] - box[0]) * (box[3] - box[1])
            shapes.append((area, code, box, ring))
    # Smallest first, so the Vatican wins over Italy.
    shapes.sort(key=lambda s: s[0])
    return shapes


def _inside(x, y, ring):
    hit = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            hit = not hit
        j = i
    return hit


def country_at(lat, lng, slack=0.25):
    """ISO code for a point, or None. Coastal points just outside an
    outline (a pier, a beach) go to the nearest country within `slack`
    degrees (roughly 25 km)."""
    if lat is None or lng is None:
        return None
    x, y = float(lng), float(lat)
    for _, code, (x0, y0, x1, y1), ring in _shapes():
        if x0 <= x <= x1 and y0 <= y <= y1 and _inside(x, y, ring):
            return code
    best, dist = None, slack * slack
    for _, code, (x0, y0, x1, y1), ring in _shapes():
        if x0 - slack <= x <= x1 + slack and y0 - slack <= y <= y1 + slack:
            for px, py in ring:
                d = (px - x) ** 2 + (py - y) ** 2
                if d < dist:
                    best, dist = code, d
    return best
