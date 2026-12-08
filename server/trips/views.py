from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Trip, TripBooking, TripIdea, TripIdeaHeart
from .serializers import (
    TripBookingSerializer,
    TripIdeaSerializer,
    TripSerializer,
)


class TripViewSet(viewsets.ModelViewSet):
    serializer_class = TripSerializer

    def get_queryset(self):
        # Users can only see trips for circles they belong to.
        return Trip.objects.filter(
            circle__members__user=self.request.user
        ).distinct()

    def perform_create(self, serializer):
        # created_by should always come from the authenticated user,
        # not from frontend-submitted data.
        serializer.save(created_by=self.request.user)


class IsCreatorOrReadOnly(permissions.BasePermission):
    """Anyone in the circle can read; only the person who added it edits."""

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.created_by_id == request.user.id


class TripChildViewSet(viewsets.ModelViewSet):
    """Shared behaviour for things that belong to a trip (?trip=<id>)."""

    model = None

    def get_permissions(self):
        if self.action == 'heart':
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated(), IsCreatorOrReadOnly()]

    def get_queryset(self):
        queryset = self.model.objects.filter(
            trip__circle__members__user=self.request.user
        ).distinct()

        trip_id = self.request.query_params.get('trip')
        if trip_id:
            queryset = queryset.filter(trip_id=trip_id)

        return queryset

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class TripIdeaViewSet(TripChildViewSet):
    model = TripIdea
    serializer_class = TripIdeaSerializer

    @action(detail=True, methods=['post'])
    def heart(self, request, pk=None):
        """Toggle the current user's heart on an idea."""
        idea = self.get_object()

        existing = TripIdeaHeart.objects.filter(
            idea=idea,
            user=request.user
        )

        if existing.exists():
            existing.delete()
        else:
            TripIdeaHeart.objects.create(idea=idea, user=request.user)

        serializer = self.get_serializer(idea)
        return Response(serializer.data)


class TripBookingViewSet(TripChildViewSet):
    model = TripBooking
    serializer_class = TripBookingSerializer
