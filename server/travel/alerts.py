"""Things to sort out before you go, for your upcoming plans:
a visa, eVisa or travel authorisation your passport needs, and passports
that will be too close to expiry (most countries want 6 months left,
the Schengen area 3 months after you leave)."""

from datetime import date, timedelta

from django.db.models import Q
from rest_framework.response import Response
from rest_framework.views import APIView

from trips.models import Trip

from . import rules
from .geo import country_at
from .models import Passport

ACTION = {'visa_required', 'e_visa', 'eta', 'visa_on_arrival', 'no_admission'}
RENEW_SOON_DAYS = 270


def add_months(day, months):
    month = day.month - 1 + months
    year = day.year + month // 12
    month = month % 12 + 1
    for d in (day.day, 30, 29, 28):
        try:
            return day.replace(year=year, month=month, day=d)
        except ValueError:
            continue
    return day


def needed_validity(country):
    """Months a passport must still be valid after you leave."""
    if country in rules.SCHENGEN:
        return 3
    if country in {'GB', 'IE', 'CA', 'MX', 'US', 'NZ', 'AU', 'JP', 'KR'}:
        # Valid for the whole stay is the rule there, but airlines can be
        # strict, so still flag anything under a month.
        return 1
    return 6


def trip_country(trip):
    if trip.latitude is None or trip.longitude is None:
        return None
    return country_at(float(trip.latitude), float(trip.longitude))


def alerts_for(user, today=None):
    today = today or date.today()
    passports = list(Passport.objects.filter(user=user))
    codes = [p.country for p in passports]
    trips = (
        Trip.objects.filter(Q(circle__members__user=user) | Q(attendees__user=user), kind='trip')
        .filter(Q(end_date__gte=today) | Q(end_date__isnull=True, start_date__gte=today))
        .distinct().order_by('start_date')[:20]
    )

    out = []
    for trip in trips:
        country = trip_country(trip)
        if not country or country in codes:
            continue
        leave = trip.end_date or trip.start_date
        base = {
            'trip': trip.id, 'circle': trip.circle_id, 'trip_title': trip.title,
            'start': str(trip.start_date), 'country': country,
            'days_until': (trip.start_date - today).days,
        }
        if not codes:
            out.append({**base, 'kind': 'no_passport'})
            continue

        rule = rules.rule_for(codes, country)
        if rule['status'] in ACTION:
            out.append({**base, 'kind': 'visa', 'status': rule['status'], 'passport': rule.get('passport'),
                        'apply_name': rule.get('apply_name'), 'apply_url': rule.get('apply_url'),
                        'advice_url': rule.get('advice_url')})

        months = needed_validity(country)
        usable = [p for p in passports if p.country == (rule.get('passport') or codes[0])] or passports
        for p in usable:
            if p.expires and p.expires < add_months(leave, months):
                out.append({**base, 'kind': 'passport_expiry', 'passport': p.country,
                            'expires': str(p.expires), 'months_needed': months})

    for p in passports:
        if p.expires and p.expires < today + timedelta(days=RENEW_SOON_DAYS):
            out.append({'kind': 'renew_passport', 'passport': p.country, 'expires': str(p.expires),
                        'expired': p.expires < today})
    return out


class VisaAlertsView(APIView):
    """GET /api/visa-alerts/ · what to sort out for your upcoming trips."""

    def get(self, request):
        return Response({'alerts': alerts_for(request.user)})
