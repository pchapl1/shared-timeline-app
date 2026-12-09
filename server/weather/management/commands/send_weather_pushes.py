"""Weather heads-ups, only when they matter (Phillip's pick, Dec 8):
  - a packing note 3 days before a trip,
  - a morning alert on a trip day when rain hits an outdoor stop,
  - for outdoor gatherings: a heads-up to the host 3 days before when rain
    looks likely, and the rain plan to everyone that morning.

Runs every 3 hours (.github/workflows/weather-pushes.yml) and only sends
where it's between 6 and 9 in the morning at the plan's place, so pushes
arrive with breakfast wherever the trip is. Each push is sent once
(PushSent), so running it more often is safe.
"""

from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from django.core.management.base import BaseCommand
from django.db.models import Q

from notifications import push
from notifications.management.commands.send_daily_pushes import once, people_on
from trips.models import Trip
from weather import kit, service
from weather.tz import tz_for


def local_now(lat, lng, now=None):
    zone = ZoneInfo(tz_for(lat, lng))
    return (now or datetime.now(ZoneInfo('UTC'))).astimezone(zone)


def hike_for(trip, today, rain_from):
    """A "Today's hike" line from the house-sitting work, when it's there."""
    try:
        from trips.hikes import hike_line
    except ImportError:
        return None
    try:
        return hike_line(trip, today, rain_from=rain_from)
    except Exception:
        return None


def temp_range(days):
    return f"{min(d['lo'] for d in days)}–{max(d['hi'] for d in days)}°"


def packing_note(trip, w):
    days = [d for d in w['days'] if d['kind'] == 'forecast']
    if not days:
        return None
    place = trip.destination_name or trip.title
    wet = [d for d in days if d['rain'] >= service.RAINY or d['code'] in service.WET]
    if not wet:
        body = 'Dry all week. Pack for sunshine.' if all(d['code'] in ('sun', 'part') for d in days) else 'No rain in the forecast.'
    elif len(wet) == 1:
        d = wet[0]
        when = date.fromisoformat(d['date']).strftime('%A')
        part = ' afternoon' if d.get('rain_from') and d['rain_from'] >= 12 else ''
        body = f'Rain {when}{part}, so bring a light jacket.'
    else:
        body = f'Rain on {len(wet)} of {len(days)} days, so pack an umbrella.'
    return f'{place}: pack for {temp_range(days)}', body


class Command(BaseCommand):
    help = 'Send weather heads-ups for trips and outdoor gatherings.'

    def add_arguments(self, parser):
        parser.add_argument('--now', help='UTC time like 2027-05-11T06:30, for testing')
        parser.add_argument('--any-hour', action='store_true', help='ignore the 6-9 AM window')

    def handle(self, *args, **opts):
        if not kit.configured():
            self.stdout.write('Weather is not set up (no WeatherKit key).')
            return
        now = datetime.fromisoformat(opts['now']).replace(tzinfo=ZoneInfo('UTC')) if opts.get('now') else None
        push.SEND_NOW = True
        sent = 0
        today_utc = (now or datetime.now(ZoneInfo('UTC'))).date()
        plans = (Trip.objects
                 .filter(start_date__lte=today_utc + timedelta(days=4))
                 .filter(Q(end_date__gte=today_utc - timedelta(days=1)) |
                         Q(end_date=None, start_date__gte=today_utc - timedelta(days=1)))
                 .select_related('circle'))
        for trip in plans:
            spot = service.where(trip)
            if not spot:
                continue
            local = local_now(*spot, now)
            if not opts.get('any_hour') and not 6 <= local.hour < 9:
                continue
            today = local.date()
            try:
                sent += self.for_trip(trip, today)
            except Exception as e:  # one plan's bad data must not stop the rest
                self.stderr.write(f'Plan {trip.id}: {e}')
        self.stdout.write(f'Sent {sent} weather pushes.')

    def for_trip(self, trip, today):
        start, end = trip.start_date, trip.end_date or trip.start_date
        in_3_days = start == today + timedelta(days=3)
        on_trip = start <= today <= end
        if not (in_3_days or on_trip):
            return 0
        w = service.plan_weather(trip)
        if not w.get('available'):
            return 0
        place = trip.destination_name or trip.title
        data = {'trip': trip.id, 'circle': trip.circle_id}
        sent = 0

        def send(users, key, title, body):
            n = 0
            for user in users:
                if once(user, key):
                    n += push.send(user, pref='weather', circle_id=trip.circle_id, title=title, body=body, data=data)
            return n

        if trip.kind == 'gathering':
            g = w.get('gathering')
            if not g or not w['outdoors']:
                return 0
            chance = round(g['rain'] * 100)
            if in_3_days and g['rain'] >= service.GATHERING_RAINY:
                hosts = [trip.created_by]
                body = (f'{chance}% chance of rain. Your rain plan: {w["rain_plan"]}' if w['rain_plan']
                        else f'{chance}% chance of rain. Add a rain plan so everyone knows where to go.')
                sent += send(hosts, f'wx:gath3:{trip.id}', f'Rain likely for {trip.title}', body)
            if start == today and g['rain'] >= service.GATHERING_RAINY and w['rain_plan']:
                sent += send(people_on(trip), f'wx:gathday:{trip.id}', f'{trip.title}: rain plan is on',
                             w['rain_plan'])
            return sent

        sit = trip.kind == 'housesit'
        if in_3_days:
            note = packing_note(trip, w)
            if note:
                title, body = note
                if sit:
                    title = title.replace(': pack for', ' sit: pack for', 1)
                sent += send(people_on(trip), f'wx:pack:{trip.id}', title, body)

        if on_trip:
            sent += self.morning(trip, today, w, place, send, sit)
        return sent

    def morning(self, trip, today, w, place, send, sit):
        """At most one weather push per trip per morning: rain hitting a
        plan, rain on a house-sit, or a dry day with a hike to suggest. The
        day's hike goes on the end of whichever it is."""
        iso = today.isoformat()
        day = next((d for d in w['days'] if d['date'] == iso), None)
        if not day:
            return 0
        rain_from = day.get('rain_from')
        hike = hike_for(trip, today, rain_from)
        hits = [s for s in w.get('suggestions', []) if s['date'] == iso]
        title = body = None
        if hits:
            title = (f'Rain from {service.hour_label(rain_from)} in {place}' if rain_from is not None
                     else f'Rain likely today in {place}')
            body = hits[0]['text']
        elif sit and rain_from is not None:
            at = service.hour_label(rain_from)
            title = f'Rain from {at} in {place}'
            body = (f'Walk the dog before {at} to stay dry.' if rain_from >= 10
                    else 'Rain most of the day. Pack a towel for the dog walk.')
        elif hike and day['rain'] < 0.3 and day['code'] not in service.WET:
            title, body, hike = f'Dry all day in {place}', hike, None
        if not title:
            return 0
        if hike:
            body = f'{body} {hike}'
        return send(people_on(trip), f'wx:day:{trip.id}:{iso}', title, body)
