from datetime import date

from django.db.models import F
from django.http import Http404
from django.shortcuts import render
from rest_framework import permissions, serializers, viewsets
from rest_framework.exceptions import ValidationError

from memories.models import Memory
from trips.access import is_circle_member
from trips.models import Trip

from .models import ShareLink


def photo_urls(request, memory, limit=12):
    urls = []
    for p in memory.photos.order_by('created_at')[:limit]:
        if p.image:
            urls.append(request.build_absolute_uri(p.image.url))
    if memory.photo and not urls:
        urls.append(request.build_absolute_uri(memory.photo.url))
    return urls


class ShareLinkSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()
    trip_title = serializers.CharField(source='trip.title', read_only=True, default=None)

    class Meta:
        model = ShareLink
        fields = ['id', 'token', 'kind', 'trip', 'trip_title', 'year', 'url', 'views', 'active', 'created_at']
        read_only_fields = ['token', 'views', 'created_at']

    def get_url(self, obj):
        return self.context['request'].build_absolute_uri(f'/s/{obj.token}/')

    def validate(self, data):
        user = self.context['request'].user
        kind = data.get('kind') or (self.instance and self.instance.kind)
        if self.instance is None:
            if kind == 'trip':
                trip = data.get('trip')
                if not trip or not is_circle_member(trip, user):
                    raise ValidationError({'trip': 'Pick one of your trips.'})
            elif kind == 'year':
                data['year'] = data.get('year') or date.today().year
                data['trip'] = None
        return data


class ShareLinkViewSet(viewsets.ModelViewSet):
    """Your share links. POST {kind: 'trip', trip} or {kind: 'year', year}.
    PATCH {active: false} turns one off."""

    serializer_class = ShareLinkSerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = None
    http_method_names = ['get', 'post', 'patch', 'delete']

    def get_queryset(self):
        qs = ShareLink.objects.filter(created_by=self.request.user).select_related('trip')
        trip = self.request.query_params.get('trip')
        if trip:
            qs = qs.filter(trip_id=trip)
        return qs

    def perform_create(self, serializer):
        data = serializer.validated_data
        existing = ShareLink.objects.filter(
            created_by=self.request.user, kind=data['kind'], trip=data.get('trip'),
            year=data.get('year') if data['kind'] == 'year' else None, active=True,
        ).first()
        if existing:
            serializer.instance = existing
            return
        serializer.save(created_by=self.request.user)


def public_page(request, token):
    """The page family sees. No login, not listed anywhere, no index."""
    link = ShareLink.objects.filter(token=token, active=True).select_related('trip', 'created_by').first()
    if not link:
        raise Http404
    ShareLink.objects.filter(id=link.id).update(views=F('views') + 1)

    sharer = getattr(getattr(link.created_by, 'profile', None), 'display_name', '') or link.created_by.username
    if link.kind == 'trip':
        trip = link.trip
        memories = Memory.objects.filter(trip=trip).prefetch_related('photos').order_by('memory_date', 'id')
        title = trip.title
        subtitle = trip.destination_name
        dates = trip.start_date.strftime('%b %-d') + (
            f' – {trip.end_date.strftime("%b %-d, %Y")}' if trip.end_date else trip.start_date.strftime(', %Y')
        )
    else:
        memories = Memory.objects.filter(created_by=link.created_by, memory_date__year=link.year).prefetch_related(
            'photos').order_by('memory_date', 'id')
        title = f'{sharer}’s {link.year}'
        subtitle = ''
        dates = str(link.year)

    items = []
    for m in memories[:200]:
        items.append({
            'title': m.title, 'story': m.description, 'date': m.memory_date,
            'place': m.location_name, 'photos': photo_urls(request, m),
        })
    cover = next((i['photos'][0] for i in items if i['photos']), None)
    places = sorted({i['place'].split(',')[0] for i in items if i['place']})

    response = render(request, 'sharing/page.html', {
        'title': title, 'subtitle': subtitle, 'dates': dates, 'sharer': sharer, 'items': items,
        'cover': cover, 'count': len(items), 'places': places[:12],
    })
    response['X-Robots-Tag'] = 'noindex, nofollow'
    response['Referrer-Policy'] = 'no-referrer'
    return response
