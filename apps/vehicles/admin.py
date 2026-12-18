
from django.contrib import admin
from .models import Vehicle


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = (
        "registration_number",
        "make",
        "model",
        "user",
        "vehicle_type",
        "fuel_type",
        "is_primary",
    )
    list_filter = ("vehicle_type", "fuel_type", "is_primary")
    search_fields = (
        "registration_number",
        "make",
        "model",
        "user__username",
        "user__phone",
    )
    readonly_fields = ("created_at",)
