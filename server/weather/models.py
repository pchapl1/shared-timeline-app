from django.db import models


class WeatherCache(models.Model):
    """One WeatherKit answer, shared by everyone who asks about the same
    place (rounded to about 1 km) and days. Forecasts expire after an hour;
    past weather never changes."""
    key = models.CharField(max_length=200, unique=True)
    data = models.JSONField(null=True)
    fetched_at = models.DateTimeField()


class MemoryWeather(models.Model):
    """The weather a memory had: filled in the first time anyone opens it."""
    memory = models.OneToOneField('memories.Memory', on_delete=models.CASCADE, related_name='weather')
    # Daily summary in °C: {code, hi, lo, precip_mm}; null when Apple has none.
    data = models.JSONField(null=True)
    # The memory's date and place when this was looked up, so edits refresh it.
    for_date = models.DateField()
    for_place = models.CharField(max_length=40)
    fetched_at = models.DateTimeField(auto_now=True)


class PlanWeather(models.Model):
    """Weather settings of a plan: whether a gathering is outdoors, and its
    rain plan."""
    trip = models.OneToOneField('trips.Trip', on_delete=models.CASCADE, related_name='weather_settings')
    outdoors = models.BooleanField(default=False)
    rain_plan = models.CharField(max_length=300, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
