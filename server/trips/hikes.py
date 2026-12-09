"""Hikes: picking today's hike on a trip or sit, and hike totals.

Today's hike comes from the plan's own Hike ideas that aren't done yet:
one put on today wins, then dog-friendly ones when the sit has a dog,
then ones that fit before the rain, then the closest and most loved.
"""

from datetime import date, timedelta
from decimal import Decimal
from urllib.parse import urlparse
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


def planned_today(trip, today):
    """Every hike put on today, in time order, done or not."""
    hikes = trip.ideas.filter(category='hike', scheduled_date=today)
    hikes = sorted(hikes, key=lambda i: (i.scheduled_time is None, i.scheduled_time or 0, i.id))
    return [
        {**_hike(i, trip), 'time': i.scheduled_time.strftime('%H:%M') if i.scheduled_time else None,
         'done': i.done_at is not None}
        for i in hikes
    ]


def pick_hike(trip, today=None, skip=(), rain_from='unknown'):
    """Today's hike, plus the day plan when two or more are put on today:
    then the hike is the next one not done yet."""
    today = today or date.today()
    planned = planned_today(trip, today)
    result = _pick_hike(trip, today, skip, rain_from)
    result['planned'] = planned if len(planned) > 1 else []
    if result['planned']:
        upcoming = next((p for p in planned if not p['done']), None)
        result['hike'] = upcoming
        if upcoming is None:
            result['reasons'] = ['all done for today']
    return result


def _pick_hike(trip, today, skip, rain_from):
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


def _hike_day(idea):
    return idea.scheduled_date or idea.done_at.date()


def best_streak(days):
    """Most days in a row with a hike."""
    best = run = 0
    prev = None
    for d in sorted(set(days)):
        run = run + 1 if prev and d - prev == timedelta(days=1) else 1
        best = max(best, run)
        prev = d
    return best


def hike_stats(ideas, start=None, end=None):
    """Totals for done hikes (the Trail log): count, distance, climb, time,
    longest, biggest climb, best streak, by month, pets, and the hikes."""
    done = list(
        ideas.filter(category='hike').exclude(done_at=None)
        .select_related('trip').prefetch_related('pets_along')
    )
    pets = {}
    months = [{'hikes': 0, 'distance_km': 0.0} for _ in range(12)]
    for idea in done:
        km = float(idea.distance_km or 0)
        m = months[_hike_day(idea).month - 1]
        m['hikes'] += 1
        m['distance_km'] = round(m['distance_km'] + km, 2)
        for pet in idea.pets_along.all():
            pets.setdefault(pet.name, {'name': pet.name, 'species': pet.species, 'hikes': 0, 'distance_km': 0.0})
            pets[pet.name]['hikes'] += 1
            pets[pet.name]['distance_km'] = round(pets[pet.name]['distance_km'] + km, 2)
    # A sit can run a week or two months: count hikes by week from its start.
    weeks = []
    if start is not None:
        # Every week of the sit shows, even the quiet ones.
        weeks = [{'hikes': 0, 'distance_km': 0.0} for _ in range(((end or start) - start).days // 7 + 1)]
        for idea in done:
            w = max(0, (_hike_day(idea) - start).days // 7)
            while len(weeks) <= w:
                weeks.append({'hikes': 0, 'distance_km': 0.0})
            weeks[w]['hikes'] += 1
            weeks[w]['distance_km'] = round(weeks[w]['distance_km'] + float(idea.distance_km or 0), 2)
    climbs = [i for i in done if i.elevation_m]
    biggest = max(climbs, key=lambda i: i.elevation_m) if climbs else None
    with_km = [i for i in done if i.distance_km is not None]
    longest = max(with_km, key=lambda i: i.distance_km) if with_km else None
    return {
        'hikes': len(done),
        'distance_km': float(sum((i.distance_km for i in with_km), Decimal(0))),
        'elevation_m': sum(i.elevation_m or 0 for i in done),
        'longest': {'id': longest.id, 'title': longest.title, 'distance_km': float(longest.distance_km)} if longest else None,
        'pets': sorted(pets.values(), key=lambda p: -p['hikes']),
        'duration_min': sum(i.duration_min or 0 for i in done),
        'biggest_climb': {'id': biggest.id, 'title': biggest.title, 'elevation_m': biggest.elevation_m} if biggest else None,
        'best_streak': best_streak(_hike_day(i) for i in done),
        'by_month': months,
        'by_week': weeks,
        'list': [
            {
                'id': i.id, 'trip': i.trip_id, 'circle': i.trip.circle_id, 'title': i.title,
                'date': _hike_day(i).isoformat(),
                'distance_km': float(i.distance_km) if i.distance_km is not None else None,
                'elevation_m': i.elevation_m, 'memory': i.memory_id,
                'pets': [p.name for p in i.pets_along.all()],
            }
            for i in sorted(done, key=_hike_day, reverse=True)
        ],
    }


def same_home(trip, trips):
    """Repeat sits: other sits in the circle at the same home (same listing
    link, or same pet parent in the same place), oldest first."""
    if trip.kind != 'housesit':
        return [trip]
    q = trips.filter(circle=trip.circle, kind='housesit').exclude(sit_status='declined')
    # Only a real listing link counts (not just the site's home page).
    listing = trip.sit_link and len([p for p in urlparse(trip.sit_link).path.split('/') if p]) >= 2
    if listing:
        q = q.filter(sit_link=trip.sit_link)
    elif trip.pet_parent_name:
        q = q.filter(pet_parent_name__iexact=trip.pet_parent_name, destination_name=trip.destination_name)
    else:
        return [trip]
    found = list(q.order_by('start_date'))
    return found if trip in found else [trip]
