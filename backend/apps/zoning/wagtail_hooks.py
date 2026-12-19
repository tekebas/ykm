from wagtail import hooks
from wagtail.admin.views.generic import IndexView
from wagtail.admin.viewsets.model import ModelViewSet
from wagtail.permission_policies import ModelPermissionPolicy

from .models import ZoningQuery


class QueryLogPolicy(ModelPermissionPolicy):
    """Kayıtlar yalnız sitedeki sorgudan gelir: panelden eklenmez, değiştirilmez (silme yetkisi olan siler)."""

    def user_has_permission(self, user, action):
        if action in {"add", "change"}:
            return False
        return super().user_has_permission(user, action)

    def user_has_any_permission(self, user, actions):
        return any(self.user_has_permission(user, a) for a in actions)


# Ziyaretçinin yazdığı metin "=", "+", "-", "@" ile başlarsa Excel/LibreOffice CSV'yi açarken formül
# sanıp çalıştırabilir (CSV enjeksiyonu). Wagtail bunu yalnız XLSX'te önlüyor; CSV için başa ' eklenir.
FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def csv_safe(value):
    if isinstance(value, str) and value.startswith(FORMULA_PREFIXES):
        return "'" + value
    return value


class QueryIndexView(IndexView):
    def preprocess_field_value(self, field, value, export_format):
        value = super().preprocess_field_value(field, value, export_format)
        # Telefon doğrulanmış +90… biçiminde; başına ' eklenirse numara bozulur
        if export_format == self.FORMAT_CSV and field != "phone":
            return csv_safe(value)
        return value


class ZoningQueryViewSet(ModelViewSet):
    model = ZoningQuery
    index_view_class = QueryIndexView
    url_prefix = "zoning/queries"
    icon = "site"
    menu_label = "İmar sorguları"
    menu_order = 210
    add_to_admin_menu = True
    list_display = [
        "created_at",
        "full_name",
        "phone",
        "email",
        "district",
        "block",
        "parcel",
        "plot_area_m2",
        "result_status",
    ]
    list_filter = ["district", "result_status", "created_at"]
    search_fields = ["first_name", "last_name", "phone", "email", "district", "block", "parcel", "neighbourhood"]
    list_export = [
        "created_at", "first_name", "last_name", "phone", "email", "district", "neighbourhood", "tapu_mahalle",
        "block", "parcel", "plot_area_m2", "usage", "far", "result_status",
    ]  # fmt: skip
    export_filename = "imar-sorgulari"
    form_fields = ["first_name"]
    inspect_view_enabled = True
    inspect_view_fields = [
        "created_at", "first_name", "last_name", "phone", "email", "district", "neighbourhood", "tapu_mahalle",
        "block", "parcel", "result_status", "plot_area_m2", "usage", "far", "notice_version", "notice_hash", "result",
    ]  # fmt: skip
    copy_view_enabled = False

    @property
    def permission_policy(self):
        return QueryLogPolicy(self.model)


@hooks.register("register_admin_viewset")
def register_viewset():
    return ZoningQueryViewSet("zoning_queries")
