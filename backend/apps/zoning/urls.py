from django.urls import path

from . import views

urlpatterns = [path("zoning/istanbul/", views.IstanbulZoningView.as_view(), name="zoning-istanbul")]
