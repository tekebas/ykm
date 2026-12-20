// OTOMATİK ÜRETİLİR: elle düzenlemeyin. `npm run kb` (scripts/kb-build.mjs)
import type { ExpertSource, KbEntry, KbTranslation } from "./types";

import e_anlasmayan_malikin_hissesi_nasil_satilir from "../../../content/kentsel-donusum/bilgi-bankasi/anlasmayan-malikin-hissesi-nasil-satilir.json";
import e_ayni_parselde_birden_fazla_bina_kentsel_donusum from "../../../content/kentsel-donusum/bilgi-bankasi/ayni-parselde-birden-fazla-bina-kentsel-donusum.json";
import e_binam_riskli_yapi_mi_nasil_ogrenirim from "../../../content/kentsel-donusum/bilgi-bankasi/binam-riskli-yapi-mi-nasil-ogrenirim.json";
import e_binayi_bosaltmayan_olursa_ne_olur from "../../../content/kentsel-donusum/bilgi-bankasi/binayi-bosaltmayan-olursa-ne-olur.json";
import e_dukkan_ve_is_yeri_sahipleri_kentsel_donusum from "../../../content/kentsel-donusum/bilgi-bankasi/dukkan-ve-is-yeri-sahipleri-kentsel-donusum.json";
import e_dunya_bankasi_destekli_3_milyon_tl_kredi from "../../../content/kentsel-donusum/bilgi-bankasi/dunya-bankasi-destekli-3-milyon-tl-kredi.json";
import e_ev_sahibi_kentsel_donusum_icin_kiraciyi_nasil_cikarir from "../../../content/kentsel-donusum/bilgi-bankasi/ev-sahibi-kentsel-donusum-icin-kiraciyi-nasil-cikarir.json";
import e_evde_oturmayan_ev_sahibi_kira_yardimi_alabilir_mi from "../../../content/kentsel-donusum/bilgi-bankasi/evde-oturmayan-ev-sahibi-kira-yardimi-alabilir-mi.json";
import e_guclendirme_mi_yeniden_yapim_mi from "../../../content/kentsel-donusum/bilgi-bankasi/guclendirme-mi-yeniden-yapim-mi.json";
import e_hak_sahipleri_rehberi from "../../../content/kentsel-donusum/bilgi-bankasi/hak-sahipleri-rehberi.json";
import e_harc_ve_vergi_muafiyetleri from "../../../content/kentsel-donusum/bilgi-bankasi/harc-ve-vergi-muafiyetleri.json";
import e_hisseli_veya_miras_kalan_dairede_kentsel_donusum from "../../../content/kentsel-donusum/bilgi-bankasi/hisseli-veya-miras-kalan-dairede-kentsel-donusum.json";
import e_ipotekli_hacizli_daire_kentsel_donusum from "../../../content/kentsel-donusum/bilgi-bankasi/ipotekli-hacizli-daire-kentsel-donusum.json";
import e_istanbulda_kentsel_donusum_icin_nereye_basvurulur from "../../../content/kentsel-donusum/bilgi-bankasi/istanbulda-kentsel-donusum-icin-nereye-basvurulur.json";
import e_kat_irtifaki_ne_zaman_kurulur from "../../../content/kentsel-donusum/bilgi-bankasi/kat-irtifaki-ne-zaman-kurulur.json";
import e_kentsel_donusum_baskanligi_ve_il_mudurlugu_ne_yapar from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusum-baskanligi-ve-il-mudurlugu-ne-yapar.json";
import e_kentsel_donusum_islemlerine_karsi_dava from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusum-islemlerine-karsi-dava.json";
import e_kentsel_donusum_kira_yardimi_ne_kadar from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusum-kira-yardimi-ne-kadar.json";
import e_kentsel_donusum_ne_kadar_surer from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusum-ne-kadar-surer.json";
import e_kentsel_donusum_sureci_adim_adim from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusum-sureci-adim-adim.json";
import e_kentsel_donusum_toplantisi_nasil_yapilir from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusum-toplantisi-nasil-yapilir.json";
import e_kentsel_donusumde_devlet_destegi_ne_kadar from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-devlet-destegi-ne-kadar.json";
import e_kentsel_donusumde_kac_metrekare_daire_alirim from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-kac-metrekare-daire-alirim.json";
import e_kentsel_donusumde_kiracinin_haklari from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-kiracinin-haklari.json";
import e_kentsel_donusumde_muteahhit_nasil_secilir from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-muteahhit-nasil-secilir.json";
import e_kentsel_donusumde_para_oder_miyim from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-para-oder-miyim.json";
import e_kentsel_donusumde_tapu_islemleri from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-tapu-islemleri.json";
import e_kentsel_donusumde_tasinma_yardimi_ne_kadar from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-tasinma-yardimi-ne-kadar.json";
import e_kentsel_donusumu_istemeyen_malik_olursa from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusumu-istemeyen-malik-olursa.json";
import e_kira_yardimi_basvurusu_nasil_yapilir from "../../../content/kentsel-donusum/bilgi-bankasi/kira-yardimi-basvurusu-nasil-yapilir.json";
import e_kira_yardimi_mi_faiz_destegi_mi from "../../../content/kentsel-donusum/bilgi-bankasi/kira-yardimi-mi-faiz-destegi-mi.json";
import e_kira_yardimi_ne_zaman_baslar_ne_zaman_yatar from "../../../content/kentsel-donusum/bilgi-bankasi/kira-yardimi-ne-zaman-baslar-ne-zaman-yatar.json";
import e_kira_yardimi from "../../../content/kentsel-donusum/bilgi-bankasi/kira-yardimi.json";
import e_kira_yardimini_kimler_alabilir from "../../../content/kentsel-donusum/bilgi-bankasi/kira-yardimini-kimler-alabilir.json";
import e_malik_karari_salt_cogunluk from "../../../content/kentsel-donusum/bilgi-bankasi/malik-karari-salt-cogunluk.json";
import e_muteahhidin_borcu_yuzunden_arsaya_haciz_gelir_mi from "../../../content/kentsel-donusum/bilgi-bankasi/muteahhidin-borcu-yuzunden-arsaya-haciz-gelir-mi.json";
import e_muteahhit_insaata_baslamazsa_sozlesme_feshi from "../../../content/kentsel-donusum/bilgi-bankasi/muteahhit-insaata-baslamazsa-sozlesme-feshi.json";
import e_muteahhit_kendi_payindaki_daireleri_ne_zaman_satabilir from "../../../content/kentsel-donusum/bilgi-bankasi/muteahhit-kendi-payindaki-daireleri-ne-zaman-satabilir.json";
import e_muteahhit_sozlesmesinde_dikkat_edilecekler from "../../../content/kentsel-donusum/bilgi-bankasi/muteahhit-sozlesmesinde-dikkat-edilecekler.json";
import e_riskli_yapi_riskli_alan_rezerv_yapi_alani_farki from "../../../content/kentsel-donusum/bilgi-bankasi/riskli-yapi-riskli-alan-rezerv-yapi-alani-farki.json";
import e_riskli_yapi_serhi_nasil_kaldirilir from "../../../content/kentsel-donusum/bilgi-bankasi/riskli-yapi-serhi-nasil-kaldirilir.json";
import e_riskli_yapi_tespiti_nasil_yapilir from "../../../content/kentsel-donusum/bilgi-bankasi/riskli-yapi-tespiti-nasil-yapilir.json";
import e_riskli_yapi_tespitine_itiraz from "../../../content/kentsel-donusum/bilgi-bankasi/riskli-yapi-tespitine-itiraz.json";
import e_riskli_yapi_tespitinin_masrafini_kim_oder from "../../../content/kentsel-donusum/bilgi-bankasi/riskli-yapi-tespitinin-masrafini-kim-oder.json";
import e_riskli_yapida_elektrik_su_dogalgaz_kesilir_mi from "../../../content/kentsel-donusum/bilgi-bankasi/riskli-yapida-elektrik-su-dogalgaz-kesilir-mi.json";
import e_tahliye_ve_yikim_sureci from "../../../content/kentsel-donusum/bilgi-bankasi/tahliye-ve-yikim-sureci.json";
import e_tapusuz_ev_gecekondu_kira_yardimi from "../../../content/kentsel-donusum/bilgi-bankasi/tapusuz-ev-gecekondu-kira-yardimi.json";
import e_tek_malik_riskli_yapi_tespiti_yaptirabilir_mi from "../../../content/kentsel-donusum/bilgi-bankasi/tek-malik-riskli-yapi-tespiti-yaptirabilir-mi.json";
import e_yapi_kayit_belgeli_bina_kentsel_donusum from "../../../content/kentsel-donusum/bilgi-bankasi/yapi-kayit-belgeli-bina-kentsel-donusum.json";
import e_yarisi_bizden_hibe_ve_kredi from "../../../content/kentsel-donusum/bilgi-bankasi/yarisi-bizden-hibe-ve-kredi.json";
import e_yeni_binada_iskan_ne_zaman_alinir from "../../../content/kentsel-donusum/bilgi-bankasi/yeni-binada-iskan-ne-zaman-alinir.json";
import e_yikim_ruhsati_nasil_alinir from "../../../content/kentsel-donusum/bilgi-bankasi/yikim-ruhsati-nasil-alinir.json";
import s_av_busrakiraz from "../../../content/kentsel-donusum/kaynaklar/av-busrakiraz.json";

export const ALL_ENTRIES = [e_anlasmayan_malikin_hissesi_nasil_satilir, e_ayni_parselde_birden_fazla_bina_kentsel_donusum, e_binam_riskli_yapi_mi_nasil_ogrenirim, e_binayi_bosaltmayan_olursa_ne_olur, e_dukkan_ve_is_yeri_sahipleri_kentsel_donusum, e_dunya_bankasi_destekli_3_milyon_tl_kredi, e_ev_sahibi_kentsel_donusum_icin_kiraciyi_nasil_cikarir, e_evde_oturmayan_ev_sahibi_kira_yardimi_alabilir_mi, e_guclendirme_mi_yeniden_yapim_mi, e_hak_sahipleri_rehberi, e_harc_ve_vergi_muafiyetleri, e_hisseli_veya_miras_kalan_dairede_kentsel_donusum, e_ipotekli_hacizli_daire_kentsel_donusum, e_istanbulda_kentsel_donusum_icin_nereye_basvurulur, e_kat_irtifaki_ne_zaman_kurulur, e_kentsel_donusum_baskanligi_ve_il_mudurlugu_ne_yapar, e_kentsel_donusum_islemlerine_karsi_dava, e_kentsel_donusum_kira_yardimi_ne_kadar, e_kentsel_donusum_ne_kadar_surer, e_kentsel_donusum_sureci_adim_adim, e_kentsel_donusum_toplantisi_nasil_yapilir, e_kentsel_donusumde_devlet_destegi_ne_kadar, e_kentsel_donusumde_kac_metrekare_daire_alirim, e_kentsel_donusumde_kiracinin_haklari, e_kentsel_donusumde_muteahhit_nasil_secilir, e_kentsel_donusumde_para_oder_miyim, e_kentsel_donusumde_tapu_islemleri, e_kentsel_donusumde_tasinma_yardimi_ne_kadar, e_kentsel_donusumu_istemeyen_malik_olursa, e_kira_yardimi_basvurusu_nasil_yapilir, e_kira_yardimi_mi_faiz_destegi_mi, e_kira_yardimi_ne_zaman_baslar_ne_zaman_yatar, e_kira_yardimi, e_kira_yardimini_kimler_alabilir, e_malik_karari_salt_cogunluk, e_muteahhidin_borcu_yuzunden_arsaya_haciz_gelir_mi, e_muteahhit_insaata_baslamazsa_sozlesme_feshi, e_muteahhit_kendi_payindaki_daireleri_ne_zaman_satabilir, e_muteahhit_sozlesmesinde_dikkat_edilecekler, e_riskli_yapi_riskli_alan_rezerv_yapi_alani_farki, e_riskli_yapi_serhi_nasil_kaldirilir, e_riskli_yapi_tespiti_nasil_yapilir, e_riskli_yapi_tespitine_itiraz, e_riskli_yapi_tespitinin_masrafini_kim_oder, e_riskli_yapida_elektrik_su_dogalgaz_kesilir_mi, e_tahliye_ve_yikim_sureci, e_tapusuz_ev_gecekondu_kira_yardimi, e_tek_malik_riskli_yapi_tespiti_yaptirabilir_mi, e_yapi_kayit_belgeli_bina_kentsel_donusum, e_yarisi_bizden_hibe_ve_kredi, e_yeni_binada_iskan_ne_zaman_alinir, e_yikim_ruhsati_nasil_alinir] as unknown as KbEntry[];
export const ALL_EXPERT_SOURCES = [s_av_busrakiraz] as unknown as ExpertSource[];
/** Çeviriler: dil → Türkçe slug → çeviri */
export const KB_TRANSLATIONS = {
  en: {  },
  ar: {  },
} as unknown as Record<"en" | "ar", Record<string, KbTranslation>>;
