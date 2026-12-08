from django.db import transaction
from django.db.models import Count, F, Max
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from circles.models import CircleMember
from trips.access import visible_trips
from trips.models import TripIdea

from .models import SomedayComment, SomedayHeart, SomedayItem
from .serializers import (
    DoneSerializer,
    FromIdeaSerializer,
    ReorderSerializer,
    SomedayCommentSerializer,
    SomedayItemSerializer,
)


def my_circle_ids(user):
    return CircleMember.objects.filter(user=user).values_list(
        'circle_id', flat=True
    )


def _require_member(user, circle_id):
    if not CircleMember.objects.filter(circle_id=circle_id, user=user).exists():
        raise PermissionDenied('You are not in this circle.')


def ordered(queryset):
    """Hand-made order where someone dragged, then most hearts, newest."""
    return queryset.annotate(n_hearts=Count('hearts')).order_by(
        F('position').asc(nulls_last=True), '-n_hearts', '-created_at'
    )


class IsCreatorOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.created_by_id == request.user.id


class SomedayItemViewSet(viewsets.ModelViewSet):
    """GET /api/someday/?circle=<id> (no circle: every circle you're in)."""

    serializer_class = SomedayItemSerializer
    pagination_class = None
    shared_actions = ('heart', 'done', 'reorder', 'sort_by_hearts', 'from_idea')

    def get_permissions(self):
        if self.action in self.shared_actions:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated(), IsCreatorOrReadOnly()]

    def get_queryset(self):
        qs = SomedayItem.objects.filter(
            circle_id__in=my_circle_ids(self.request.user)
        ).select_related('created_by', 'done_by', 'memory').prefetch_related(
            'hearts__user', 'comments'
        )
        circle = self.request.query_params.get('circle')
        if circle:
            qs = qs.filter(circle_id=circle)
        return ordered(qs)

    def perform_create(self, serializer):
        circle = serializer.validated_data['circle']
        # Once the list has a hand-made order, new things join at the end.
        last = SomedayItem.objects.filter(
            circle=circle, position__isnull=False
        ).aggregate(m=Max('position'))['m']
        serializer.save(
            created_by=self.request.user,
            position=None if last is None else last + 1,
        )

    @action(detail=True, methods=['post'])
    def heart(self, request, pk=None):
        item = self.get_object()
        existing = SomedayHeart.objects.filter(item=item, user=request.user)
        if existing.exists():
            existing.delete()
        else:
            SomedayHeart.objects.create(item=item, user=request.user)
        return Response(self.get_serializer(self.get_object()).data)

    @action(detail=True, methods=['post'])
    def done(self, request, pk=None):
        """Tick off (or un-tick). Pass memory=<id> to link the memory made
        from it; it can be sent again later to link one."""
        item = self.get_object()
        data = DoneSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        fields = []

        done = data.validated_data.get('done')
        if done is None and 'memory' not in data.validated_data:
            done = not item.done_at
        if done is True and not item.done_at:
            item.done_at, item.done_by = timezone.now(), request.user
            fields += ['done_at', 'done_by']
        elif done is False and item.done_at:
            item.done_at = item.done_by = None
            item.memory = None
            fields += ['done_at', 'done_by', 'memory']

        if 'memory' in data.validated_data:
            memory = data.validated_data['memory']
            if memory and memory.circle_id != item.circle_id:
                raise ValidationError({'memory': 'That memory is in another circle.'})
            item.memory = memory
            if memory and not item.done_at:
                item.done_at, item.done_by = timezone.now(), request.user
                fields += ['done_at', 'done_by']
            fields.append('memory')

        if fields:
            item.save(update_fields=list(set(fields)))
        return Response(self.get_serializer(self.get_object()).data)

    @action(detail=False, methods=['post'])
    def reorder(self, request):
        """Save the order someone dragged. The whole circle sees it."""
        data = ReorderSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        circle_id = data.validated_data['circle']
        _require_member(request.user, circle_id)
        ids = data.validated_data['ids']

        items = SomedayItem.objects.filter(circle_id=circle_id)
        if items.filter(id__in=ids).count() != len(set(ids)):
            return Response(
                {'detail': 'Some items aren’t in this circle.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        with transaction.atomic():
            for position, item_id in enumerate(ids):
                items.filter(id=item_id).update(position=position)
            # Anything not in the list keeps its place after these.
            rest = ordered(items.exclude(id__in=ids))
            for offset, item in enumerate(rest, start=len(ids)):
                items.filter(id=item.id).update(position=offset)
        return Response({'ok': True})

    @action(detail=False, methods=['post'], url_path='sort-by-hearts')
    def sort_by_hearts(self, request):
        circle_id = request.data.get('circle')
        if not circle_id:
            raise ValidationError({'circle': 'Required.'})
        _require_member(request.user, circle_id)
        SomedayItem.objects.filter(circle_id=circle_id).update(position=None)
        return Response({'ok': True})

    @action(detail=False, methods=['post'], url_path='from-idea')
    def from_idea(self, request):
        """Move a trip idea to the circle's list ("Next time")."""
        data = FromIdeaSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        idea = TripIdea.objects.filter(
            id=data.validated_data['idea'],
            trip__in=visible_trips(request.user),
        ).select_related('trip').first()
        if not idea:
            raise ValidationError({'idea': 'Not found.'})
        trip = idea.trip
        _require_member(request.user, trip.circle_id)

        existing = SomedayItem.objects.filter(
            circle_id=trip.circle_id, from_trip=trip, title=idea.title
        ).first()
        if existing:
            return Response(self.get_serializer(existing).data)

        category = idea.category if idea.category in dict(
            SomedayItem.CATEGORY_CHOICES
        ) else 'other'
        item = SomedayItem.objects.create(
            circle_id=trip.circle_id, title=idea.title, category=category,
            note=idea.note, link=idea.link, place_name=idea.place_name,
            address=idea.address, latitude=idea.latitude,
            longitude=idea.longitude, from_trip=trip, created_by=request.user,
        )
        for heart in idea.hearts.all():
            SomedayHeart.objects.get_or_create(item=item, user=heart.user)
        return Response(
            self.get_serializer(self.get_queryset().get(id=item.id)).data,
            status=status.HTTP_201_CREATED,
        )


class IsAuthorOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.user_id == request.user.id


class SomedayCommentViewSet(viewsets.ModelViewSet):
    """GET /api/someday-comments/?item=<id>"""

    serializer_class = SomedayCommentSerializer
    pagination_class = None
    permission_classes = [permissions.IsAuthenticated, IsAuthorOrReadOnly]
    http_method_names = ['get', 'post', 'delete']

    def get_queryset(self):
        qs = SomedayComment.objects.filter(
            item__circle_id__in=my_circle_ids(self.request.user)
        ).select_related('user')
        item = self.request.query_params.get('item')
        if item:
            qs = qs.filter(item_id=item)
        return qs

    def perform_create(self, serializer):
        item = serializer.validated_data['item']
        _require_member(self.request.user, item.circle_id)
        serializer.save(user=self.request.user)
