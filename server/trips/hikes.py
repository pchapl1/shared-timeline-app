"""Hikes: picking today's hike on a trip or sit, and hike totals.

Today's hike comes from the plan's own Hike ideas that aren't done yet:
one put on today wins, then dog-friendly ones when the sit has a dog,
then ones that fit before the rain, then the closest and most loved.
"""

from datetime import date
from decimal import Decimal
from math import asin, cos, radians, sin, sqrt

KM_PER_MILE = Decimal('1.609344')


def km_between(a_lat, a_lng, b_lat, b_lng):
    a_lat, a_lng, b_lat, b_lng = map(float, (a_lat, a_lng, b_lat, b_lng))
    d_lat, d_lng = radians(b_lat - a_lat), radians(b_lng - a_lng)
    h = sin(d_lat / 2) ** 2 + cos(radians(a_lat)) * cos(radians(b_lat)) * sin(d_lng / 2) ** 2
    return 2 * 6371 * asin(sqrt(h))


def _hike(idea, trip):
    away = None
    if None not in (idea.latitude, idea.longitude, trip.latitude, trip.longitude):
        away = round(km_between(trip.latitude, trip.longitude, idea.latitude, idea.longitude), 1)
    return {
        'id': idea.id,
        'title': idea.title,
        'place_name': idea.place_name,
        'distance_km': float(idea.distance_km) if idea.distance_km is not None else None,
        'elevation_m': idea.elevation_m,
        'duration_min': idea.duration_min,
        'difficulty': idea.difficulty,
        'dogs_ok': idea.dogs_ok,
        'link': idea.link,
        'latitude': idea.latitude,
        'longitude': idea.longitude,
        'km_away': away,
    }


def dry_until(trip, today):
    """The hour rain starts today at the plan, or None (dry, or no forecast)."""
    try:
        from weather import service
        w = service.plan_weather(trip)
    except Exception:  # weather is a nice-to-have here
        return None
    day = next((d for d in w.get('days') or [] if d['date'] == today.isoformat()), None)
    return day.get('rain_from') if day else None


def pick_hike(trip, today=None, skip=(), rain_from='unknown'):
    today = today or date.today()
    ideas = list(
        trip.ideas.filter(category='hike', done_at=None).exclude(id__in=skip).prefetch_related('hearts')
    )
    if not ideas:
        return {'hike': None, 'reasons': [], 'left': 0}
    if rain_from == 'unknown':
        rain_from = dry_until(trip, today)
    has_dog = trip.kind == 'housesit' and trip.pets.filter(species='dog').exists()

    def score(idea):
        s = 0.0
        if idea.scheduled_date == today:
            s += 100
        if has_dog:
            s += 20 if idea.dogs_ok else (-30 if idea.dogs_ok is False else 0)
        if rain_from is not None and idea.duration_min:
            # Fits between a 9am start and the rain?
            s += 10 if 9 * 60 + idea.duration_min <= rain_from * 60 else -10
        if None not in (idea.latitude, idea.longitude, trip.latitude, trip.longitude):
            s -= min(km_between(trip.latitude, trip.longitude, idea.latitude, idea.longitude), 60) / 6
        s += 2 * idea.hearts.count()
        return s

    best = max(ideas, key=score)
    reasons = []
    if best.scheduled_date == today:
        reasons.append('on today’s plan')
    if has_dog and best.dogs_ok:
        reasons.append('dogs OK')
    if rain_from is not None:
        from weather.service import hour_label
        reasons.append(f'dry until {hour_label(rain_from)}' if rain_from >= 10 else 'rain most of the day')
    return {'hike': _hike(best, trip), 'reasons': reasons, 'left': len(ideas) - 1}


def hike_line(trip, today=None, rain_from='unknown'):
    """One line for the morning push, e.g. "Today's hike: Discovery Park Loop
    (2.8 mi, dogs OK). Go before 2pm." None when there's no hike to suggest."""
    pick = pick_hike(trip, today=today, rain_from=rain_from)
    hike = pick['hike']
    if not hike:
        return None
    bits = []
    if hike['distance_km']:
        bits.append(f"{Decimal(str(hike['distance_km'])) / KM_PER_MILE:.1f} mi")
    if 'dogs OK' in pick['reasons']:
        bits.append('dogs OK')
    line = f"Today’s hike: {hike['title']}" + (f" ({', '.join(bits)})" if bits else '') + '.'
    rain = next((r for r in pick['reasons'] if r.startswith('dry until')), None)
    if rain:
        line += f" Go before {rain.removeprefix('dry until ')}."
    return line


def hike_stats(ideas):
    """Totals for done hikes: count, distance, climb, longest, and pets."""
    done = list(ideas.filter(category='hike').exclude(done_at=None).prefetch_related('pets_along'))
    pets = {}
    for idea in done:
        for pet in idea.pets_along.all():
            pets.setdefault(pet.name, {'name': pet.name, 'species': pet.species, 'hikes': 0})
            pets[pet.name]['hikes'] += 1
    with_km = [i for i in done if i.distance_km is not None]
    longest = max(with_km, key=lambda i: i.distance_km) if with_km else None
    return {
        'hikes': len(done),
        'distance_km': float(sum((i.distance_km for i in with_km), Decimal(0))),
        'elevation_m': sum(i.elevation_m or 0 for i in done),
        'longest': {'id': longest.id, 'title': longest.title, 'distance_km': float(longest.distance_km)} if longest else None,
        'pets': sorted(pets.values(), key=lambda p: -p['hikes']),
    }
