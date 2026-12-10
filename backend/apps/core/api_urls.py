from django.urls import path

from . import api_views

urlpatterns = [
    path("site/", api_views.SiteInfoView.as_view(), name="site-info"),
    path("pages/index/", api_views.PageIndexView.as_view(), name="page-index"),
    path("pages/llms-full/", api_views.LlmsFullView.as_view(), name="page-llms-full"),
]
