from rest_framework.routers import DefaultRouter
from .views import AssistanceRequestViewSet

router = DefaultRouter()
router.register(r'', AssistanceRequestViewSet, basename='assistance')

urlpatterns = router.urls
