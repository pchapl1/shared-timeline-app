"""Which time zone is a point in? Offline: the nearest main city of the
point's country in the tz database (zone1970.tab), so it costs nothing.
Close enough for weather days and morning pushes."""

import json
from functools import lru_cache
from pathlib import Path

from travel.geo import country_at


@lru_cache(maxsize=1)
def _zones():
    return json.loads((Path(__file__).parent / 'data' / 'zones.json').read_text())


@lru_cache(maxsize=2048)
def _tz_for(lat, lng):
    country = country_at(lat, lng)
    zones = [z for z in _zones() if country and country in z[3]] or _zones()

    def dist(z):
        dx = (z[2] - lng) * 0.7  # longitude degrees are shorter away from the equator
        return (z[1] - lat) ** 2 + dx * dx

    best = min(zones, key=dist)
    # Open sea far from anything: fall back to UTC.
    if not country and dist(best) > 400:
        return 'UTC'
    return best[0]


def tz_for(lat, lng):
    if lat is None or lng is None:
        return 'UTC'
    return _tz_for(round(float(lat), 2), round(float(lng), 2))
