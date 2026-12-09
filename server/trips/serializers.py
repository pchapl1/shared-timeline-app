from rest_framework import serializers

from django.contrib.auth.models import User

from .access import can_see_trip
from .models import (
    Trip,
    TripAttendee,
    TripBooking,
    TripBringItem,
    TripBringSlot,
    TripIdea,
    TripIdeaComment,
    TripNote,
    TripPet,
    TripPhoto,
    TripPoll,
    TripPollOption,
)


class TripPreviewPhotoSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    image = serializers.SerializerMethodField()

    def get_image(self, obj):
        request = self.context.get('request')

        # A MemoryPhoto has .image; a memory with a single photo has .photo.
        image = getattr(obj, 'image', None) or getattr(obj, 'photo', None)
        if not image:
            return None

        image_url = image.url

        if request:
            return request.build_absolute_uri(image_url)

        return image_url


def _abs(request, field):
    if not field:
        return None
    return request.build_absolute_uri(field.url) if request else field.url


class TripPetSerializer(serializers.ModelSerializer):
    class Meta:
        model = TripPet
        fields = ['id', 'trip', 'name', 'species', 'details', 'photo', 'order']

    def validate_trip(self, trip):
        return _require_trip_member(trip, self.context['request'].user)

    def to_representation(self, obj):
        data = super().to_representation(obj)
        data['photo'] = _abs(self.context.get('request'), obj.photo)
        return data


class TripPhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = TripPhoto
        fields = ['id', 'trip', 'image', 'uploaded_by', 'created_at']
        read_only_fields = ['uploaded_by', 'created_at']

    def validate_trip(self, trip):
        return _require_trip_member(trip, self.context['request'].user)

    def to_representation(self, obj):
        data = super().to_representation(obj)
        data['image'] = _abs(self.context.get('request'), obj.image)
        return data


class TripNoteSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    edited_by_username = serializers.CharField(source='edited_by.username', read_only=True, default=None)

    class Meta:
        model = TripNote
        fields = ['id', 'trip', 'user', 'username', 'text', 'edited_by', 'edited_by_username',
                  'created_at', 'updated_at']
        read_only_fields = ['user', 'edited_by', 'created_at', 'updated_at']

    def validate_trip(self, trip):
        return _require_trip_member(trip, self.context['request'].user)

    def validate_text(self, text):
        text = text.strip()
        if not text:
            raise serializers.ValidationError('Write something first.')
        return text


class TripSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(
        source='created_by.username',
        read_only=True
    )

    memory_count = serializers.SerializerMethodField()
    preview_photos = serializers.SerializerMethodField()
    attendees = serializers.SerializerMethodField()
    my_rsvp = serializers.SerializerMethodField()
    is_host = serializers.SerializerMethodField()
    is_guest = serializers.SerializerMethodField()
    pets = serializers.SerializerMethodField()
    sit_photos = serializers.SerializerMethodField()

    # Circle members to invite when creating a gathering.
    invite_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False
    )

    class Meta:
        model = Trip
        fields = [
            'id',
            'kind',
            'arrival_time',
            'departure_time',
            'pet_parent_name',
            'sit_link',
            'sit_status',
            'pets',
            'sit_photos',
            'start_time',
            'address',
            'attendees',
            'my_rsvp',
            'is_host',
            'is_guest',
            'invite_ids',
            'circle',
            'title',
            'description',
            'start_date',
            'end_date',
            'destination_name',
            'latitude',
            'longitude',
            'created_by',
            'created_by_username',
            'created_at',
            'updated_at',
            'memory_count',
            'preview_photos',
        ]

        read_only_fields = [
            'created_by',
            'created_at',
            'updated_at',
            'memory_count',
            'preview_photos',
        ]

    def validate_circle(self, circle):
        request = self.context['request']

        is_member = circle.members.filter(
            user=request.user
        ).exists()

        if not is_member:
            raise serializers.ValidationError(
                'You are not a member of this circle.'
            )

        return circle

    def validate(self, attrs):
        kind = attrs.get('kind') or (self.instance.kind if self.instance else 'trip')
        status_ = attrs.get('sit_status')
        if kind != 'housesit':
            attrs.pop('sit_status', None)
        elif not self.instance and not status_:
            attrs['sit_status'] = 'confirmed'
        start = attrs.get('start_date', getattr(self.instance, 'start_date', None))
        end = attrs.get('end_date', getattr(self.instance, 'end_date', None))
        if start and end and end < start:
            raise serializers.ValidationError({'end_date': 'Leaving can’t be before arriving.'})
        return attrs

    def get_pets(self, obj):
        if obj.kind != 'housesit':
            return []
        return TripPetSerializer(obj.pets.all(), many=True, context=self.context).data

    def get_sit_photos(self, obj):
        if obj.kind != 'housesit':
            return []
        return TripPhotoSerializer(obj.photos.all(), many=True, context=self.context).data

    def get_memory_count(self, obj):
        return obj.memories.count()

    def _me(self):
        request = self.context.get('request')
        return request.user if request else None

    def get_attendees(self, obj):
        return [
            {
                'user': a.user_id,
                'username': a.user.username,
                'role': a.role,
                'rsvp': a.rsvp or None,
            }
            for a in obj.attendees.select_related('user')
        ]

    def get_my_rsvp(self, obj):
        me = self._me()
        attendee = obj.attendees.filter(user=me).first() if me else None
        return (attendee.rsvp or None) if attendee else None

    def get_is_host(self, obj):
        me = self._me()
        return bool(me and obj.created_by_id == me.id)

    def get_is_guest(self, obj):
        me = self._me()
        return bool(me and obj.attendees.filter(user=me, role='guest').exists())

    def validate_invite_ids(self, ids):
        # Anyone you share a circle with can be invited. People outside the
        # trip's circle join as guests and see only this plan.
        request = self.context.get('request')
        me = request.user if request else None
        if not me:
            return []
        known = set(
            User.objects.filter(
                id__in=ids,
                circle_memberships__circle__members__user=me,
            ).values_list('id', flat=True)
        )
        if set(ids) - known - {me.id}:
            raise serializers.ValidationError('You can only invite people you share a circle with.')
        return ids

    DEFAULT_SLOTS = [('Mains', 1), ('Sides', 4), ('Dessert', 2), ('Drinks', 2)]

    def create(self, validated_data):
        invite_ids = validated_data.pop('invite_ids', [])
        trip = super().create(validated_data)

        host = trip.created_by
        if trip.kind == 'gathering' or invite_ids:
            members = set(trip.circle.members.values_list('user_id', flat=True))
            TripAttendee.objects.get_or_create(
                trip=trip, user=host, defaults={'rsvp': 'going', 'invited_by': host}
            )
            for user_id in set(invite_ids) - {host.id}:
                TripAttendee.objects.get_or_create(
                    trip=trip,
                    user_id=user_id,
                    defaults={
                        'invited_by': host,
                        'role': 'member' if user_id in members else 'guest',
                        'rsvp': '' if trip.kind == 'gathering' else 'going',
                    },
                )
        if trip.kind == 'gathering':
            for order, (name, needed) in enumerate(self.DEFAULT_SLOTS):
                TripBringSlot.objects.create(trip=trip, name=name, needed=needed, order=order)

        return trip

    def update(self, instance, validated_data):
        validated_data.pop('invite_ids', None)
        validated_data.pop('kind', None)
        return super().update(instance, validated_data)

    def get_preview_photos(self, obj):
        photos = []

        for memory in obj.memories.all():
            if memory.photos.exists():
                photos.extend(memory.photos.all()[:4])

            elif memory.photo:
                photos.append(memory)

            if len(photos) >= 4:
                break

        return TripPreviewPhotoSerializer(
            photos[:4],
            many=True,
            context=self.context
        ).data

def _require_trip_member(trip, user):
    if not can_see_trip(trip, user):
        raise serializers.ValidationError(
            'You are not a member of this trip\'s circle.'
        )
    return trip


class TripIdeaSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(
        source='created_by.username',
        read_only=True
    )

    heart_count = serializers.SerializerMethodField()
    hearted_by_me = serializers.SerializerMethodField()
    hearted_by = serializers.SerializerMethodField()
    comment_count = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()
    done_by_username = serializers.CharField(
        source='done_by.username',
        read_only=True,
        default=None
    )

    class Meta:
        model = TripIdea
        fields = [
            'id',
            'trip',
            'title',
            'category',
            'place_name',
            'note',
            'link',
            'address',
            'latitude',
            'longitude',
            'phone',
            'website',
            'any_location',
            'price_level',
            'needs_booking',
            'open_late',
            'distance_km',
            'elevation_m',
            'duration_min',
            'difficulty',
            'dogs_ok',
            'pets_along',
            'memory',
            'scheduled_date',
            'scheduled_time',
            'day_order',
            'done_at',
            'done_by',
            'done_by_username',
            'created_by',
            'created_by_username',
            'created_at',
            'heart_count',
            'hearted_by_me',
            'hearted_by',
            'comment_count',
            'can_edit',
        ]
        # Schedule and check-off have their own actions so anyone in the
        # circle can use them, while edits stay with whoever added the idea.
        read_only_fields = [
            'created_by',
            'created_at',
            'scheduled_date',
            'scheduled_time',
            'day_order',
            'done_at',
            'done_by',
            'pets_along',
            'memory',
        ]

    def validate_price_level(self, value):
        if value is not None and not 1 <= value <= 4:
            raise serializers.ValidationError('Use 1 to 4.')
        return value

    def get_hearted_by(self, obj):
        return [
            {'id': heart.user_id, 'username': heart.user.username}
            for heart in obj.hearts.select_related('user').order_by('created_at')
        ]

    def get_comment_count(self, obj):
        return obj.comments.count()

    def get_can_edit(self, obj):
        request = self.context.get('request')
        return bool(request and obj.created_by_id == request.user.id)

    def validate_trip(self, trip):
        return _require_trip_member(trip, self.context['request'].user)

    def get_heart_count(self, obj):
        return obj.hearts.count()

    def get_hearted_by_me(self, obj):
        request = self.context.get('request')
        if not request:
            return False
        return obj.hearts.filter(user=request.user).exists()


class HikedSerializer(serializers.Serializer):
    """After a hike: the pets who came and the memory it became."""
    pets = serializers.ListField(child=serializers.IntegerField(), required=False)
    memory = serializers.IntegerField(required=False, allow_null=True)


class TripBookingSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(
        source='created_by.username',
        read_only=True
    )

    class Meta:
        model = TripBooking
        fields = [
            'id',
            'trip',
            'kind',
            'title',
            'date',
            'end_date',
            'time',
            'confirmation',
            'note',
            'day_order',
            'created_by',
            'created_by_username',
            'created_at',
        ]
        read_only_fields = ['created_by', 'created_at', 'day_order']

    def validate_trip(self, trip):
        return _require_trip_member(trip, self.context['request'].user)


class TripIdeaCommentSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    is_mine = serializers.SerializerMethodField()

    class Meta:
        model = TripIdeaComment
        fields = ['id', 'idea', 'user', 'username', 'text', 'created_at', 'is_mine']
        read_only_fields = ['user', 'created_at']

    def get_is_mine(self, obj):
        request = self.context.get('request')
        return bool(request and obj.user_id == request.user.id)

    def validate_idea(self, idea):
        _require_trip_member(idea.trip, self.context['request'].user)
        return idea


class IdeaScheduleSerializer(serializers.Serializer):
    date = serializers.DateField(allow_null=True)
    time = serializers.TimeField(allow_null=True, required=False)


class ReorderItemSerializer(serializers.Serializer):
    type = serializers.ChoiceField(choices=['idea', 'booking'])
    id = serializers.IntegerField()


class ReorderSerializer(serializers.Serializer):
    items = ReorderItemSerializer(many=True)


class BringItemSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    is_mine = serializers.SerializerMethodField()

    class Meta:
        model = TripBringItem
        fields = ['id', 'slot', 'user', 'username', 'text', 'is_mine', 'created_at']
        read_only_fields = ['user', 'created_at']

    def get_is_mine(self, obj):
        request = self.context.get('request')
        return bool(request and obj.user_id == request.user.id)

    def validate_slot(self, slot):
        _require_trip_member(slot.trip, self.context['request'].user)
        return slot


class BringSlotSerializer(serializers.ModelSerializer):
    items = BringItemSerializer(many=True, read_only=True)

    class Meta:
        model = TripBringSlot
        fields = ['id', 'trip', 'name', 'needed', 'order', 'items']

    def validate_trip(self, trip):
        return _require_trip_member(trip, self.context['request'].user)

    def validate_needed(self, value):
        if not 1 <= value <= 30:
            raise serializers.ValidationError('Use 1 to 30.')
        return value


class PollSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)
    options = serializers.SerializerMethodField()
    my_vote = serializers.SerializerMethodField()
    total_votes = serializers.SerializerMethodField()
    can_close = serializers.SerializerMethodField()
    option_texts = serializers.ListField(
        child=serializers.CharField(max_length=100),
        write_only=True,
        min_length=2,
        max_length=6
    )

    class Meta:
        model = TripPoll
        fields = [
            'id', 'trip', 'question', 'created_by', 'created_by_username',
            'closed_at', 'created_at', 'options', 'my_vote', 'total_votes',
            'can_close', 'option_texts',
        ]
        read_only_fields = ['created_by', 'closed_at', 'created_at']

    def validate_trip(self, trip):
        return _require_trip_member(trip, self.context['request'].user)

    def validate_option_texts(self, texts):
        cleaned = [text.strip() for text in texts if text.strip()]
        if len(cleaned) < 2:
            raise serializers.ValidationError('A poll needs at least 2 options.')
        return cleaned

    def create(self, validated_data):
        texts = validated_data.pop('option_texts')
        poll = super().create(validated_data)
        for order, text in enumerate(texts):
            TripPollOption.objects.create(poll=poll, text=text, order=order)
        return poll

    def get_options(self, obj):
        return [
            {
                'id': option.id,
                'text': option.text,
                'votes': option.votes.count(),
                'voters': [
                    {'id': vote.user_id, 'username': vote.user.username}
                    for vote in option.votes.select_related('user')
                ],
            }
            for option in obj.options.all()
        ]

    def get_my_vote(self, obj):
        request = self.context.get('request')
        vote = obj.votes.filter(user=request.user).first() if request else None
        return vote.option_id if vote else None

    def get_total_votes(self, obj):
        return obj.votes.count()

    def get_can_close(self, obj):
        request = self.context.get('request')
        return bool(request and obj.created_by_id == request.user.id)


class RsvpSerializer(serializers.Serializer):
    rsvp = serializers.ChoiceField(choices=['going', 'maybe', 'cant'])


class InviteSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)


class VoteSerializer(serializers.Serializer):
    option = serializers.IntegerField()
