from django.urls import path

from . import views

urlpatterns = [
    path("legal/current/", views.LegalCurrentView.as_view(), name="legal-current"),
    path("quote-requests/", views.QuoteRequestCreateView.as_view(), name="quote-create"),
    path(
        "quote-requests/<str:ref>/attachments/presign/",
        views.AttachmentPresignView.as_view(),
        name="quote-attachment-presign",
    ),
    path(
        "quote-requests/<str:ref>/attachments/<uuid:attachment_id>/complete/",
        views.AttachmentCompleteView.as_view(),
        name="quote-attachment-complete",
    ),
]
