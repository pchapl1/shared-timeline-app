from datetime import date as date_cls, timedelta

from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from memories.models import Memory
from trips.access import visible_trips

from . import rules
from .models import Passport, Residence, Stay
from .serializers import CheckinSerializer, PassportSerializer, ResidenceSerializer, StaySerializer


class OwnedViewSet(viewsets.ModelViewSet):
    pagination_class = None

    def get_queryset(self):
        return self.queryset.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class PassportViewSet(OwnedViewSet):
    queryset = Passport.objects.all()
    serializer_class = PassportSerializer


class ResidenceViewSet(OwnedViewSet):
    queryset = Residence.objects.all()
    serializer_class = ResidenceSerializer


class StayViewSet(OwnedViewSet):
    queryset = Stay.objects.all()
    serializer_class = StaySerializer

    @action(detail=False, methods=['post'])
    def checkin(self, request):
        """Location says you're in `country` on `date`. Extend or start a stay.

        Called several times a day. A day in two countries (a travel day)
        ends up in both stays, which is how Schengen counts it.
        """
        s = CheckinSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        country, day = s.validated_data['country'], s.validated_data['date']

        covering = Stay.objects.filter(
            user=request.user, country=country, entered__lte=day, left__gte=day,
        ).first()
        if covering:
            return Response(StaySerializer(covering).data)

        recent = Stay.objects.filter(
            user=request.user, country=country,
            left=day - timedelta(days=1),
        ).first()
        if recent:
            recent.left = day
            # More than one day there, so it wasn't just a layover.
            recent.transit = None if not recent.transit else False
            recent.save(update_fields=['left', 'transit', 'updated_at'])
            return Response(StaySerializer(recent).data)

        stay = Stay.objects.create(
            user=request.user, country=country, entered=day, left=day, source='location',
        )
        return Response(StaySerializer(stay).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'])
    def candidates(self, request):
        """Trips and memories with a place, to turn into stays.

        The phone works out each one's country (Apple's geocoder is free
        and on-device), so this only sends dates and coordinates.
        """
        since = date_cls.today() - timedelta(days=400)
        trips = (
            visible_trips(request.user)
            .filter(kind='trip', start_date__gte=since, latitude__isnull=False)
            .distinct()
        )
        memories = Memory.objects.filter(
            Q(created_by=request.user) | Q(trip__in=trips),
            memory_date__gte=since, latitude__isnull=False,
        ).distinct()[:500]
        return Response({
            'trips': [
                {
                    'id': t.id, 'title': t.title, 'place': t.destination_name,
                    'start': t.start_date, 'end': t.end_date or t.start_date,
                    'latitude': float(t.latitude), 'longitude': float(t.longitude),
                }
                for t in trips
            ],
            'memories': [
                {
                    'id': m.id, 'title': m.title, 'place': m.location_name,
                    'date': m.memory_date,
                    'latitude': float(m.latitude), 'longitude': float(m.longitude),
                    'trip': m.trip_id,
                }
                for m in memories
            ],
        })


class VisaRulesView(APIView):
    """GET /api/visa-rules/?to=IN,FR[&passport=US,IE]"""

    def get(self, request):
        to = [c.strip().upper() for c in request.query_params.get('to', '').split(',') if c.strip()]
        if not to or len(to) > 30:
            return Response({'detail': 'Give 1 to 30 countries in ?to='}, status=status.HTTP_400_BAD_REQUEST)
        passports = [c.strip().upper() for c in request.query_params.get('passport', '').split(',') if c.strip()]
        if not passports:
            passports = list(Passport.objects.filter(user=request.user).values_list('country', flat=True))
        if not passports:
            return Response({'passports': [], 'rules': [], 'source': rules.source()})
        return Response({
            'passports': passports,
            'rules': [rules.rule_for(passports, c) for c in to],
            'source': rules.source(),
        })


class PlacesBeenView(APIView):
    """GET /api/places-been/?scope=all|me|<circle id>

    Countries and places from memories with a location. "me" also counts
    your own Visas & days stays, which nobody else ever sees.
    """

    def get(self, request):
        from datetime import timedelta as td

        scope = request.query_params.get('scope', 'all')
        user = request.user
        from memories.access import visible_memories
        memories = visible_memories(user)
        if scope == 'me':
            memories = memories.filter(created_by=user)
        elif scope != 'all':
            if not scope.isdigit():
                return Response({'detail': 'scope must be all, me or a circle id'}, status=status.HTTP_400_BAD_REQUEST)
            memories = memories.filter(circle_id=int(scope))
        memories = memories.exclude(country_code='').distinct()

        countries = {}

        def entry(code):
            return countries.setdefault(code, {'code': code, 'memories': 0, 'days': 0, 'first': None, 'last': None})

        places = set()
        for code, d, lat, lng in memories.values_list('country_code', 'memory_date', 'latitude', 'longitude'):
            e = entry(code)
            e['memories'] += 1
            e['first'] = d if e['first'] is None or d < e['first'] else e['first']
            e['last'] = d if e['last'] is None or d > e['last'] else e['last']
            places.add((round(float(lat), 1), round(float(lng), 1)))

        if scope == 'me':
            for s in Stay.objects.filter(user=user).exclude(transit=True):
                e = entry(s.country)
                e['days'] += (s.left - s.entered).days + 1
                e['first'] = s.entered if e['first'] is None or s.entered < e['first'] else e['first']
                e['last'] = s.left if e['last'] is None or s.left > e['last'] else e['last']

        rows = sorted(countries.values(), key=lambda e: (-(e['memories'] + e['days']), e['code']))
        newest = max(rows, key=lambda e: e['first'], default=None)
        return Response({
            'scope': scope,
            'countries': rows,
            'country_count': len(rows),
            'place_count': len(places),
            'world_share': round(len(rows) / 195 * 100),
            'newest': {'code': newest['code'], 'date': newest['first']} if newest else None,
        })
