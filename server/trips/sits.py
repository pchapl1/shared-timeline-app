"""House-sits: the sit planner and the pushes about a sit.

The planner looks at the sits you've applied for and your fixed plans
(trips and confirmed sits), then picks the mix of applied sits that fills
the most nights without clashing. A handover day is fine: one sit can end
the day the next one starts.
"""

from datetime import date, timedelta

from django.contrib.auth.models import User

HORIZON_DAYS = 180
MIN_GAP_NIGHTS = 2


def _end(trip):
    return trip.end_date or trip.start_date


def nights(trip):
    return max((_end(trip) - trip.start_date).days, 1)


def clash(a_start, a_end, b_start, b_end):
    """Two stays clash if they share a night (a shared handover day is fine)."""
    return a_start < b_end and b_start < a_end


def best_mix(candidates):
    """Weighted interval scheduling: the set of non-clashing sits with the
    most nights. Ties go to fewer sits (fewer moves)."""
    items = sorted(candidates, key=lambda t: (_end(t), t.start_date, t.id))
    best = [(0, 0, [])]  # best[i] = (nights, -moves, chosen) using the first i items
    for i, trip in enumerate(items):
        # The last earlier item that ends on or before this one starts.
        j = i
        while j > 0 and _end(items[j - 1]) > trip.start_date:
            j -= 1
        take_n, take_m, take = best[j]
        take = (take_n + nights(trip), take_m - 1, take + [trip])
        skip = best[i]
        best.append(max(skip, take, key=lambda b: (b[0], b[1])))
    return best[-1][2]


def open_gaps(busy, start, end):
    """Stretches of at least MIN_GAP_NIGHTS between start and end with nothing on."""
    gaps = []
    cursor = start
    for b_start, b_end in sorted(busy):
        if b_start > cursor and (b_start - cursor).days >= MIN_GAP_NIGHTS:
            gaps.append((cursor, b_start))
        cursor = max(cursor, b_end)
    if end > cursor and (end - cursor).days >= MIN_GAP_NIGHTS:
        gaps.append((cursor, end))
    return gaps


def _sit(trip):
    return {
        'id': trip.id,
        'circle': trip.circle_id,
        'title': trip.title,
        'place': trip.destination_name,
        'start_date': trip.start_date.isoformat(),
        'end_date': _end(trip).isoformat(),
        'nights': nights(trip),
        'status': trip.sit_status,
        'pets': [p.name for p in trip.pets.all()],
    }


def plan_sits(trips, today=None, request=None):
    today = today or date.today()
    horizon = today + timedelta(days=HORIZON_DAYS)
    upcoming = [t for t in trips.exclude(kind='gathering') if _end(t) >= today]

    fixed = [t for t in upcoming if t.kind != 'housesit' or t.sit_status in ('', 'confirmed')]
    applied = [t for t in upcoming if t.kind == 'housesit' and t.sit_status == 'applied']

    fits, clashes = [], []
    for sit in applied:
        hit = next((f for f in fixed if clash(sit.start_date, _end(sit), f.start_date, _end(f))), None)
        (clashes if hit else fits).append((sit, hit))

    chosen = best_mix([s for s, _ in fits])
    chosen_ids = {t.id for t in chosen}

    busy = [(max(t.start_date, today), _end(t)) for t in fixed + chosen]
    last = max([horizon] + [e for _, e in busy])
    gaps_now = open_gaps([(max(t.start_date, today), _end(t)) for t in fixed], today, last)
    gaps_after = open_gaps(busy, today, last)

    def why_not(sit):
        other = next((c for c in chosen if clash(sit.start_date, _end(sit), c.start_date, _end(c))), None)
        return f'Overlaps {other.title}' if other else 'Doesn’t fit'

    return {
        'today': today.isoformat(),
        'best': [_sit(t) for t in sorted(chosen, key=lambda t: t.start_date)],
        'best_nights': sum(nights(t) for t in chosen),
        'left_out': [
            {**_sit(s), 'reason': why_not(s)} for s, _ in fits if s.id not in chosen_ids
        ] + [
            {**_sit(s), 'reason': f'Clashes with {hit.title}'} for s, hit in clashes
        ],
        'open_dates': [
            {'start_date': a.isoformat(), 'end_date': b.isoformat(), 'nights': (b - a).days}
            for a, b in gaps_now
        ],
        'open_after_best': [
            {'start_date': a.isoformat(), 'end_date': b.isoformat(), 'nights': (b - a).days}
            for a, b in gaps_after
        ],
    }


def _when(day, time):
    text = day.strftime('%a %b ') + str(day.day)
    if time:
        text += ' · ' + time.strftime('%I:%M %p').lstrip('0').replace(':00', '').lower()
    return text


def push_sit_change(trip, by, before):
    """Tell the others on a sit when someone moves its days or times."""
    from notifications import push
    from notifications.management.commands.send_daily_pushes import people_on

    changes = []
    if (before['start_date'], before['arrival_time']) != (trip.start_date, trip.arrival_time):
        changes.append('arrival to ' + _when(trip.start_date, trip.arrival_time))
    if (before['end_date'], before['departure_time']) != (trip.end_date, trip.departure_time):
        changes.append('departure to ' + _when(_end(trip), trip.departure_time))
    if not changes:
        return
    for user in people_on(trip):
        if user.id == by.id:
            continue
        push.send(user, pref='trip_countdown', circle_id=trip.circle_id,
                  title=trip.title, body=f'{by.username} changed ' + ' and '.join(changes),
                  data={'trip': trip.id, 'circle': trip.circle_id})


def pet_names(trip):
    names = [p.name for p in trip.pets.all()]
    if len(names) > 1:
        return ', '.join(names[:-1]) + ' and ' + names[-1]
    return names[0] if names else 'the pets'
