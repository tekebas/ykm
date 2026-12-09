from django.urls import path

from . import views

urlpatterns = [
    path("locations/districts/", views.ServedDistrictList.as_view(), name="district-list"),
    path(
        "locations/districts/<slug:slug>/neighbourhoods/",
        views.NeighbourhoodList.as_view(),
        name="neighbourhood-list",
    ),
]
