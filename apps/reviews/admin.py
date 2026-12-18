
from django.contrib import admin
from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("request", "rating", "created_at")
    list_filter = ("rating", "created_at")
    search_fields = (
        "request__request_number",
        "request__user_name",
        "tags",
        "comment",
    )
    readonly_fields = ("created_at",)
    date_hierarchy = "created_at"
