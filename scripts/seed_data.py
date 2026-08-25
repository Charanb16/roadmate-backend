import os
import sys
from pathlib import Path

# Add project root to sys.path
BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'roadmate_core.settings')
import django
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
    print("Seeding Roadmate database with realistic Indian highway breakdown data...")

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
