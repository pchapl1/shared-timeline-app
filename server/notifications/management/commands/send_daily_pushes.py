"""Once a day: trip countdowns (a week and a day before), On this day, and
visa or passport warnings for trips coming up. Safe to run more than once a
day: each push is remembered in PushSent and never repeats.

Run by .github/workflows/daily-pushes.yml through `flyctl ssh console`.
"""

from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db.models import Q

from circles.models import CircleMember
from memories.models import Memory
from memories.access import visible_memories
from notifications import push
from notifications.models import PushSent, PushToken
from travel.alerts import alerts_for
from trips.models import Trip
from trips.sits import pet_names

User = get_user_model()


def once(user, key):
    """True the first time a key is seen for this person."""
    _, created = PushSent.objects.get_or_create(user=user, key=key[:120])
    return created


def people_on(trip):
    ids = set(CircleMember.objects.filter(circle_id=trip.circle_id).values_list('user_id', flat=True))
    ids |= set(trip.attendees.values_list('user_id', flat=True))
    if trip.circle and trip.circle.circle_type == 'solo':
        ids = {trip.circle.created_by_id} | set(trip.attendees.values_list('user_id', flat=True))
    return User.objects.filter(id__in=ids)


class Command(BaseCommand):
    help = 'Send the daily pushes (trip countdown, On this day, visa warnings).'

    def add_arguments(self, parser):
        parser.add_argument('--today', help='YYYY-MM-DD, for testing')

    def handle(self, *args, **options):
        today = date.fromisoformat(options['today']) if options.get('today') else date.today()
        push.SEND_NOW = True
        sent = 0

        for days, label in ((7, 'in a week'), (1, 'tomorrow')):
            plans = (Trip.objects.filter(start_date=today + timedelta(days=days))
                     .exclude(sit_status__in=('applied', 'declined')).select_related('circle'))
            for trip in plans:
                place = trip.destination_name or trip.title
                body = f'{place} is {label}'
                if trip.kind == 'housesit':
                    body = f'Your sit in {place} starts {label}'
                    if days == 1 and not trip.arrival_time:
                        who = trip.pet_parent_name or 'the pet parent'
                        body += f'. Arrival time is still to be agreed with {who}.'
                for user in people_on(trip):
                    if once(user, f'countdown:{trip.id}:{days}'):
                        sent += push.send(
                            user, pref='trip_countdown', circle_id=trip.circle_id,
                            title=trip.title, body=body,
                            data={'trip': trip.id, 'circle': trip.circle_id})

        # Last day of a house-sit: a goodbye to the pets.
        for trip in Trip.objects.filter(kind='housesit', sit_status='confirmed', end_date=today):
            for user in people_on(trip):
                if once(user, f'sitlastday:{trip.id}'):
                    sent += push.send(
                        user, pref='trip_countdown', circle_id=trip.circle_id,
                        title=trip.title, body=f'Last day with {pet_names(trip)}',
                        data={'trip': trip.id, 'circle': trip.circle_id})

        users = User.objects.filter(id__in=PushToken.objects.values('user_id')).distinct()
        for user in users:
            memory = (
                visible_memories(user).filter(memory_date__month=today.month,
                                      memory_date__day=today.day, memory_date__year__lt=today.year)
                .order_by('memory_date').first()
            )
            if memory and once(user, f'onthisday:{today}'):
                years = today.year - memory.memory_date.year
                sent += push.send(
                    user, pref='on_this_day', circle_id=memory.circle_id,
                    title='On this day', body=f'{years} year{"s" if years > 1 else ""} ago: {memory.title}',
                    data={'memory': memory.id, 'circle': memory.circle_id})

            for alert in alerts_for(user, today=today):
                if alert['kind'] not in ('visa', 'passport_expiry') or alert.get('days_until', 99) > 60:
                    continue
                if once(user, f'visa:{alert["trip"]}:{alert["kind"]}'):
                    body = (f'You may need a visa for {alert["trip_title"]}' if alert['kind'] == 'visa'
                            else f'Your passport may expire too soon for {alert["trip_title"]}')
                    sent += push.send(user, pref='trip_countdown', title='Before you go', body=body,
                                      data={'trip': alert['trip'], 'circle': alert['circle']})

        self.stdout.write(f'Sent {sent} pushes.')
