from django.db import models
from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Circle, CircleMember, CircleInvite


class CircleMemberSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = CircleMember
        fields = '__all__'


class CircleInviteSerializer(serializers.ModelSerializer):
    invited_by_username = serializers.CharField(
        source='invited_by.username',
        read_only=True
    )
    invited_user_username = serializers.CharField(
        source='invited_user.username',
        read_only=True
    )
    circle_name = serializers.CharField(
        source='circle.name',
        read_only=True
    )

    class Meta:
        model = CircleInvite
        fields = '__all__'
        read_only_fields = [
            'invited_by',
            'status',
            'created_at',
            'responded_at',
        ]


class CircleSerializer(serializers.ModelSerializer):
    members = CircleMemberSerializer(
        many=True,
        read_only=True
    )

    invites = CircleInviteSerializer(
        many=True,
        read_only=True
    )

    member_count = serializers.IntegerField(
        source='members.count',
        read_only=True
    )

    memory_count = serializers.IntegerField(
        source='memories.count',
        read_only=True
    )

    trip_count = serializers.IntegerField(
        source='trips.count',
        read_only=True
    )

    latest_memory = serializers.SerializerMethodField()
    people = serializers.SerializerMethodField()

    def get_latest_memory(self, circle):
        from accounts.me import memory_photo

        request = self.context.get('request')
        latest = circle.memories.order_by('-memory_date', '-id').first()
        if not latest:
            return None
        photo = None
        if request:
            with_photo = circle.memories.filter(
                models.Q(photos__isnull=False) | (models.Q(photo__isnull=False) & ~models.Q(photo=''))
            ).distinct().order_by('-memory_date', '-id').first()
            photo = memory_photo(request, with_photo) if with_photo else None
        return {'id': latest.id, 'title': latest.title, 'date': str(latest.memory_date), 'photo_url': photo}

    def get_people(self, circle):
        from accounts.me import absolute
        from accounts.models import profile_for

        request = self.context.get('request')
        out = []
        for m in circle.members.select_related('user').order_by('joined_at')[:6]:
            p = profile_for(m.user)
            out.append({
                'id': m.user_id,
                'name': p.display_name or m.user.username,
                'photo_url': absolute(request, p.photo) if request and p.photo else None,
            })
        return out

    class Meta:
        model = Circle
        fields = [
            'id',
            'name',
            'circle_type',
            'start_date',
            'avatar',
            'cover_photo',
            'members',
            'invites',
            'member_count',
            'memory_count',
            'trip_count',
            'latest_memory',
            'people',
            'is_archived',
            'created_by',
        ]
        read_only_fields = ['created_by']