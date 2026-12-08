from django.contrib.auth.models import User
from django.db import models


class Profile(models.Model):
    """What your circles see about you, plus your own app settings."""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    display_name = models.CharField(max_length=60, blank=True)
    photo = models.ImageField(upload_to='profiles/', null=True, blank=True)
    bio = models.CharField(max_length=160, blank=True)
    home_city = models.CharField(max_length=80, blank=True)
    # The banner on the Me tab. Empty means "my newest photo".
    cover_memory = models.ForeignKey(
        'memories.Memory', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='+'
    )
    # Which moments to be told about, for push notifications.
    notifications = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return self.display_name or self.user.username


def profile_for(user):
    profile, _ = Profile.objects.get_or_create(user=user)
    return profile
