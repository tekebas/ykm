from wagtail.snippets.models import register_snippet
from wagtail.snippets.views.snippets import SnippetViewSet, SnippetViewSetGroup

from .models import District, Neighbourhood


class DistrictViewSet(SnippetViewSet):
    model = District
    icon = "site"
    list_display = ["name", "slug", "is_served"]
    list_filter = ["is_served"]
    search_fields = ["name"]


class NeighbourhoodViewSet(SnippetViewSet):
    model = Neighbourhood
    icon = "pick"
    list_display = ["name", "district"]
    list_filter = ["district"]
    search_fields = ["name"]


class LocationGroup(SnippetViewSetGroup):
    menu_label = "Konumlar"
    menu_icon = "site"
    menu_order = 300
    items = (DistrictViewSet, NeighbourhoodViewSet)


register_snippet(LocationGroup)
