import re
from datetime import timedelta

from rest_framework import serializers

from .models import Passport, Residence, Stay

CODE = re.compile(r'^[A-Za-z]{2}$')


def clean_country(value):
    if not CODE.match(value or ''):
        raise serializers.ValidationError('Use a two-letter country code.')
    return value.upper()


class PassportSerializer(serializers.ModelSerializer):
    class Meta:
        model = Passport
        fields = ['id', 'country', 'expires', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate_country(self, value):
        value = clean_country(value)
        user = self.context['request'].user
        qs = Passport.objects.filter(user=user, country=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('You already added this passport.')
        return value


class ResidenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Residence
        fields = ['id', 'country', 'label', 'starts', 'ends', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate_country(self, value):
        return clean_country(value)


class StaySerializer(serializers.ModelSerializer):
    days = serializers.SerializerMethodField()

    class Meta:
        model = Stay
        fields = ['id', 'country', 'entered', 'left', 'source', 'note', 'transit', 'days', 'created_at', 'updated_at']
        read_only_fields = ['id', 'days', 'created_at', 'updated_at']

    def get_days(self, obj):
        return (obj.left - obj.entered).days + 1

    def validate_country(self, value):
        return clean_country(value)

    def validate(self, attrs):
        entered = attrs.get('entered', getattr(self.instance, 'entered', None))
        left = attrs.get('left', getattr(self.instance, 'left', None))
        if entered and left and left < entered:
            raise serializers.ValidationError({'left': 'The day you left can’t be before the day you arrived.'})
        if entered and left and (left - entered) > timedelta(days=3660):
            raise serializers.ValidationError({'left': 'That stay is longer than ten years.'})
        return attrs


class CheckinSerializer(serializers.Serializer):
    country = serializers.CharField()
    date = serializers.DateField()

    def validate_country(self, value):
        return clean_country(value)
