"""Check watched flights departing today or tomorrow. Meant to run every
30 minutes from a scheduler once flight alerts are switched on."""

from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from paid.flights import fetch_status
from paid.models import FlightWatch
from paid.switches import is_on


class Command(BaseCommand):
    help = 'Check watched flights for delays and gate changes (parked Plus feature).'

    def handle(self, *args, **opts):
        if not is_on('flight_alerts'):
            self.stdout.write('Flight alerts are switched off.')
            return
        today = timezone.localdate()
        for w in FlightWatch.objects.filter(date__in=[today, today + timedelta(days=1)]).select_related('booking'):
            s = fetch_status(w.flight_number, w.date)
            if not s:
                continue
            changed = (s.get('gate') or '') != w.departure_gate or (s.get('delay_minutes') or 0) != w.delay_minutes
            w.status = s.get('status', '')[:40]
            w.departure_gate = (s.get('gate') or '')[:10]
            w.delay_minutes = s.get('delay_minutes') or 0
            w.checked_at = timezone.now()
            w.save()
            if changed:
                # Push notifications aren't built yet; when they are, send
                # the delay or new gate to everyone on the trip here.
                self.stdout.write(f'{w.flight_number} changed: {w.delay_minutes} min, gate {w.departure_gate}')
