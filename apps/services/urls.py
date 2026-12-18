from rest_framework.routers import DefaultRouter
from .views import ServiceCategoriesViewSet

router = DefaultRouter()
router.register(r'', ServiceCategoriesViewSet, basename='service')

urlpatterns = router.urls
