"""The automatic travel journal: the places you passed through on each day
of a trip, from the same background location that counts your visa days."""

import math
from datetime import timedelta

from django.db.models import Q
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from trips.models import Trip

from .geo import country_at
from .models import JournalPoint

SAME_PLACE_KM = 2.0


def km(a, b):
    lat1, lon1, lat2, lon2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(h))


def my_trips(user):
    return Trip.objects.filter(Q(circle__members__user=user) | Q(attendees__user=user), kind='trip').distinct()


class PointSerializer(serializers.Serializer):
    at = serializers.DateTimeField()
    latitude = serializers.FloatField(min_value=-90, max_value=90)
    longitude = serializers.FloatField(min_value=-180, max_value=180)
    place = serializers.CharField(max_length=120, required=False, allow_blank=True)


class JournalPointsView(APIView):
    """POST /api/journal/points/ {points: [{at, latitude, longitude, place?}]}
    Points outside any trip you're on are dropped."""

    def post(self, request):
        data = PointSerializer(data=request.data.get('points', []), many=True)
        data.is_valid(raise_exception=True)
        points = data.validated_data[:200]
        trips = list(my_trips(request.user))
        saved = 0
        for p in points:
            day = p['at'].date()
            trip = next(
                (t for t in trips if t.start_date - timedelta(days=1) <= day <= (t.end_date or t.start_date) + timedelta(days=1)),
                None,
            )
            if not trip:
                continue
            lat, lng = round(p['latitude'], 3), round(p['longitude'], 3)
            JournalPoint.objects.create(
                user=request.user, trip=trip, at=p['at'], day=day, latitude=lat, longitude=lng,
                place=p.get('place', '')[:120], country=country_at(lat, lng) or '',
            )
            saved += 1
        return Response({'saved': saved}, status=status.HTTP_201_CREATED)


class JournalView(APIView):
    """GET /api/journal/?trip=<id> · your days on that trip, place by place."""

    def get(self, request):
        trip = my_trips(request.user).filter(id=request.query_params.get('trip') or 0).first()
        if not trip:
            return Response({'detail': 'Trip not found.'}, status=status.HTTP_404_NOT_FOUND)

        days = {}
        for p in JournalPoint.objects.filter(user=request.user, trip=trip):
            here = (float(p.latitude), float(p.longitude))
            stops = days.setdefault(p.day, [])
            last = stops[-1] if stops else None
            if last and km(last['point'], here) < SAME_PLACE_KM:
                last['until'] = p.at
                if not last['place'] and p.place:
                    last['place'] = p.place
                continue
            stops.append({'point': here, 'place': p.place, 'country': p.country, 'from': p.at, 'until': p.at})

        out, total = [], 0.0
        prev = None
        for day in sorted(days):
            stops = days[day]
            distance = 0.0
            for s in stops:
                if prev:
                    distance += km(prev, s['point'])
                prev = s['point']
            total += distance
            out.append({
                'date': str(day),
                'km': round(distance, 1),
                'stops': [
                    {'place': s['place'], 'country': s['country'], 'latitude': s['point'][0],
                     'longitude': s['point'][1], 'from': s['from'].isoformat(), 'until': s['until'].isoformat()}
                    for s in stops
                ],
            })
        return Response({'trip': trip.id, 'days': out, 'km': round(total, 1)})

    def delete(self, request):
        """Forget the journal for a trip."""
        trip_id = request.query_params.get('trip')
        JournalPoint.objects.filter(user=request.user, trip_id=trip_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
