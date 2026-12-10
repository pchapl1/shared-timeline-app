from rest_framework.routers import DefaultRouter
from django.urls import path

from .uploads import PresignUploadsView
from .views import MemoryViewSet

router = DefaultRouter()
router.register(r'memories', MemoryViewSet, basename='memory')

urlpatterns = [
    path('uploads/presign/', PresignUploadsView.as_view(), name='presign-uploads'),
] + router.urls