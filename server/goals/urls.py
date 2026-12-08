from rest_framework.routers import DefaultRouter

from .views import SomedayCommentViewSet, SomedayItemViewSet

router = DefaultRouter()
router.register(r'someday', SomedayItemViewSet, basename='someday')
router.register(r'someday-comments', SomedayCommentViewSet, basename='someday-comment')

urlpatterns = router.urls
