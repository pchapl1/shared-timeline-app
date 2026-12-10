"""Weather for plans, itinerary stops, gatherings, memories and Your year.

Everything is in °C and km; the app converts to °F when the person wants.
Each WeatherKit answer is cached (WeatherCache), so asking again is free.
"""

from collections import Counter
from datetime import date, datetime, time, timedelta, timezone as dt_tz
from zoneinfo import ZoneInfo

from django.db.models import Count
from django.utils import timezone

from . import kit
from .models import MemoryWeather, PlanWeather, WeatherCache
from .tz import tz_for

FORECAST_TTL = timedelta(hours=1)
FORECAST_DAYS = 10          # today + 9
RAINY = 0.5                 # chance of rain that counts as "rain is likely"
GATHERING_RAINY = 0.4
TYPICAL_YEARS = 3

# ----- Conditions -------------------------------------------------------

KINDS = {
    'sun': ('Clear', 'MostlyClear', 'Hot', 'Sunny'),
    'part': ('PartlyCloudy',),
    'cloud': ('MostlyCloudy', 'Cloudy'),
    'fog': ('Foggy', 'Haze', 'Smoky', 'BlowingDust'),
    'wind': ('Windy', 'Breezy'),
    'storm': ('Thunderstorms', 'IsolatedThunderstorms', 'ScatteredThunderstorms', 'StrongStorms',
              'TropicalStorm', 'Hurricane'),
    'snow': ('Snow', 'HeavySnow', 'Flurries', 'BlowingSnow', 'Blizzard', 'SunFlurries', 'Sleet',
             'FreezingRain', 'FreezingDrizzle', 'WintryMix', 'Hail', 'MixedRainAndSnow',
             'MixedRainAndSleet', 'MixedSnowAndSleet'),
    'rain': ('Rain', 'HeavyRain', 'Drizzle', 'SunShowers', 'Showers', 'ScatteredShowers'),
}
KIND_OF = {code: kind for kind, codes in KINDS.items() for code in codes}
LABELS = {'sun': 'clear', 'part': 'partly cloudy', 'cloud': 'cloudy', 'fog': 'hazy', 'wind': 'windy',
          'storm': 'storms', 'snow': 'snow', 'rain': 'rain'}
WET = {'rain', 'storm', 'snow'}


def kind_of(code):
    return KIND_OF.get(code or '', 'cloud')


# ----- Fetching with the cache ------------------------------------------

def _place_key(lat, lng):
    return f'{float(lat):.2f},{float(lng):.2f}'


def _cached(key, ttl, fn):
    row = WeatherCache.objects.filter(key=key).first()
    now = timezone.now()
    if row and (ttl is None or now - row.fetched_at < ttl):
        return row.data
    data = fn()
    if data is None:
        return row.data if row else None   # keep stale data over nothing
    WeatherCache.objects.update_or_create(key=key, defaults={'data': data, 'fetched_at': now})
    return data


def _day(raw):
    k = kind_of(raw.get('conditionCode'))
    rain = raw.get('precipitationChance')
    precip = raw.get('precipitationAmount') or 0
    if rain is None:   # observed days have amounts, not chances
        rain = 1.0 if precip >= 1 else 0.0
    return {
        'code': k, 'label': LABELS[k],
        'hi': round(raw.get('temperatureMax', 0)), 'lo': round(raw.get('temperatureMin', 0)),
        'rain': round(rain, 2), 'precip_mm': round(precip, 1),
    }


def _local_date(iso, zone):
    return datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(zone)


def today_at(lat, lng):
    return datetime.now(ZoneInfo(tz_for(lat, lng))).date()


def forecast(lat, lng):
    """{'days': {iso date: day}, 'hours': [{date, hour, temp, rain, code}]}
    for the next 10 days at a place, or None."""
    tz = tz_for(lat, lng)
    zone = ZoneInfo(tz)
    now = datetime.now(dt_tz.utc)
    today = now.astimezone(zone).date()

    def get():
        raw = kit.fetch(lat, lng, tz, daily=(today, today + timedelta(days=FORECAST_DAYS)),
                        hourly=(now, now + timedelta(hours=24 * FORECAST_DAYS)))
        if not raw:
            return None
        days = {}
        for d in (raw.get('forecastDaily') or {}).get('days', []):
            days[_local_date(d['forecastStart'], zone).date().isoformat()] = _day(d)
        hours = []
        for h in (raw.get('forecastHourly') or {}).get('hours', []):
            t = _local_date(h['forecastStart'], zone)
            k = kind_of(h.get('conditionCode'))
            hours.append({'date': t.date().isoformat(), 'hour': t.hour, 'temp': round(h.get('temperature', 0)),
                          'rain': round(h.get('precipitationChance') or 0, 2), 'code': k})
        return {'days': days, 'hours': hours}

    return _cached(f'f:{_place_key(lat, lng)}:{today}', FORECAST_TTL, get)


def history(lat, lng, start, end):
    """Observed weather per day (start..end inclusive, all in the past):
    {iso date: day}. Cached for good."""
    start = max(start, kit.HISTORY_FROM)
    if end < start:
        return {}
    tz = tz_for(lat, lng)
    zone = ZoneInfo(tz)

    def get():
        raw = kit.fetch(lat, lng, tz, daily=(start, end + timedelta(days=1)))
        if raw is None:
            return None
        return {_local_date(d['forecastStart'], zone).date().isoformat(): _day(d)
                for d in (raw.get('forecastDaily') or {}).get('days', [])}

    return _cached(f'h:{_place_key(lat, lng)}:{start}:{end}', None, get) or {}


def _shift_year(d, years):
    try:
        return d.replace(year=d.year - years)
    except ValueError:   # 29 Feb
        return d.replace(year=d.year - years, day=28)


def typical(lat, lng, dates):
    """What these dates are usually like, from the last few years."""
    if not dates:
        return None
    start, end = min(dates), max(dates)
    this_year = today_at(lat, lng).year
    by_date = {d: [] for d in dates}
    for back in range(1, TYPICAL_YEARS + 2):
        s, e = _shift_year(start, back), _shift_year(end, back)
        if e.year >= this_year and e >= today_at(lat, lng):
            continue
        past = history(lat, lng, s, e)
        for d in dates:
            got = past.get(_shift_year(d, back).isoformat())
            if got and len(by_date[d]) < TYPICAL_YEARS:
                by_date[d].append(got)
    samples = [x for xs in by_date.values() for x in xs]
    if not samples:
        return None
    years = max(len(xs) for xs in by_date.values())
    per_day = {}
    for d, xs in by_date.items():
        if xs:
            k = Counter(x['code'] for x in xs).most_common(1)[0][0]
            per_day[d.isoformat()] = {
                'code': k, 'label': LABELS[k],
                'hi': round(sum(x['hi'] for x in xs) / len(xs)), 'lo': round(sum(x['lo'] for x in xs) / len(xs)),
                'rain': round(sum(1 for x in xs if x['code'] in WET or x['precip_mm'] >= 1) / len(xs), 2),
                'precip_mm': round(sum(x['precip_mm'] for x in xs) / len(xs), 1),
            }
    wet = sum(1 for x in samples if x['code'] in WET or x['precip_mm'] >= 1)
    dry_kinds = Counter(x['code'] for x in samples if x['code'] not in WET)
    main = dry_kinds.most_common(1)[0][0] if dry_kinds else 'rain'
    return {
        'hi': round(sum(x['hi'] for x in samples) / len(samples)),
        'lo': round(sum(x['lo'] for x in samples) / len(samples)),
        'rainy_days': round(wet / years) if years else 0,
        'code': main, 'label': {'sun': 'mostly sunny', 'part': 'sun and clouds', 'cloud': 'often cloudy'}.get(
            main, LABELS[main]),
        'period': period_name(start), 'years': years, 'days': per_day,
    }


def period_name(d):
    if d.day <= 10:
        return f'early {d.strftime("%B")}'
    if d.day <= 20:
        return f'mid-{d.strftime("%B")}'
    return f'late {d.strftime("%B")}'


# ----- Itinerary stops: indoors or out ----------------------------------

INDOOR_WORDS = ('museum', 'gallery', 'cinema', 'theatre', 'theater', 'spa', 'mall', 'aquarium', 'cafe',
                'café', 'coffee', 'restaurant', 'bar', 'pub', 'library', 'cathedral', 'church', 'palace',
                'castle', 'class', 'cooking', 'show', 'concert', 'opera', 'bowling', 'escape room',
                'food hall', 'market hall', 'bath', 'sauna', 'shopping', 'store', 'shop', 'tasting',
                'winery', 'brewery', 'karaoke', 'arcade', 'indoor', 'fado', 'jazz', 'club', 'hotel')
OUTDOOR_WORDS = ('park', 'garden', 'beach', 'picnic', 'hike', 'hiking', 'trail', 'walk', 'viewpoint',
                 'miradouro', 'lookout', 'boat', 'cruise', 'kayak', 'surf', 'swim', 'bike', 'cycling',
                 'zoo', 'tower', 'bridge', 'square', 'plaza', 'mountain', 'lake', 'river', 'island',
                 'outdoor', 'rooftop', 'terrace', 'sunset', 'tour', 'festival', 'market', 'ski', 'golf',
                 'camp', 'waterfall', 'cliff', 'coast', 'harbour', 'harbor', 'pier', 'vineyard')


def is_outdoor(idea):
    text = f'{idea.title} {idea.place_name}'.lower()
    # Eating, drinking and sleeping happen indoors unless the name says
    # otherwise ("Picnic", "Rooftop bar").
    if idea.category in ('food', 'drink', 'stay'):
        return any(w in text for w in ('picnic', 'rooftop', 'terrace', 'beach', 'outdoor'))
    if any(w in text for w in INDOOR_WORDS):
        return False
    if any(w in text for w in OUTDOOR_WORDS):
        return True
    # Food, drinks and places to stay are indoors; sights and things to do
    # are outdoors unless their name says otherwise.
    return idea.category in ('sight', 'activity')


def _hour_at(hours, day, hour):
    for h in hours:
        if h['date'] == day and h['hour'] == hour:
            return h
    return None


def _rain_from(hours, day):
    for h in hours:
        if h['date'] == day and 7 <= h['hour'] <= 22 and h['rain'] >= RAINY:
            return h['hour']
    return None


def hour_label(hour):
    return 'noon' if hour == 12 else f'{hour % 12 or 12}{"am" if hour < 12 else "pm"}'


def time_label(t):
    m = f':{t.minute:02d}' if t.minute else ''
    return f'{t.hour % 12 or 12}{m}{"am" if t.hour < 12 else "pm"}'


# ----- A plan's weather -------------------------------------------------

def where(trip):
    if trip.latitude is not None and trip.longitude is not None:
        return float(trip.latitude), float(trip.longitude)
    idea = trip.ideas.exclude(latitude=None).exclude(longitude=None).first()
    if idea:
        return float(idea.latitude), float(idea.longitude)
    return None


def plan_settings(trip):
    s = PlanWeather.objects.filter(trip=trip).first()
    return {'outdoors': bool(s and s.outdoors), 'rain_plan': s.rain_plan if s else ''}


def plan_weather(trip):
    base = {'available': False, 'attribution_url': kit.ATTRIBUTION_URL, **plan_settings(trip)}
    spot = where(trip)
    if not spot:
        return base | {'reason': 'no_place'}
    if not kit.configured():
        return base | {'reason': 'not_set_up'}
    lat, lng = spot
    today = today_at(lat, lng)
    start = trip.start_date
    end = max(trip.end_date or start, start)
    end = min(end, start + timedelta(days=20))
    dates = [start + timedelta(days=i) for i in range((end - start).days + 1)]
    horizon = today + timedelta(days=FORECAST_DAYS - 1)

    fc = forecast(lat, lng) if any(today <= d <= horizon for d in dates) else None
    past = history(lat, lng, start, min(end, today - timedelta(days=1))) if start < today else {}
    later = [d for d in dates if d > horizon or (d >= today and not (fc and d.isoformat() in fc['days']))]
    usual = typical(lat, lng, later) if later else None
    hours = fc['hours'] if fc else []

    days = []
    for d in dates:
        iso = d.isoformat()
        if iso in past:
            days.append({'date': iso, 'kind': 'past', **past[iso]})
        elif fc and iso in fc['days']:
            days.append({'date': iso, 'kind': 'forecast', **fc['days'][iso], 'rain_from': _rain_from(hours, iso),
                         'hours': [{k: h[k] for k in ('hour', 'temp', 'rain', 'code')}
                                   for h in hours if h['date'] == iso]})
        elif usual and iso in usual['days']:
            days.append({'date': iso, 'kind': 'typical', **usual['days'][iso]})

    out = base | {
        'available': bool(days),
        'reason': None if days else 'no_data',
        'tz': tz_for(lat, lng),
        'today': today.isoformat(),
        'days': days,
        'typical': {k: v for k, v in usual.items() if k != 'days'} if usual else None,
        'forecast_from': (start - timedelta(days=FORECAST_DAYS - 1)).isoformat() if start > horizon else None,
        'now': None,
    }
    if fc and start <= today <= end:
        h = next((h for h in hours if h['date'] == today.isoformat()), None)
        if h:
            out['now'] = {'temp': h['temp'], 'code': h['code'], 'label': LABELS[h['code']]}

    if trip.kind == 'gathering':
        out['gathering'] = _gathering(trip, days, hours)
    else:
        out.update(_itinerary(trip, days, hours, today))
    return out


def _gathering(trip, days, hours):
    day = next((d for d in days if d['date'] == trip.start_date.isoformat()), None)
    if not day:
        return None
    at = None
    if trip.start_time:
        h = _hour_at(hours, day['date'], trip.start_time.hour)
        if h:
            at = {'temp': h['temp'], 'code': h['code'], 'label': LABELS[h['code']], 'rain': h['rain'],
                  'hour': trip.start_time.hour}
    at = at or {'temp': day['hi'], 'code': day['code'], 'label': day['label'], 'rain': day['rain'], 'hour': None}
    s = plan_settings(trip)
    return {**at, 'kind': day['kind'],
            'warn': s['outdoors'] and day['kind'] == 'forecast' and at['rain'] >= GATHERING_RAINY}


def _itinerary(trip, days, hours, today):
    by_date = {d['date']: d for d in days}
    ideas = list(trip.ideas.filter(done_at=None).annotate(n_hearts=Count('hearts')))
    stops, suggestions, good_for, rainy_spots = {}, [], {}, []

    scheduled = [i for i in ideas if i.scheduled_date]
    for idea in scheduled:
        iso = idea.scheduled_date.isoformat()
        day = by_date.get(iso)
        outdoor = is_outdoor(idea)
        info = {'outdoor': outdoor}
        if day and day['kind'] in ('forecast', 'past'):
            h = _hour_at(hours, iso, idea.scheduled_time.hour) if idea.scheduled_time else None
            src = h or {'temp': day['hi'], 'code': day['code'], 'rain': day['rain']}
            info.update(temp=src['temp'], code=src['code'], label=LABELS[src['code']], rain=src['rain'],
                        hourly=bool(h))
        stops[idea.id] = info

    # Rain on an outdoor stop: swap it with an indoor stop on a drier day,
    # or move it to a dry day.
    upcoming = [d for d in days if d['kind'] == 'forecast' and d['date'] >= today.isoformat()]
    for idea in scheduled:
        info = stops[idea.id]
        if not info['outdoor'] or info.get('rain', 0) < RAINY or idea.scheduled_date < today:
            continue
        iso = idea.scheduled_date.isoformat()
        at = f' at {time_label(idea.scheduled_time)}' if idea.scheduled_time else ''
        swap = None
        for other in sorted(scheduled, key=lambda o: -o.n_hearts):
            od = by_date.get(other.scheduled_date.isoformat())
            if (other.id != idea.id and not stops[other.id]['outdoor'] and od and od['kind'] == 'forecast'
                    and od['date'] != iso and od['rain'] < RAINY and other.scheduled_date >= today):
                swap = other
                break
        if swap:
            day_name = swap.scheduled_date.strftime('%A')
            suggestions.append({
                'kind': 'swap', 'idea': idea.id, 'other': swap.id, 'date': iso,
                'text': f'Rain is likely{at}. Swap {idea.title} with {swap.title} on {day_name}?'})
            continue
        dry = [d for d in upcoming if d['date'] != iso and d['rain'] < 0.3 and d['code'] not in WET]
        if dry:
            best = min(dry, key=lambda d: (d['rain'], -d['hi']))
            name = date.fromisoformat(best['date']).strftime('%A')
            suggestions.append({
                'kind': 'move', 'idea': idea.id, 'date': iso, 'to': best['date'],
                'text': f'Rain is likely{at}. Move {idea.title} to {name}? It looks dry.'})

    # Good for today: unplanned ideas that fit each day's weather. Each idea
    # is offered on one day only: outdoor ones on the nicest days first.
    free = [i for i in ideas if i.scheduled_date is None and not i.any_location]
    free.sort(key=lambda i: -i.n_hearts)
    used = set()
    ahead = [d for d in upcoming if d['date'] >= today.isoformat()]
    nicest = sorted(ahead, key=lambda d: (d['code'] in WET, d['rain'], -d['hi']))
    for d in nicest:
        wet = d['rain'] >= RAINY or d['code'] in WET
        fits = [i for i in free if i.id not in used and is_outdoor(i) != wet][:2]
        used.update(i.id for i in fits)
        if fits:
            good_for[d['date']] = {'mood': 'rainy' if wet else 'dry', 'ideas': [i.id for i in fits]}
        elif wet:
            rainy_spots.append(d['date'])

    return {'stops': stops, 'suggestions': suggestions, 'good_for': good_for, 'rainy_spots': rainy_spots}


def weather_brief(trip, day):
    """One line about a day's weather for the AI day planner, or ''."""
    try:
        w = plan_weather(trip)
    except Exception:
        return ''
    d = next((d for d in w.get('days', []) if d['date'] == day.isoformat()), None)
    if not d:
        return ''
    line = f"{d['label']}, high {d['hi']}°C, low {d['lo']}°C, {round(d['rain'] * 100)}% chance of rain"
    if d.get('rain_from') is not None:
        line += f", rain from {hour_label(d['rain_from'])}"
    return line + (' (typical for the date, not a forecast)' if d['kind'] == 'typical' else '')


# ----- Memories and Your year -------------------------------------------

def memory_weather(memory):
    """Weather chip for a memory: {code, label, hi, lo} or None."""
    if memory.latitude is None or memory.longitude is None or not kit.configured():
        return None
    d = memory.memory_date
    if d < kit.HISTORY_FROM:
        return None
    place = _place_key(memory.latitude, memory.longitude)
    saved = MemoryWeather.objects.filter(memory=memory).first()
    if saved and saved.for_date == d and saved.for_place == place:
        return saved.data
    lat, lng = float(memory.latitude), float(memory.longitude)
    today = today_at(lat, lng)
    if d >= today:
        fc = forecast(lat, lng) if d == today else None
        return (fc or {}).get('days', {}).get(d.isoformat())  # not saved until the day is over
    data = history(lat, lng, d, d).get(d.isoformat())
    MemoryWeather.objects.update_or_create(memory=memory, defaults={'data': data, 'for_date': d,
                                                                     'for_place': place})
    return data


def year_stats(user, year, limit=40):
    """Weather you lived through in a year, from memories and trips."""
    from memories.access import visible_memories
    from trips.access import visible_trips

    if not kit.configured():
        return {'available': False, 'reason': 'not_set_up'}
    memories = (visible_memories(user).filter(memory_date__year=year)
                .exclude(latitude=None).exclude(longitude=None).order_by('memory_date'))
    looked_up = 0
    stamped = []
    for m in memories:
        saved = MemoryWeather.objects.filter(memory=m).exists()
        if not saved and looked_up >= limit:
            continue
        if not saved:
            looked_up += 1
        w = memory_weather(m)
        if w:
            stamped.append((m, w))

    def mem(m, w, key):
        return {'temp': w[key], 'place': m.location_name or m.title, 'date': m.memory_date.isoformat(),
                'memory': m.id, 'circle': m.circle_id, 'code': w['code']}

    out = {'available': True, 'year': year, 'hottest': None, 'coldest': None, 'trip_days': 0,
           'rainy_days': 0, 'sunniest_trip': None, 'attribution_url': kit.ATTRIBUTION_URL}
    if stamped:
        m, w = max(stamped, key=lambda s: s[1]['hi'])
        out['hottest'] = mem(m, w, 'hi')
        m, w = min(stamped, key=lambda s: s[1]['lo'])
        out['coldest'] = mem(m, w, 'lo')

    trips = (visible_trips(user).filter(kind__in=['trip', 'housesit'], start_date__year=year)
             .exclude(latitude=None).order_by('start_date'))
    best = None
    for trip in trips:
        lat, lng = float(trip.latitude), float(trip.longitude)
        end = trip.end_date or trip.start_date
        last = min(end, today_at(lat, lng) - timedelta(days=1), trip.start_date + timedelta(days=20))
        if last < trip.start_date:
            continue
        days = history(lat, lng, trip.start_date, last)
        if not days:
            continue
        wet = sum(1 for d in days.values() if d['code'] in WET or d['precip_mm'] >= 1)
        sunny = sum(1 for d in days.values() if d['code'] in ('sun', 'part'))
        out['trip_days'] += len(days)
        out['rainy_days'] += wet
        if len(days) >= 2 and (best is None or sunny / len(days) > best[0]):
            best = (sunny / len(days), trip, sunny, len(days))
    if best:
        _, trip, sunny, n = best
        out['sunniest_trip'] = {'trip': trip.id, 'circle': trip.circle_id,
                                'name': trip.destination_name or trip.title, 'sunny': sunny, 'days': n}
    return out
