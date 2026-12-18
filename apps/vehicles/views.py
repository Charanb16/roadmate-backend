from rest_framework import viewsets, permissions
from .models import Vehicle
from .serializers import VehicleSerializer

class VehicleViewSet(viewsets.ModelViewSet):
    queryset = Vehicle.objects.all().order_by('-is_primary', '-created_at')
    serializer_class = VehicleSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        if self.request.user.is_authenticated:
            return Vehicle.objects.filter(user=self.request.user).order_by('-is_primary', '-created_at')
        return Vehicle.objects.all().order_by('-is_primary', '-created_at')

    def perform_create(self, serializer):
        if self.request.user.is_authenticated:
            serializer.save(user=self.request.user)
        else:
            from django.contrib.auth import get_user_model
            User = get_user_model()
            user = User.objects.filter(role='COMMUTER').first()
            serializer.save(user=user)
