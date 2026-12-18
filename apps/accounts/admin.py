
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User


@admin.register(User)
class RoadmateUserAdmin(UserAdmin):
    list_display = (
        "username",
        "email",
        "full_name",
        "role",
        "is_staff",
        "is_active",
    )
    list_filter = ("role", "is_staff", "is_active")
    search_fields = ("username", "email", "full_name", "phone")
    ordering = ("username",)
    readonly_fields = ("created_at",)

    fieldsets = UserAdmin.fieldsets + (
        ("Roadmate Profile", {
            "fields": (
                "role",
                "phone",
                "full_name",
                "avatar_url",
                "city",
                "emergency_contact",
                "created_at",
            )
        }),
    )
