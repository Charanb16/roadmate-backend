from rest_framework import viewsets, permissions
from .models import ServiceCategory
from .serializers import ServiceCategorySerializer

class ServiceCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ServiceCategory.objects.filter(is_active=True).order_by('id')
    serializer_class = ServiceCategorySerializer
    permission_classes = [permissions.AllowAny]
