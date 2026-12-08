from rest_framework import serializers

from circles.models import CircleMember
from memories.models import Memory

from .models import SomedayComment, SomedayItem


class SomedayItemSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(
        source='created_by.username', read_only=True
    )
    done_by_username = serializers.CharField(
        source='done_by.username', read_only=True, default=None
    )
    heart_count = serializers.SerializerMethodField()
    hearted_by_me = serializers.SerializerMethodField()
    hearted_by = serializers.SerializerMethodField()
    comment_count = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()
    memory_title = serializers.CharField(
        source='memory.title', read_only=True, default=None
    )

    class Meta:
        model = SomedayItem
        fields = [
            'id', 'circle', 'title', 'category', 'note', 'link',
            'place_name', 'address', 'latitude', 'longitude', 'photo_url',
            'position', 'done_at', 'done_by', 'done_by_username',
            'memory', 'memory_title', 'from_trip',
            'created_by', 'created_by_username', 'created_at',
            'heart_count', 'hearted_by_me', 'hearted_by', 'comment_count',
            'can_edit',
        ]
        # Order, check-off and the memory link have their own actions so
        # anyone in the circle can use them; edits stay with the creator.
        read_only_fields = [
            'position', 'done_at', 'done_by', 'memory', 'from_trip',
            'created_by', 'created_at',
        ]

    def validate_circle(self, circle):
        user = self.context['request'].user
        if not CircleMember.objects.filter(circle=circle, user=user).exists():
            raise serializers.ValidationError('You are not in this circle.')
        if self.instance and self.instance.circle_id != circle.id:
            raise serializers.ValidationError('An item can’t move circles.')
        return circle

    def get_heart_count(self, obj):
        return len(obj.hearts.all())

    def get_hearted_by_me(self, obj):
        uid = self.context['request'].user.id
        return any(h.user_id == uid for h in obj.hearts.all())

    def get_hearted_by(self, obj):
        hearts = sorted(obj.hearts.all(), key=lambda h: h.created_at)
        return [{'id': h.user_id, 'username': h.user.username} for h in hearts]

    def get_comment_count(self, obj):
        return len(obj.comments.all())

    def get_can_edit(self, obj):
        return obj.created_by_id == self.context['request'].user.id


class SomedayCommentSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    is_mine = serializers.SerializerMethodField()

    class Meta:
        model = SomedayComment
        fields = ['id', 'item', 'user', 'username', 'text', 'created_at', 'is_mine']
        read_only_fields = ['user', 'created_at']

    def get_is_mine(self, obj):
        return obj.user_id == self.context['request'].user.id


class DoneSerializer(serializers.Serializer):
    done = serializers.BooleanField(required=False)
    memory = serializers.PrimaryKeyRelatedField(
        queryset=Memory.objects.all(), required=False, allow_null=True
    )


class ReorderSerializer(serializers.Serializer):
    circle = serializers.IntegerField()
    ids = serializers.ListField(
        child=serializers.IntegerField(), allow_empty=False, max_length=500
    )


class FromIdeaSerializer(serializers.Serializer):
    idea = serializers.IntegerField()
