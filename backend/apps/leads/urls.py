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
    path("prequotes/<str:key>/", views.PreQuotePublicView.as_view(), name="prequote-public"),
    path("prequotes/<str:key>/viewed/", views.PreQuoteViewedView.as_view(), name="prequote-viewed"),
    path("prequotes/<str:key>/respond/", views.PreQuoteRespondView.as_view(), name="prequote-respond"),
    path("prequotes/<str:key>/pdf/", views.PreQuotePdfView.as_view(), name="prequote-pdf"),
]
