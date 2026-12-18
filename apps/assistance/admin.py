
from django.contrib import admin
from .models import AssistanceRequest


@admin.register(AssistanceRequest)
class AssistanceRequestAdmin(admin.ModelAdmin):
    list_display = (
        "request_number",
        "category",
        "user",
        "provider",
        "status",
        "amount",
        "created_at",
    )
    list_filter = ("status", "category", "created_at")
    search_fields = (
        "request_number",
        "user_name",
        "user_phone",
        "provider_name",
        "provider_phone",
        "address",
        "description",
    )
    readonly_fields = (
        "request_number",
        "created_at",
        "accepted_at",
        "arrived_at",
        "completed_at",
        "cancelled_at",
    )
    date_hierarchy = "created_at"
