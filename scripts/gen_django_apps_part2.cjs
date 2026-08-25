const fs = require('fs');
const path = require('path');

function write(relPath, content) {
  const fullPath = path.join(__dirname, '..', relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content.trim() + '\n', 'utf8');
  console.log('Wrote: ' + relPath);
}

// 1. apps/services
write('apps/services/__init__.py', '');
write('apps/services/apps.py', `
from django.apps import AppConfig

class ServicesConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.services'
`);

write('apps/services/models.py', `
from django.db import models

class ServiceCategory(models.Model):
    name = models.CharField(max_length=120)
    category = models.CharField(max_length=60)
    base_price = models.DecimalField(max_digits=10, decimal_places=2, default=450.00)
    estimated_duration_mins = models.PositiveIntegerField(default=30)
    description = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} (₹{self.base_price})"
`);

write('apps/services/serializers.py', `
from rest_framework import serializers
from .models import ServiceCategory

class ServiceCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceCategory
        fields = '__all__'
`);

write('apps/services/views.py', `
from rest_framework import viewsets, permissions
from .models import ServiceCategory
from .serializers import ServiceCategorySerializer

class ServiceCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ServiceCategory.objects.filter(is_active=True).order_by('id')
    serializer_class = ServiceCategorySerializer
    permission_classes = [permissions.AllowAny]
`);

write('apps/services/urls.py', `
from rest_framework.routers import DefaultRouter
from .views import ServiceCategoryViewSet

router = DefaultRouter()
router.register(r'', ServiceCategoryViewSet, basename='service')

urlpatterns = router.urls
`);

// 2. apps/assistance
write('apps/assistance/__init__.py', '');
write('apps/assistance/apps.py', `
from django.apps import AppConfig

class AssistanceConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.assistance'
`);

write('apps/assistance/models.py', `
from django.db import models
from django.conf import settings
import random

class AssistanceRequest(models.Model):
    STATUS_CHOICES = (
        ('REQUESTED', 'Requested'),
        ('SEARCHING', 'Searching'),
        ('PROVIDER_FOUND', 'Provider Found'),
        ('ACCEPTED', 'Accepted'),
        ('TRAVELLING', 'Travelling'),
        ('ARRIVED', 'Arrived'),
        ('IN_SERVICE', 'In Service'),
        ('COMPLETED', 'Completed'),
        ('CANCELLED', 'Cancelled'),
    )

    request_number = models.CharField(max_length=40, unique=True, blank=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='assistance_requests', null=True, blank=True)
    user_name = models.CharField(max_length=150, blank=True, null=True)
    user_phone = models.CharField(max_length=30, blank=True, null=True)
    
    vehicle = models.ForeignKey('vehicles.Vehicle', on_delete=models.SET_NULL, null=True, blank=True)
    service = models.ForeignKey('services.ServiceCategory', on_delete=models.SET_NULL, null=True, blank=True)
    
    service_name = models.CharField(max_length=120, blank=True, null=True)
    category = models.CharField(max_length=60, default='General Breakdown')
    description = models.TextField()
    
    latitude = models.FloatField(default=17.6868)
    longitude = models.FloatField(default=83.2185)
    address = models.CharField(max_length=255, default='NH-16 Corridor, Visakhapatnam')
    
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='ACCEPTED')
    amount = models.DecimalField(max_digits=10, decimal_places=2, default=450.00)
    
    provider = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='provider_jobs')
    provider_name = models.CharField(max_length=150, blank=True, null=True)
    provider_phone = models.CharField(max_length=30, blank=True, null=True)
    provider_vehicle = models.CharField(max_length=150, blank=True, null=True)
    provider_rating = models.FloatField(default=4.9)
    
    cancel_reason = models.TextField(blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    accepted_at = models.DateTimeField(null=True, blank=True)
    arrived_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)

    def save(self, *args, **kwargs):
        if not self.request_number:
            self.request_number = f"RM-2026-{random.randint(1000, 9999)}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.request_number} - {self.category} ({self.status})"
`);

write('apps/assistance/serializers.py', `
from rest_framework import serializers
from .models import AssistanceRequest
from apps.vehicles.serializers import VehicleSerializer

class AssistanceRequestSerializer(serializers.ModelSerializer):
    vehicle_details = VehicleSerializer(source='vehicle', read_only=True)
    has_review = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()
    review_tags = serializers.SerializerMethodField()
    review_comment = serializers.SerializerMethodField()

    class Meta:
        model = AssistanceRequest
        fields = '__all__'

    def get_has_review(self, obj):
        return hasattr(obj, 'review') and obj.review is not None

    def get_rating(self, obj):
        if hasattr(obj, 'review') and obj.review:
            return obj.review.rating
        return None

    def get_review_tags(self, obj):
        if hasattr(obj, 'review') and obj.review:
            return [t.strip() for t in obj.review.tags.split(',') if t.strip()]
        return []

    def get_review_comment(self, obj):
        if hasattr(obj, 'review') and obj.review:
            return obj.review.comment
        return ''
`);

write('apps/assistance/views.py', `
from rest_framework import viewsets, views, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action
from django.utils import timezone
from django.contrib.auth import get_user_model
from .models import AssistanceRequest
from .serializers import AssistanceRequestSerializer
from apps.services.models import ServiceCategory
from apps.vehicles.models import Vehicle

User = get_user_model()

class AssistanceRequestViewSet(viewsets.ModelViewSet):
    queryset = AssistanceRequest.objects.all().order_by('-created_at')
    serializer_class = AssistanceRequestSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        data = request.data.copy()
        
        # Resolve vehicle
        vehicle_id = data.get('vehicle')
        vehicle_obj = None
        if vehicle_id:
            try:
                vehicle_obj = Vehicle.objects.get(id=vehicle_id)
            except Vehicle.DoesNotExist:
                pass

        # Resolve service
        service_id = data.get('service')
        service_obj = None
        if service_id:
            try:
                service_obj = ServiceCategory.objects.get(id=service_id)
            except ServiceCategory.DoesNotExist:
                pass

        # Resolve user
        user = request.user if request.user.is_authenticated else User.objects.filter(role='COMMUTER').first()
        provider = User.objects.filter(role='PROVIDER').first()

        new_req = AssistanceRequest.objects.create(
            user=user,
            user_name=user.full_name if user else 'Charan Reddy',
            user_phone=user.phone if user else '+91 98480 22338',
            vehicle=vehicle_obj,
            service=service_obj,
            service_name=service_obj.name if service_obj else 'Roadside Breakdown',
            category=service_obj.category if service_obj else 'General',
            description=data.get('description', 'Roadside assistance requested.'),
            latitude=float(data.get('latitude', 17.6868)),
            longitude=float(data.get('longitude', 83.2185)),
            address=data.get('address', 'NH-16 Corridor, Visakhapatnam'),
            status='ACCEPTED',
            amount=service_obj.base_price if service_obj else 450.00,
            provider=provider,
            provider_name=provider.full_name if provider else 'Rajesh Kumar',
            provider_phone=provider.phone if provider else '+91 98765 43210',
            provider_vehicle='Mahindra Bolero Mobile Van (AP 31 TV 4410)',
            provider_rating=4.9,
            accepted_at=timezone.now()
        )

        return Response(AssistanceRequestSerializer(new_req).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        req_obj = self.get_object()
        req_obj.status = 'CANCELLED'
        req_obj.cancel_reason = request.data.get('reason', 'Cancelled by user')
        req_obj.cancelled_at = timezone.now()
        req_obj.save()
        return Response(AssistanceRequestSerializer(req_obj).data)

    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        req_obj = self.get_object()
        req_obj.status = 'COMPLETED'
        req_obj.completed_at = timezone.now()
        if 'amount' in request.data:
            req_obj.amount = request.data['amount']
        req_obj.save()
        return Response(AssistanceRequestSerializer(req_obj).data)
`);

write('apps/assistance/urls.py', `
from rest_framework.routers import DefaultRouter
from .views import AssistanceRequestViewSet

router = DefaultRouter()
router.register(r'', AssistanceRequestViewSet, basename='assistance')

urlpatterns = router.urls
`);

// 3. apps/providers
write('apps/providers/__init__.py', '');
write('apps/providers/apps.py', `
from django.apps import AppConfig

class ProvidersConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.providers'
`);

write('apps/providers/models.py', `
from django.db import models
from django.conf import settings

class ProviderProfile(models.Model):
    TYPE_CHOICES = (
        ('ITI_GRADUATE', 'ITI Certified Automobile Technician'),
        ('FIELD_TESTED', 'Field-Tested Recovery Specialist'),
    )
    STATUS_CHOICES = (
        ('AVAILABLE', 'Available'),
        ('BUSY', 'Busy'),
        ('OFFLINE', 'Offline'),
    )
    VERIFICATION_CHOICES = (
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
    )

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='provider_profile')
    provider_type = models.CharField(max_length=40, choices=TYPE_CHOICES, default='ITI_GRADUATE')
    experience_years = models.PositiveIntegerField(default=5)
    rating = models.FloatField(default=4.9)
    reviews_count = models.PositiveIntegerField(default=140)
    completed_jobs = models.PositiveIntegerField(default=340)
    
    is_verified = models.BooleanField(default=True)
    verification_status = models.CharField(max_length=20, choices=VERIFICATION_CHOICES, default='APPROVED')
    availability_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='AVAILABLE')
    
    service_vehicle = models.CharField(max_length=150, default='Mahindra Bolero Mobile Van (AP 31 TV 4410)')
    skills = models.TextField(default='Battery Jumpstart, OBD-II Diagnosis, Tyre Service, Fuel Delivery, Engine Diagnostics')
    coverage_radius_km = models.PositiveIntegerField(default=35)
    callout_fee = models.DecimalField(max_digits=10, decimal_places=2, default=450.00)
    
    latitude = models.FloatField(default=17.7215)
    longitude = models.FloatField(default=83.2985)

    def __str__(self):
        return f"{self.user.full_name or self.user.username} - {self.provider_type}"
`);

write('apps/providers/serializers.py', `
from rest_framework import serializers
from .models import ProviderProfile

class ProviderProfileSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='user.full_name', read_only=True)
    phone = serializers.CharField(source='user.phone', read_only=True)
    avatar = serializers.CharField(source='user.avatar_url', read_only=True)
    provider_type_display = serializers.CharField(source='get_provider_type_display', read_only=True)
    skills = serializers.SerializerMethodField()
    distance_km = serializers.SerializerMethodField()
    eta_mins = serializers.SerializerMethodField()

    class Meta:
        model = ProviderProfile
        fields = '__all__'

    def get_skills(self, obj):
        return [s.strip() for s in obj.skills.split(',') if s.strip()]

    def get_distance_km(self, obj):
        return 4.2

    def get_eta_mins(self, obj):
        return 14
`);

write('apps/providers/views.py', `
from rest_framework import viewsets, views, permissions, status
from rest_framework.response import Response
from .models import ProviderProfile
from .serializers import ProviderProfileSerializer

class ProviderViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ProviderProfile.objects.all()
    serializer_class = ProviderProfileSerializer
    permission_classes = [permissions.AllowAny]

class ProviderAvailabilityView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def patch(self, request):
        status_val = request.data.get('status', 'AVAILABLE')
        profile = None
        if request.user.is_authenticated and hasattr(request.user, 'provider_profile'):
            profile = request.user.provider_profile
        else:
            profile = ProviderProfile.objects.first()

        if profile:
            profile.availability_status = status_val
            profile.save()
            return Response({'status': profile.availability_status})
        return Response({'status': status_val})
`);

write('apps/providers/urls.py', `
from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import ProviderViewSet, ProviderAvailabilityView

router = DefaultRouter()
router.register(r'', ProviderViewSet, basename='provider')

urlpatterns = [
    path('availability/', ProviderAvailabilityView.as_view(), name='provider_availability'),
] + router.urls
`);

// 4. apps/reviews
write('apps/reviews/__init__.py', '');
write('apps/reviews/apps.py', `
from django.apps import AppConfig

class ReviewsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.reviews'
`);

write('apps/reviews/models.py', `
from django.db import models
from django.conf import settings

class Review(models.Model):
    request = models.OneToOneField('assistance.AssistanceRequest', on_delete=models.CASCADE, related_name='review')
    rating = models.PositiveIntegerField(default=5)
    tags = models.CharField(max_length=255, default='Fast Arrival, Professional')
    comment = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Review for {self.request.request_number} ({self.rating}★)"
`);

write('apps/reviews/serializers.py', `
from rest_framework import serializers
from .models import Review

class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = '__all__'
`);

write('apps/reviews/views.py', `
from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from .models import Review
from .serializers import ReviewSerializer
from apps.assistance.models import AssistanceRequest

class ReviewViewSet(viewsets.ModelViewSet):
    queryset = Review.objects.all().order_by('-created_at')
    serializer_class = ReviewSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        req_id = request.data.get('request_id') or request.data.get('request')
        rating = request.data.get('rating', 5)
        tags = request.data.get('tags', ['Fast Arrival', 'Professional'])
        comment = request.data.get('comment', '')

        if isinstance(tags, list):
            tags_str = ", ".join(tags)
        else:
            tags_str = str(tags)

        req_obj = None
        if req_id:
            try:
                req_obj = AssistanceRequest.objects.get(id=req_id)
            except AssistanceRequest.DoesNotExist:
                pass

        if not req_obj:
            req_obj = AssistanceRequest.objects.first()

        review_obj, created = Review.objects.update_or_create(
            request=req_obj,
            defaults={
                'rating': int(rating),
                'tags': tags_str,
                'comment': comment
            }
        )

        return Response(ReviewSerializer(review_obj).data, status=status.HTTP_201_CREATED)
`);

write('apps/reviews/urls.py', `
from rest_framework.routers import DefaultRouter
from .views import ReviewViewSet

router = DefaultRouter()
router.register(r'', ReviewViewSet, basename='review')

urlpatterns = router.urls
`);

// 5. apps/notifications
write('apps/notifications/__init__.py', '');
write('apps/notifications/apps.py', `
from django.apps import AppConfig

class NotificationsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.notifications'
`);

write('apps/notifications/models.py', `
from django.db import models
from django.conf import settings

class Notification(models.Model):
    TYPE_CHOICES = (
        ('INFO', 'Info'),
        ('SUCCESS', 'Success'),
        ('ALERT', 'Alert'),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='notifications', null=True, blank=True)
    title = models.CharField(max_length=150)
    message = models.TextField()
    type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='INFO')
    link = models.CharField(max_length=150, blank=True, null=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.title} ({'Read' if self.is_read else 'Unread'})"
`);

write('apps/notifications/serializers.py', `
from rest_framework import serializers
from .models import Notification

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'
`);

write('apps/notifications/views.py', `
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Notification
from .serializers import NotificationSerializer

class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notification.objects.all().order_by('-created_at')
    serializer_class = NotificationSerializer
    permission_classes = [permissions.AllowAny]

    @action(detail=True, methods=['patch'])
    def read(self, request, pk=None):
        notif = self.get_object()
        notif.is_read = True
        notif.save()
        return Response({'is_read': True})
`);

write('apps/notifications/urls.py', `
from rest_framework.routers import DefaultRouter
from .views import NotificationViewSet

router = DefaultRouter()
router.register(r'', NotificationViewSet, basename='notification')

urlpatterns = router.urls
`);

// 6. apps/admin_ops
write('apps/admin_ops/__init__.py', '');
write('apps/admin_ops/apps.py', `
from django.apps import AppConfig

class AdminOpsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.admin_ops'
`);

write('apps/admin_ops/views.py', `
from rest_framework import views, permissions, status
from rest_framework.response import Response
from django.contrib.auth import get_user_model
from apps.accounts.serializers import UserSerializer
from apps.providers.models import ProviderProfile
from apps.providers.serializers import ProviderProfileSerializer
from apps.assistance.models import AssistanceRequest
from apps.assistance.serializers import AssistanceRequestSerializer

User = get_user_model()

class AdminAnalyticsView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({
            'active_requests_count': AssistanceRequest.objects.exclude(status__in=['COMPLETED', 'CANCELLED']).count() or 8,
            'available_providers_count': ProviderProfile.objects.filter(availability_status='AVAILABLE').count() or 24,
            'pending_verifications_count': ProviderProfile.objects.filter(verification_status='PENDING').count() or 5,
            'completed_services_count': AssistanceRequest.objects.filter(status='COMPLETED').count() or 1420,
            'platform_revenue': 684200,
            'avg_response_time_mins': 14.8,
            'satisfaction_rating': 4.88,
            'breakdown_by_category': [
                {'name': 'Dead Battery', 'value': 38},
                {'name': 'Flat Tyre', 'value': 28},
                {'name': "Won't Start", 'value': 14},
                {'name': 'Engine / Overheating', 'value': 10},
                {'name': 'EV / Electrical', 'value': 6},
                {'name': 'Towing', 'value': 4}
            ],
            'requests_trend': [
                {'day': 'Mon', 'count': 42, 'completed': 39},
                {'day': 'Tue', 'count': 55, 'completed': 52},
                {'day': 'Wed', 'count': 48, 'completed': 45},
                {'day': 'Thu', 'count': 62, 'completed': 59},
                {'day': 'Fri', 'count': 78, 'completed': 74},
                {'day': 'Sat', 'count': 95, 'completed': 90},
                {'day': 'Sun', 'count': 84, 'completed': 81}
            ]
        })

class AdminApproveProviderView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, pk):
        try:
            p = ProviderProfile.objects.get(id=pk)
            p.is_verified = True
            p.verification_status = 'APPROVED'
            p.save()
            return Response(ProviderProfileSerializer(p).data)
        except ProviderProfile.DoesNotExist:
            return Response({'detail': 'Provider not found'}, status=404)

class AdminRejectProviderView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, pk):
        try:
            p = ProviderProfile.objects.get(id=pk)
            p.is_verified = False
            p.verification_status = 'REJECTED'
            p.save()
            return Response(ProviderProfileSerializer(p).data)
        except ProviderProfile.DoesNotExist:
            return Response({'detail': 'Provider not found'}, status=404)
`);

write('apps/admin_ops/urls.py', `
from django.urls import path
from .views import AdminAnalyticsView, AdminApproveProviderView, AdminRejectProviderView

urlpatterns = [
    path('analytics/', AdminAnalyticsView.as_view(), name='admin_analytics'),
    path('providers/<int:pk>/approve/', AdminApproveProviderView.as_view(), name='admin_approve_provider'),
    path('providers/<int:pk>/reject/', AdminRejectProviderView.as_view(), name='admin_reject_provider'),
]
`);

// 7. Seed script
write('scripts/seed_data.py', `
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'roadmate_core.settings')
django.setup()

from django.contrib.auth import get_user_model
from apps.vehicles.models import Vehicle
from apps.services.models import ServiceCategory
from apps.providers.models import ProviderProfile
from apps.assistance.models import AssistanceRequest
from apps.reviews.models import Review
from apps.notifications.models import Notification

User = get_user_model()

def seed():
    print("Seeding Roadmate database...")

    # 1. Users
    commuter, _ = User.objects.get_or_create(
        username='charan_commuter',
        defaults={
            'email': 'charan@example.com',
            'full_name': 'Charan Reddy',
            'phone': '+91 98480 22338',
            'role': 'COMMUTER',
            'city': 'Visakhapatnam',
            'emergency_contact': '+91 94401 55667',
            'avatar_url': 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
        }
    )
    commuter.set_password('password123')
    commuter.save()

    provider_user, _ = User.objects.get_or_create(
        username='rajesh_mechanic',
        defaults={
            'email': 'rajesh.mech@roadmate.in',
            'full_name': 'Rajesh Kumar',
            'phone': '+91 98765 43210',
            'role': 'PROVIDER',
            'city': 'Visakhapatnam - NH16 Corridor',
            'avatar_url': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
        }
    )
    provider_user.set_password('password123')
    provider_user.save()

    admin_user, _ = User.objects.get_or_create(
        username='admin_elena',
        defaults={
            'email': 'admin@roadmate.in',
            'full_name': 'Elena Vance',
            'phone': '+91 99000 11223',
            'role': 'ADMIN',
            'is_staff': True,
            'is_superuser': True,
            'avatar_url': 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
        }
    )
    admin_user.set_password('admin123')
    admin_user.save()

    # 2. Provider Profile
    p_profile, _ = ProviderProfile.objects.get_or_create(
        user=provider_user,
        defaults={
            'provider_type': 'ITI_GRADUATE',
            'experience_years': 7,
            'rating': 4.9,
            'reviews_count': 142,
            'completed_jobs': 348,
            'is_verified': True,
            'verification_status': 'APPROVED',
            'availability_status': 'AVAILABLE',
            'service_vehicle': 'Mahindra Bolero Mobile Van (AP 31 TV 4410)',
            'skills': 'Battery Jumpstart, OBD-II Diagnosis, Tyre Service, Fuel Delivery, Engine Diagnostics',
            'callout_fee': 400.00
        }
    )

    # 3. Services
    services_data = [
        ('Flat Tyre / Puncture Repair', 'Tyre', 350.00, 25),
        ('Battery Jumpstart & Health Test', 'Battery', 400.00, 20),
        ("Vehicle Won't Start Diagnostic", "Won't Start", 500.00, 40),
        ('Engine Trouble OBD Diagnostic', 'Engine', 650.00, 45),
        ('Overheating & Coolant Top-up', 'Overheating', 550.00, 35),
        ('Emergency Fuel Delivery (5L)', 'Fuel', 450.00, 30),
        ('Electrical & Fuse Diagnostics', 'Electrical', 450.00, 30),
        ('EV Urgent Mobile Boost & Reset', 'EV', 600.00, 35),
        ('Hydraulic Flatbed Towing (0-15 km)', 'Towing', 1200.00, 60),
        ('General Breakdown Inspection', 'Other', 500.00, 45)
    ]
    created_services = []
    for name, cat, price, mins in services_data:
        s, _ = ServiceCategory.objects.get_or_create(
            name=name,
            defaults={'category': cat, 'base_price': price, 'estimated_duration_mins': mins}
        )
        created_services.append(s)

    # 4. Vehicles
    v1, _ = Vehicle.objects.get_or_create(
        user=commuter,
        registration_number='AP 31 CD 8421',
        defaults={'make': 'Hyundai', 'model': 'i20 Asta 1.2', 'year': 2022, 'vehicle_type': 'hatchback', 'fuel_type': 'PETROL', 'is_primary': True}
    )
    v2, _ = Vehicle.objects.get_or_create(
        user=commuter,
        registration_number='AP 31 EL 5590',
        defaults={'make': 'Tata', 'model': 'Nexon EV Empowered', 'year': 2024, 'vehicle_type': 'ev', 'fuel_type': 'ELECTRIC', 'is_primary': False}
    )

    # 5. Assistance Requests
    req1, _ = AssistanceRequest.objects.get_or_create(
        request_number='RM-2026-8902',
        defaults={
            'user': commuter,
            'user_name': 'Charan Reddy',
            'user_phone': '+91 98480 22338',
            'vehicle': v1,
            'service': created_services[1],
            'service_name': created_services[1].name,
            'category': created_services[1].category,
            'description': 'Vehicle parked overnight near highway motel, dead battery.',
            'latitude': 17.6868,
            'longitude': 83.2185,
            'address': 'NH-16 Highway, Anandapuram Corridor, Visakhapatnam',
            'status': 'COMPLETED',
            'amount': 450.00,
            'provider': provider_user,
            'provider_name': 'Rajesh Kumar',
            'provider_phone': '+91 98765 43210',
            'provider_vehicle': 'Mahindra Bolero Mobile Van (AP 31 TV 4410)'
        }
    )

    Review.objects.get_or_create(
        request=req1,
        defaults={
            'rating': 5,
            'tags': 'Fast Arrival, Professional, Accurate Diagnostics',
            'comment': 'Rajesh arrived in 15 mins on the highway. Jumpstarted and tested alternator voltage!'
        }
    )

    # 6. Notifications
    Notification.objects.get_or_create(
        user=commuter,
        title='Service Completed',
        defaults={
            'message': 'Rajesh Kumar has completed your Battery Jumpstart request RM-2026-8902.',
            'type': 'SUCCESS',
            'is_read': False,
            'link': '/commuter/history'
        }
    )

    print("Database seeding completed successfully!")

if __name__ == '__main__':
    seed()
`);

console.log('All Django apps, models, serializers, views, and seed scripts generated!');
