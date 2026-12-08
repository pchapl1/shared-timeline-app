from rest_framework.routers import DefaultRouter

from .views import ShareLinkViewSet

router = DefaultRouter()
router.register(r'share-links', ShareLinkViewSet, basename='share-link')

urlpatterns = router.urls
