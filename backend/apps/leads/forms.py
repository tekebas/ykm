from django import forms
from django.core.exceptions import PermissionDenied, ValidationError
from wagtail.admin.forms import WagtailAdminModelForm

from . import choices as c
from . import services


class QuoteRequestAdminForm(WagtailAdminModelForm):
    """Panel formu: başvuru verisi salt okunur; durum yalnız izinli geçişlerle değişir."""

    new_status = forms.ChoiceField(label="Durumu değiştir", required=False)
    transition_note = forms.CharField(
        label="Not / kapatma nedeni", required=False, max_length=500, widget=forms.Textarea(attrs={"rows": 2})
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        current = self.instance.status if self.instance.pk else c.Status.NEW
        labels = dict(c.Status.choices)
        self.fields["new_status"].choices = [("", f"— değiştirme (şu an: {labels[current]}) —")] + [
            (s, labels[s]) for s in services.allowed_next(current)
        ]

    def clean(self):
        data = super().clean()
        to = data.get("new_status")
        if to in services.NEEDS_REASON and not (data.get("transition_note") or "").strip():
            self.add_error("transition_note", "Kapatma nedeni zorunlu.")
        return data

    def save(self, commit=True):
        obj = super().save(commit=commit)
        to = self.cleaned_data.get("new_status")
        if commit and to:
            try:
                services.transition(obj, to, actor=self.for_user, note=self.cleaned_data.get("transition_note", ""))
            except (ValidationError, PermissionDenied) as e:
                # Form doğrulamasından sonra yarış durumu: kullanıcıya ilet
                raise ValidationError(str(e)) from e
        return obj


class PreQuoteAdminForm(WagtailAdminModelForm):
    """Gönderilmiş teklif kilitlidir (müşterinin gördüğü belge değişmez); düzeltme yeni sürümle yapılır."""

    def clean(self):
        data = super().clean()
        if self.instance.pk and not self.instance.is_editable:
            raise ValidationError(
                f"Bu teklif {self.instance.get_status_display().lower()}; değiştirilemez. "
                "Düzeltmek için 'Yeni sürüm aç' düğmesini kullanın."
            )
        return data
