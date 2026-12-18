
from django.contrib import admin
from .models import ServiceCategories


@admin.register(ServiceCategories)
class ServiceCategoriesAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "category",
        "base_price",
        "estimated_duration_mins",
        "is_active",
    )
    list_filter = ("category", "is_active")
    search_fields = ("name", "category", "description")
    list_editable = ("is_active",)
