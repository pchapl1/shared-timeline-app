from django.contrib.auth.models import User
from django.contrib.auth import get_user_model
from rest_framework import serializers

User = get_user_model()

class UserSearchSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    photo_url = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'name', 'photo_url', 'status']

    def _profile(self, obj):
        return getattr(obj, 'profile', None)

    def get_name(self, obj):
        profile = self._profile(obj)
        return (profile and profile.display_name) or obj.get_full_name() or ''

    def get_photo_url(self, obj):
        from .me import absolute

        profile = self._profile(obj)
        request = self.context.get('request')
        return absolute(request, profile.photo) if profile and request else None

    def get_status(self, obj):
        # 'member' / 'invited' for the circle passed as ?circle=, else null.
        if obj.id in self.context.get('in_circle', ()):
            return 'member'
        if obj.id in self.context.get('invited', ()):
            return 'invited'
        return None


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'password',
        ]

    def validate_username(self, username):
        username = (username or '').strip()
        if User.objects.filter(username__iexact=username).exists():
            raise serializers.ValidationError('That username is taken.')
        return username

    def validate_email(self, email):
        email = (email or '').strip()
        if not email:
            raise serializers.ValidationError('Enter your email.')
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError('That email already has an account. Log in instead.')
        return email

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password']
        )

        return user