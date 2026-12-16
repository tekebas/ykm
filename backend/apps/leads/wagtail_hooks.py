from django.urls import path
from wagtail import hooks
from wagtail.admin.panels import FieldPanel, FieldRowPanel, InlinePanel, MultiFieldPanel, ObjectList, Panel
from wagtail.admin.viewsets.base import ViewSetGroup
from wagtail.admin.viewsets.model import ModelViewSet
from wagtail.permission_policies import ModelPermissionPolicy

from . import admin_views
from .admin_views import attachment_download
from .forms import PreQuoteAdminForm, QuoteRequestAdminForm
from .models import DistrictQuoteParameter, LegalTextVersion, PreQuote, QuoteRequest
from .pdf import key_terms


class NoCreatePolicy(ModelPermissionPolicy):
    """Talepler yalnız web sihirbazından gelir; panelden eklenmez."""

    def user_has_permission(self, user, action):
        if action == "add":
            return False
        return super().user_has_permission(user, action)

    def user_has_any_permission(self, user, actions):
        return any(self.user_has_permission(user, a) for a in actions)


def ro(name, **kw):
    return FieldPanel(name, read_only=True, **kw)


class AttachmentsPanel(Panel):
    """Başvuru sahibinin yüklediği belgeler; tarama bitmeden indirme linki gösterilmez."""

    class BoundPanel(Panel.BoundPanel):
        template_name = "leads/panels/attachments.html"

        def get_context_data(self, parent_context=None):
            ctx = super().get_context_data(parent_context)
            inst = self.instance
            ctx["attachments"] = inst.attachments.filter(uploaded_at__isnull=False) if inst and inst.pk else []
            return ctx


class PreQuotesPanel(Panel):
    """Talep ekranında ön teklif sürümleri + otomatik taslak düğmesi."""

    class BoundPanel(Panel.BoundPanel):
        template_name = "leads/panels/prequotes.html"

        def get_context_data(self, parent_context=None):
            ctx = super().get_context_data(parent_context)
            inst = self.instance
            ctx["prequotes"] = inst.prequotes.all() if inst and inst.pk else []
            ctx["lead"] = inst
            return ctx


class PreQuoteActionsPanel(Panel):
    """Teklif ekranının üstü: durum, müşteri linki, PDF / gönder / yeni sürüm / geri çek."""

    class BoundPanel(Panel.BoundPanel):
        template_name = "leads/panels/prequote_actions.html"

        def get_context_data(self, parent_context=None):
            ctx = super().get_context_data(parent_context)
            pq = self.instance
            ctx["pq"] = pq
            if pq and pq.pk:
                ctx["terms"] = key_terms(pq)
                ctx["whatsapp_url"] = admin_views.whatsapp_link(pq)
                ctx["snapshot"] = pq.estimate_snapshot or {}
            return ctx


class QuoteRequestViewSet(ModelViewSet):
    model = QuoteRequest
    url_prefix = "leads/quoterequest"
    icon = "mail"
    menu_label = "Teklif talepleri"
    list_display = [
        "public_ref",
        "full_name",
        "phone",
        "email",
        "district",
        "neighbourhood",
        "primary_type",
        "status",
        "created_at",
    ]
    list_filter = ["status", "primary_type", "district", "building_type", "assigned_to", "anonymized_at"]
    search_fields = ["public_ref", "full_name", "phone", "email"]
    ordering = ["-created_at"]
    inspect_view_enabled = True
    copy_view_enabled = False
    list_per_page = 50

    edit_handler = ObjectList(
        [
            MultiFieldPanel(
                [
                    FieldRowPanel([ro("public_ref"), ro("status"), ro("lead_score")]),
                    ro("anonymized_at"),
                    FieldPanel("new_status"),
                    FieldPanel("transition_note"),
                    FieldPanel("assigned_to"),
                ],
                "Takip",
            ),
            MultiFieldPanel(
                [ro("primary_type"), ro("extra_types")],
                "Talep",
            ),
            MultiFieldPanel(
                [ro("district"), ro("neighbourhood"), FieldRowPanel([ro("ada"), ro("parsel")]), ro("address_text")],
                "Konum",
            ),
            MultiFieldPanel(
                [
                    FieldRowPanel([ro("building_type"), ro("construction_year")]),
                    FieldRowPanel([ro("floor_count"), ro("unit_count")]),
                    FieldPanel("avg_unit_area_m2"),
                    FieldRowPanel([ro("risk_report_status"), ro("occupancy_permit")]),
                ],
                "Yapı",
            ),
            MultiFieldPanel(
                [
                    FieldRowPanel([ro("applicant_role"), ro("owner_count")]),
                    FieldRowPanel([ro("agreement_level"), ro("has_contractor_offer")]),
                ],
                "Malik durumu",
            ),
            MultiFieldPanel(
                [
                    ro("full_name"),
                    FieldRowPanel([ro("phone"), ro("email")]),
                    FieldRowPanel([ro("preferred_channel"), ro("preferred_time")]),
                    ro("message"),
                    ro("marketing_consent"),
                ],
                "İletişim",
            ),
            MultiFieldPanel([PreQuotesPanel()], "Ön teklifler"),
            MultiFieldPanel([AttachmentsPanel()], "Belgeler"),
            MultiFieldPanel(
                [ro("utm_source"), ro("utm_medium"), ro("utm_campaign"), ro("landing_path"), ro("entry_district")],
                "Kaynak",
                classname="collapsed",
            ),
        ],
        base_form_class=QuoteRequestAdminForm,
    )

    @property
    def permission_policy(self):
        return NoCreatePolicy(self.model)


class ReadOnlyPolicy(ModelPermissionPolicy):
    """Onay verilmiş metin sürümü değiştirilemez/silinemez (KVKK ispatı). Yeni sürüm sayfadan doğar."""

    def user_has_permission(self, user, action):
        if action in {"add", "change", "delete"}:
            return False
        return super().user_has_permission(user, action)

    def user_has_any_permission(self, user, actions):
        return any(self.user_has_permission(user, a) for a in actions)


class LegalTextViewSet(ModelViewSet):
    """Salt okunur arşiv. Metni değiştirmek için: Sayfalar → KVKK Aydınlatma Metni → düzenle → yayınla."""

    model = LegalTextVersion
    url_prefix = "leads/legaltext"
    icon = "doc-full"
    menu_label = "Hukuki metin sürümleri"
    list_display = ["kind", "version", "published_at", "content_hash"]
    list_filter = ["kind"]
    form_fields = ["kind", "version", "body", "published_at"]
    inspect_view_enabled = True
    inspect_view_fields = ["kind", "version", "published_at", "content_hash", "source_page", "body"]
    copy_view_enabled = False

    @property
    def permission_policy(self):
        return ReadOnlyPolicy(self.model)


class PreQuoteViewSet(ModelViewSet):
    """Ön teklifler yalnız talep ekranından ("Ön teklif hazırla") oluşur."""

    model = PreQuote
    url_prefix = "leads/prequote"
    icon = "calculator"
    menu_label = "Ön teklifler"
    list_display = ["number", "request", "kind", "status", "sent_at", "valid_until"]
    list_filter = ["status", "kind", "request__district"]
    search_fields = ["number", "request__full_name", "request__public_ref"]
    ordering = ["-created_at"]
    copy_view_enabled = False
    inspect_view_enabled = False

    edit_handler = ObjectList(
        [
            MultiFieldPanel([PreQuoteActionsPanel()], "Durum ve eylemler"),
            MultiFieldPanel(
                [
                    FieldPanel("kind"),
                    FieldPanel("summary"),
                    FieldPanel("valid_until"),
                    FieldPanel("prices_include_vat"),
                ],
                "Teklif",
            ),
            MultiFieldPanel(
                [
                    FieldRowPanel([FieldPanel("existing_area_m2"), FieldPanel("projected_area_m2")]),
                    FieldRowPanel([FieldPanel("owner_share_percent"), FieldPanel("owner_area_per_unit_m2")]),
                    FieldRowPanel(
                        [
                            FieldPanel("construction_months"),
                            FieldPanel("rent_support_monthly"),
                            FieldPanel("rent_support_months"),
                        ]
                    ),
                ],
                "Ana şartlar (boş olan müşteriye gösterilmez)",
            ),
            InlinePanel("lines", heading="Kalemler", label="Kalem"),
            MultiFieldPanel([FieldPanel("assumptions"), FieldPanel("internal_note")], "Varsayımlar ve notlar"),
        ],
        base_form_class=PreQuoteAdminForm,
    )

    @property
    def permission_policy(self):
        return NoCreatePolicy(self.model)


class NoAddDeletePolicy(ModelPermissionPolicy):
    """39 ilçenin satırı otomatik oluşur; panelden yalnız değer düzenlenir."""

    def user_has_permission(self, user, action):
        if action in {"add", "delete"}:
            return False
        return super().user_has_permission(user, action)

    def user_has_any_permission(self, user, actions):
        return any(self.user_has_permission(user, a) for a in actions)


class DistrictQuoteParameterViewSet(ModelViewSet):
    model = DistrictQuoteParameter
    url_prefix = "leads/district-parameters"
    icon = "site"
    menu_label = "İlçe parametreleri"
    list_display = [
        "district",
        "owner_share_percent",
        "area_gain_percent",
        "construction_cost_per_m2",
        "market_price_per_m2",
        "updated_at",
    ]
    search_fields = ["district__name"]
    ordering = ["district__name"]
    list_per_page = 50
    copy_view_enabled = False
    form_fields = [
        "owner_share_percent",
        "area_gain_percent",
        "construction_cost_per_m2",
        "market_price_per_m2",
        "note",
    ]

    @property
    def permission_policy(self):
        return NoAddDeletePolicy(self.model)


class LeadsGroup(ViewSetGroup):
    menu_label = "Talepler"
    menu_icon = "mail"
    menu_order = 200
    items = (QuoteRequestViewSet, PreQuoteViewSet, DistrictQuoteParameterViewSet, LegalTextViewSet)


@hooks.register("register_admin_viewset")
def register_viewset():
    return LeadsGroup()


@hooks.register("register_admin_urls")
def register_admin_urls():
    return [
        path("leads/attachments/<uuid:pk>/download/", attachment_download, name="leads_attachment_download"),
        path("leads/prequote-actions/new/<uuid:lead_pk>/", admin_views.prequote_create, name="leads_prequote_create"),
        path("leads/prequote-actions/<uuid:pk>/pdf/", admin_views.prequote_pdf, name="leads_prequote_pdf"),
        path("leads/prequote-actions/<uuid:pk>/send/", admin_views.prequote_send, name="leads_prequote_send"),
        path("leads/prequote-actions/<uuid:pk>/revise/", admin_views.prequote_revise, name="leads_prequote_revise"),
        path(
            "leads/prequote-actions/<uuid:pk>/withdraw/", admin_views.prequote_withdraw, name="leads_prequote_withdraw"
        ),
    ]
