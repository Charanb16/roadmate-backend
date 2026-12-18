from rest_framework import viewsets, permissions
from .models import ServiceCategories
from .serializers import ServiceCategoriesSerializer

class ServiceCategoriesViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ServiceCategories.objects.filter(is_active=True).order_by('id')
    serializer_class = ServiceCategoriesSerializer
    permission_classes = [permissions.AllowAny]
