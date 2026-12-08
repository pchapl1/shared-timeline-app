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
