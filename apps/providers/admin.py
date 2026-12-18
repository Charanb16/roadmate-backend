
from django.contrib import admin
from .models import ProviderProfile


@admin.register(ProviderProfile)
class ProviderProfileAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "provider_type",
        "verification_status",
        "availability_status",
        "is_verified",
        "rating",
        "completed_jobs",
    )
    list_filter = (
        "provider_type",
        "verification_status",
        "availability_status",
        "is_verified",
    )
    search_fields = (
        "user__username",
        "user__full_name",
        "user__phone",
        "service_vehicle",
        "skills",
    )
