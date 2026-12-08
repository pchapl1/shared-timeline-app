"""Endpoints for the parked paid extras. While a feature is off they answer
403 {"detail": "...", "feature": name, "on": false} and call nothing paid."""

import hmac
import os
import re
from datetime import date

from django.db.models import Count, Q
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from trips.models import Trip, TripBooking, TripIdea
from trips.access import visible_trips

from . import ai
from .models import FlightWatch, ForwardingAddress, InboundEmail
from .switches import all_switches, is_on


def off(name):
    return Response(
        {'detail': 'This Plus feature is not switched on yet.', 'feature': name, 'on': False},
        status=status.HTTP_403_FORBIDDEN,
    )


class PaidSwitchesView(APIView):
    """GET /api/paid-features/ -> {ai_day_planner: false, ...}"""

    def get(self, request):
        return Response(all_switches())


class PlanDayView(APIView):
    """POST /api/plan-day/ {trip, date, apply?: [{idea_id, time}]}
    Without apply: returns a suggested order. With apply: schedules those ideas."""

    def post(self, request):
        if not is_on('ai_day_planner'):
            return off('ai_day_planner')
        trip = visible_trips(request.user).filter(id=request.data.get('trip') or 0).first()
        if not trip:
            return Response({'detail': 'Trip not found.'}, status=status.HTTP_404_NOT_FOUND)
        try:
            day = date.fromisoformat(str(request.data.get('date')))
        except ValueError:
            return Response({'detail': 'Give a date like 2027-03-14.'}, status=status.HTTP_400_BAD_REQUEST)

        if request.data.get('apply'):
            ids = {}
            for s in request.data['apply']:
                if re.fullmatch(r'\d{1,2}:\d{2}', str(s.get('time', ''))):
                    ids[int(s['idea_id'])] = s['time']
            for idea in TripIdea.objects.filter(trip=trip, id__in=ids):
                idea.scheduled_date, idea.scheduled_time = day, ids[idea.id]
                idea.save(update_fields=['scheduled_date', 'scheduled_time'])
            return Response({'scheduled': len(ids)})

        ideas = list(
            TripIdea.objects.filter(trip=trip, done_at__isnull=True)
            .filter(Q(scheduled_date__isnull=True) | Q(scheduled_date=day))
            .annotate(heart_count=Count('hearts')).filter(heart_count__gt=0)
            .order_by('-heart_count')[:30]
        )
        if not ideas:
            return Response({'stops': [], 'summary': 'Heart a few ideas first, then I can plan the day.'})
        bookings = list(TripBooking.objects.filter(trip=trip, date=day))
        try:
            from weather.service import weather_brief
            return Response(ai.plan_day(trip, day, ideas, bookings, weather_brief(trip, day)))
        except ai.AIError as e:
            return Response({'detail': f'Could not plan the day ({e}).'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)


class ForwardingAddressView(APIView):
    """GET /api/forwarding-address/ -> your address for booking emails."""

    def get(self, request):
        if not is_on('email_bookings'):
            return off('email_bookings')
        fa, _ = ForwardingAddress.objects.get_or_create(user=request.user)
        return Response({'address': f"bookings+{fa.token}@{os.environ['INBOUND_EMAIL_DOMAIN']}"})


def trip_for(user, day):
    if not day:
        return None
    return (
        visible_trips(user).filter(kind='trip', start_date__lte=day)
        .filter(Q(end_date__gte=day) | Q(end_date__isnull=True, start_date=day))
        .order_by('start_date').first()
        or visible_trips(user).filter(kind='trip', start_date__gt=day).order_by('start_date').first()
    )


class InboundEmailView(APIView):
    """POST /api/inbound-email/ from the email router (e.g. a Cloudflare Email
    Worker) with header X-Inbound-Secret and JSON {to, subject, text}."""

    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        if not is_on('email_bookings'):
            return off('email_bookings')
        secret = request.headers.get('X-Inbound-Secret', '')
        if not hmac.compare_digest(secret, os.environ['INBOUND_EMAIL_SECRET']):
            return Response(status=status.HTTP_403_FORBIDDEN)
        m = re.search(r'bookings\+([0-9a-f]+)@', str(request.data.get('to', '')).lower())
        fa = ForwardingAddress.objects.filter(token=m.group(1)).select_related('user').first() if m else None
        if not fa:
            return Response({'detail': 'Unknown address.'}, status=status.HTTP_404_NOT_FOUND)

        subject = str(request.data.get('subject', ''))[:255]
        log = InboundEmail.objects.create(user=fa.user, subject=subject)
        try:
            b = ai.read_booking_email(subject, str(request.data.get('text', '')))
        except ai.AIError as e:
            log.status, log.detail = 'failed', str(e)
            log.save()
            return Response({'status': 'failed'}, status=status.HTTP_202_ACCEPTED)
        if not b.get('is_booking'):
            log.status = 'not_booking'
            log.save()
            return Response({'status': 'not_booking'}, status=status.HTTP_202_ACCEPTED)

        def d(v):
            try:
                return date.fromisoformat(v) if v else None
            except ValueError:
                return None

        start = d(b.get('date'))
        trip = trip_for(fa.user, start)
        if not trip:
            log.status, log.detail = 'no_trip', str(b)[:2000]
            log.save()
            return Response({'status': 'no_trip'}, status=status.HTTP_202_ACCEPTED)
        time = b.get('time') if re.fullmatch(r'\d{1,2}:\d{2}', b.get('time') or '') else None
        note = ' · '.join(x for x in [b.get('place'), b.get('note')] if x)
        booking = TripBooking.objects.create(
            trip=trip, kind=b.get('kind') or 'other', title=(b.get('title') or subject)[:255],
            date=start, end_date=d(b.get('end_date')), time=time,
            confirmation=(b.get('confirmation') or '')[:100], note=note, created_by=fa.user,
        )
        if booking.kind == 'flight' and b.get('flight_number') and start:
            FlightWatch.objects.create(booking=booking, flight_number=b['flight_number'][:10], date=start)
        log.status, log.booking = 'booked', booking
        log.save()
        return Response({'status': 'booked', 'booking': booking.id, 'trip': trip.id}, status=status.HTTP_201_CREATED)


class FlightStatusView(APIView):
    """GET /api/flight-status/?booking=<id> -> latest status we know."""

    def get(self, request):
        if not is_on('flight_alerts'):
            return off('flight_alerts')
        booking = TripBooking.objects.filter(
            trip__in=visible_trips(request.user), id=request.query_params.get('booking') or 0, kind='flight',
        ).first()
        watch = getattr(booking, 'flight_watch', None) if booking else None
        if not watch:
            return Response({'detail': 'No flight number on this booking.'}, status=status.HTTP_404_NOT_FOUND)
        return Response({
            'flight_number': watch.flight_number, 'date': str(watch.date), 'status': watch.status,
            'gate': watch.departure_gate, 'delay_minutes': watch.delay_minutes,
            'checked_at': watch.checked_at.isoformat() if watch.checked_at else None,
        })
