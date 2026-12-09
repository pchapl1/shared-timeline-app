"""Your own account: profile, your year in numbers, a download of
everything you added, and deleting your account."""

from collections import Counter
from datetime import date

from django.db import transaction
from django.db.models import Q
from rest_framework import permissions, serializers, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from circles.models import Circle, CircleMember
from memories.models import Memory, MemoryComment
from trips.models import Trip

from .models import Profile, profile_for

NOTIFICATION_KEYS = ['new_memories', 'replies', 'trip_countdown', 'on_this_day', 'invites', 'nearby', 'weather']
NOTIFICATION_DEFAULTS = {key: key != 'nearby' for key in NOTIFICATION_KEYS} | {'muted_circles': []}


def absolute(request, field):
    if not field:
        return None
    return request.build_absolute_uri(field.url)


def memory_photo(request, memory):
    first = memory.photos.order_by('created_at').first()
    if first and first.image:
        return absolute(request, first.image)
    return absolute(request, memory.photo) if memory.photo else None


def my_memories(user):
    return Memory.objects.filter(created_by=user)


def visible_memories(user):
    from memories.access import visible_memories as shared
    return shared(user)


class ProfileSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source='user.id', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    joined = serializers.DateTimeField(source='user.date_joined', read_only=True)
    photo_url = serializers.SerializerMethodField()
    cover_photo = serializers.SerializerMethodField()
    circle_count = serializers.SerializerMethodField()
    remove_photo = serializers.BooleanField(write_only=True, required=False)

    class Meta:
        model = Profile
        fields = [
            'id', 'username', 'display_name', 'bio', 'home_city', 'photo', 'photo_url',
            'remove_photo', 'cover_memory', 'cover_photo', 'notifications',
            'joined', 'circle_count',
        ]
        extra_kwargs = {'photo': {'write_only': True, 'required': False}}

    def get_photo_url(self, obj):
        return absolute(self.context['request'], obj.photo)

    def get_cover_photo(self, obj):
        request = self.context['request']
        memory = obj.cover_memory
        if memory is None:
            # Newest memory with a photo, in any of your circles.
            for candidate in visible_memories(obj.user).order_by('-memory_date', '-id')[:30]:
                url = memory_photo(request, candidate)
                if url:
                    return url
            return None
        return memory_photo(request, memory)

    def get_circle_count(self, obj):
        return CircleMember.objects.filter(user=obj.user).count()

    def to_representation(self, obj):
        data = super().to_representation(obj)
        data['notifications'] = NOTIFICATION_DEFAULTS | (obj.notifications or {})
        return data

    def validate_cover_memory(self, memory):
        user = self.context['request'].user
        if memory and not visible_memories(user).filter(id=memory.id).exists():
            raise serializers.ValidationError('Not one of your memories.')
        return memory

    def validate_notifications(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError('Expected an object.')
        clean = {k: bool(v) for k, v in value.items() if k in NOTIFICATION_KEYS}
        muted = value.get('muted_circles')
        if muted is not None:
            if not isinstance(muted, list):
                raise serializers.ValidationError('muted_circles must be a list.')
            clean['muted_circles'] = [int(c) for c in muted]
        current = self.instance.notifications if self.instance else {}
        return (current or {}) | clean

    def update(self, instance, validated):
        if validated.pop('remove_photo', False):
            instance.photo.delete(save=False)
            instance.photo = None
        return super().update(instance, validated)


class MeView(APIView):
    """GET/PATCH /api/me/ · DELETE /api/me/ with {"confirm": "<username>"}."""

    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get(self, request):
        return Response(ProfileSerializer(profile_for(request.user), context={'request': request}).data)

    def patch(self, request):
        serializer = ProfileSerializer(
            profile_for(request.user), data=request.data, partial=True, context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request):
        user = request.user
        if request.data.get('confirm') != user.username:
            return Response(
                {'detail': 'Type your username to confirm.'}, status=status.HTTP_400_BAD_REQUEST
            )
        delete_account(user)
        return Response(status=status.HTTP_204_NO_CONTENT)


def delete_account(user):
    """Deletes the account and everything the person added. Circles and plans
    they started that other people are still in are handed over to another
    member, so nobody else loses their memories."""
    with transaction.atomic():
        for circle in Circle.objects.filter(created_by=user):
            heir = (
                CircleMember.objects.filter(circle=circle).exclude(user=user)
                .order_by('joined_at').first()
            )
            if heir:
                circle.created_by = heir.user
                circle.save(update_fields=['created_by'])
                if heir.role == 'member':
                    heir.role = 'owner'
                    heir.save(update_fields=['role'])

        for trip in Trip.objects.filter(created_by=user).select_related('circle'):
            heir = CircleMember.objects.filter(circle=trip.circle).exclude(user=user).order_by('id').first()
            if heir:
                trip.created_by = heir.user
                trip.save(update_fields=['created_by'])

        for memory in my_memories(user):
            for photo in memory.photos.all():
                photo.image.delete(save=False)
            if memory.photo:
                memory.photo.delete(save=False)
        profile = Profile.objects.filter(user=user).first()
        if profile and profile.photo:
            profile.photo.delete(save=False)

        user.delete()


class YearView(APIView):
    """GET /api/me/year/?year=2026 · your year across all your circles."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            year = int(request.query_params.get('year') or date.today().year)
        except ValueError:
            year = date.today().year
        user = request.user

        memories = list(
            visible_memories(user).filter(memory_date__year=year)
            .prefetch_related('photos').order_by('-memory_date')
        )
        trips = list(
            Trip.objects.filter(
                Q(circle__members__user=user) | Q(attendees__user=user),
                kind='trip', start_date__year=year,
            ).distinct()
        )

        countries = Counter(m.country_code for m in memories if m.country_code)
        try:
            from travel.models import Stay
            for stay in Stay.objects.filter(user=user, entered__year=year).exclude(transit=True):
                countries.setdefault(stay.country, 0)
        except Exception:  # travel app missing in some setups
            pass

        earlier = set(
            visible_memories(user).filter(memory_date__year__lt=year)
            .exclude(country_code='').values_list('country_code', flat=True)
        )
        places = Counter(m.location_name.split(',')[0].strip() for m in memories if m.location_name)
        most_visited = places.most_common(1)[0] if places else None

        def trip_days(trip):
            end = trip.end_date or trip.start_date
            return (end - trip.start_date).days + 1

        longest = max(trips, key=trip_days) if trips else None

        photos = []
        for memory in memories:
            url = memory_photo(request, memory)
            if url:
                photos.append({'memory': memory.id, 'circle': memory.circle_id, 'url': url})
            if len(photos) >= 12:
                break

        months = Counter(m.memory_date.month for m in memories)

        from trips.access import visible_trips
        from trips.hikes import hike_stats
        from trips.models import TripIdea
        # Your hikes, plus any ticked off by your partner (couple circles).
        hikes = hike_stats(TripIdea.objects.filter(
            Q(done_by=user) | Q(trip__circle__circle_type='couple'),
            trip__in=visible_trips(user), done_at__year=year,
        ))

        return Response({
            'year': year,
            'memories': len(memories),
            'trips': len(trips),
            'countries': sorted(countries),
            'country_count': len(countries),
            'new_countries': sorted(set(countries) - earlier),
            'places': len(places),
            'most_visited': {'name': most_visited[0], 'memories': most_visited[1]} if most_visited else None,
            'longest_trip': {'id': longest.id, 'title': longest.title, 'days': trip_days(longest)} if longest else None,
            'busiest_month': months.most_common(1)[0][0] if months else None,
            'photos': photos,
            'hikes': hikes,
        })


class ExportView(APIView):
    """GET /api/me/export/ · everything you added, as one JSON file with
    links to your photos (the links work for a few days)."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        profile = profile_for(user)
        out = {
            'exported': date.today().isoformat(),
            'account': {
                'username': user.username,
                'email': user.email,
                'display_name': profile.display_name,
                'bio': profile.bio,
                'home_city': profile.home_city,
                'photo': absolute(request, profile.photo),
                'joined': user.date_joined.isoformat(),
            },
            'memories': [],
            'comments': [
                {'memory': c.memory_id, 'text': c.content, 'at': c.created_at.isoformat()}
                for c in MemoryComment.objects.filter(user=user)
            ],
            'plans': [
                {'title': t.title, 'kind': t.kind, 'start': str(t.start_date),
                 'end': str(t.end_date) if t.end_date else None, 'destination': t.destination_name}
                for t in Trip.objects.filter(created_by=user)
            ],
        }
        for m in my_memories(user).prefetch_related('photos').select_related('circle'):
            out['memories'].append({
                'circle': m.circle.name,
                'title': m.title,
                'story': m.description,
                'date': str(m.memory_date),
                'place': m.location_name,
                'latitude': str(m.latitude) if m.latitude is not None else None,
                'longitude': str(m.longitude) if m.longitude is not None else None,
                'photos': [absolute(request, p.image) for p in m.photos.all() if p.image]
                + ([absolute(request, m.photo)] if m.photo else []),
            })
        try:
            from travel.models import Passport, Stay
            out['passports'] = [{'country': p.country, 'expires': str(p.expires) if p.expires else None}
                                for p in Passport.objects.filter(user=user)]
            out['stays'] = [{'country': s.country, 'entered': str(s.entered), 'left': str(s.left)}
                            for s in Stay.objects.filter(user=user)]
        except Exception:
            pass
        try:
            from goals.models import SomedayItem
            out['one_day'] = [{'title': i.title, 'note': i.note, 'place': i.place_name,
                               'done': i.done_at.isoformat() if i.done_at else None}
                              for i in SomedayItem.objects.filter(created_by=user)]
        except Exception:
            pass
        return Response(out)
