const fs = require('fs');
const path = require('path');

function write(relPath, content) {
  const fullPath = path.join(__dirname, '..', relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content.trim() + '\n', 'utf8');
  console.log('Wrote: ' + relPath);
}

// 1. apps/accounts
write('apps/accounts/__init__.py', '');
write('apps/accounts/apps.py', `
from django.apps import AppConfig

class AccountsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.accounts'
`);

write('apps/accounts/models.py', `
from django.db import models
from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    ROLE_CHOICES = (
        ('COMMUTER', 'Commuter'),
        ('PROVIDER', 'Provider'),
        ('ADMIN', 'Admin'),
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='COMMUTER')
    phone = models.CharField(max_length=20, blank=True, null=True)
    full_name = models.CharField(max_length=150, blank=True, null=True)
    avatar_url = models.URLField(blank=True, null=True)
    city = models.CharField(max_length=100, default='Visakhapatnam')
    emergency_contact = models.CharField(max_length=20, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.full_name and (self.first_name or self.last_name):
            self.full_name = f"{self.first_name} {self.last_name}".strip()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.username} ({self.role})"
`);

write('apps/accounts/serializers.py', `
from rest_framework import serializers
from django.contrib.auth import get_user_model

User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'full_name', 'phone', 'role', 'avatar_url', 'city', 'emergency_contact', 'date_joined']
        read_only_fields = ['id', 'date_joined']

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password', 'full_name', 'phone', 'role']
        extra_kwargs = {
            'username': {'required': False},
            'email': {'required': True}
        }

    def create(self, validated_data):
        email = validated_data.get('email')
        username = validated_data.get('username') or email.split('@')[0]
        # ensure unique username
        base_username = username
        counter = 1
        while User.objects.filter(username=username).exists():
            username = f"{base_username}_{counter}"
            counter += 1

        user = User.objects.create_user(
            username=username,
            email=email,
            password=validated_data['password'],
            full_name=validated_data.get('full_name', ''),
            phone=validated_data.get('phone', ''),
            role=validated_data.get('role', 'COMMUTER')
        )
        return user
`);

write('apps/accounts/views.py', `
from rest_framework import status, views, permissions
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from .serializers import UserSerializer, RegisterSerializer

User = get_user_model()

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        # Support login by email as well as username
        username_or_email = attrs.get('username')
        password = attrs.get('password')

        if '@' in username_or_email:
            try:
                user_obj = User.objects.get(email__iexact=username_or_email)
                attrs['username'] = user_obj.username
            except User.DoesNotExist:
                pass

        data = super().validate(attrs)
        data['user'] = UserSerializer(self.user).data
        return data

class CustomLoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

class RegisterView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            refresh = RefreshToken.for_user(user)
            return Response({
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': UserSerializer(user).data
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class MeView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        if request.user.is_authenticated:
            return Response(UserSerializer(request.user).data)
        # Fallback to first commuter for local testing
        user = User.objects.filter(role='COMMUTER').first() or User.objects.first()
        if user:
            return Response(UserSerializer(user).data)
        return Response({'detail': 'Authentication credentials were not provided.'}, status=401)
`);

write('apps/accounts/urls.py', `
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import CustomLoginView, RegisterView, MeView

urlpatterns = [
    path('login/', CustomLoginView.as_view(), name='auth_login'),
    path('register/', RegisterView.as_view(), name='auth_register'),
    path('refresh/', TokenRefreshView.as_view(), name='auth_refresh'),
    path('me/', MeView.as_view(), name='auth_me'),
]
`);

// 2. apps/vehicles
write('apps/vehicles/__init__.py', '');
write('apps/vehicles/apps.py', `
from django.apps import AppConfig

class VehiclesConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.vehicles'
`);

write('apps/vehicles/models.py', `
from django.db import models
from django.conf import settings

class Vehicle(models.Model):
    VEHICLE_TYPE_CHOICES = (
        ('hatchback', 'Hatchback'),
        ('sedan', 'Sedan'),
        ('suv', 'SUV / Crossover'),
        ('motorcycle', 'Motorcycle / Scooter'),
        ('ev', 'Electric Vehicle (EV)'),
        ('commercial', 'Commercial Van / Pickup'),
    )
    FUEL_TYPE_CHOICES = (
        ('PETROL', 'Petrol'),
        ('DIESEL', 'Diesel'),
        ('CNG', 'CNG / Hybrid'),
        ('ELECTRIC', 'Electric'),
        ('HYBRID', 'Strong Hybrid'),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='vehicles', null=True, blank=True)
    make = models.CharField(max_length=60)
    model = models.CharField(max_length=60)
    year = models.PositiveIntegerField(default=2023)
    registration_number = models.CharField(max_length=30)
    vehicle_type = models.CharField(max_length=30, choices=VEHICLE_TYPE_CHOICES, default='hatchback')
    fuel_type = models.CharField(max_length=30, choices=FUEL_TYPE_CHOICES, default='PETROL')
    color = models.CharField(max_length=40, blank=True, null=True)
    is_primary = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        self.registration_number = self.registration_number.upper().strip()
        if self.is_primary and self.user:
            Vehicle.objects.filter(user=self.user).exclude(id=self.id).update(is_primary=False)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.make} {self.model} ({self.registration_number})"
`);

write('apps/vehicles/serializers.py', `
from rest_framework import serializers
from .models import Vehicle

class VehicleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vehicle
        fields = '__all__'
`);

write('apps/vehicles/views.py', `
from rest_framework import viewsets, permissions
from .models import Vehicle
from .serializers import VehicleSerializer

class VehicleViewSet(viewsets.ModelViewSet):
    queryset = Vehicle.objects.all().order_by('-is_primary', '-created_at')
    serializer_class = VehicleSerializer
    permission_classes = [permissions.AllowAny]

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
`);

write('apps/vehicles/urls.py', `
from rest_framework.routers import DefaultRouter
from .views import VehicleViewSet

router = DefaultRouter()
router.register(r'', VehicleViewSet, basename='vehicle')

urlpatterns = router.urls
`);

console.log('Accounts and Vehicles apps generated!');
