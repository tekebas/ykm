// OTOMATİK ÜRETİLİR: elle düzenlemeyin. `npm run kb` (scripts/kb-build.mjs)
import type { ExpertSource, KbEntry } from "./types";

import e_dunya_bankasi_destekli_3_milyon_tl_kredi from "../../../content/kentsel-donusum/bilgi-bankasi/dunya-bankasi-destekli-3-milyon-tl-kredi.json";
import e_guclendirme_mi_yeniden_yapim_mi from "../../../content/kentsel-donusum/bilgi-bankasi/guclendirme-mi-yeniden-yapim-mi.json";
import e_hak_sahipleri_rehberi from "../../../content/kentsel-donusum/bilgi-bankasi/hak-sahipleri-rehberi.json";
import e_harc_ve_vergi_muafiyetleri from "../../../content/kentsel-donusum/bilgi-bankasi/harc-ve-vergi-muafiyetleri.json";
import e_ipotekli_hacizli_daire_kentsel_donusum from "../../../content/kentsel-donusum/bilgi-bankasi/ipotekli-hacizli-daire-kentsel-donusum.json";
import e_istanbulda_kentsel_donusum_icin_nereye_basvurulur from "../../../content/kentsel-donusum/bilgi-bankasi/istanbulda-kentsel-donusum-icin-nereye-basvurulur.json";
import e_kentsel_donusum_ne_kadar_surer from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusum-ne-kadar-surer.json";
import e_kentsel_donusum_sureci_adim_adim from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusum-sureci-adim-adim.json";
import e_kentsel_donusumde_kac_metrekare_daire_alirim from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-kac-metrekare-daire-alirim.json";
import e_kentsel_donusumde_kiracinin_haklari from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-kiracinin-haklari.json";
import e_kentsel_donusumde_para_oder_miyim from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-para-oder-miyim.json";
import e_kentsel_donusumde_tapu_islemleri from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-tapu-islemleri.json";
import e_kentsel_donusumu_istemeyen_malik_olursa from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusumu-istemeyen-malik-olursa.json";
import e_kira_yardimi from "../../../content/kentsel-donusum/bilgi-bankasi/kira-yardimi.json";
import e_malik_karari_salt_cogunluk from "../../../content/kentsel-donusum/bilgi-bankasi/malik-karari-salt-cogunluk.json";
import e_muteahhit_insaata_baslamazsa_sozlesme_feshi from "../../../content/kentsel-donusum/bilgi-bankasi/muteahhit-insaata-baslamazsa-sozlesme-feshi.json";
import e_muteahhit_sozlesmesinde_dikkat_edilecekler from "../../../content/kentsel-donusum/bilgi-bankasi/muteahhit-sozlesmesinde-dikkat-edilecekler.json";
import e_riskli_yapi_riskli_alan_rezerv_yapi_alani_farki from "../../../content/kentsel-donusum/bilgi-bankasi/riskli-yapi-riskli-alan-rezerv-yapi-alani-farki.json";
import e_riskli_yapi_tespiti_nasil_yapilir from "../../../content/kentsel-donusum/bilgi-bankasi/riskli-yapi-tespiti-nasil-yapilir.json";
import e_riskli_yapi_tespitine_itiraz from "../../../content/kentsel-donusum/bilgi-bankasi/riskli-yapi-tespitine-itiraz.json";
import e_tahliye_ve_yikim_sureci from "../../../content/kentsel-donusum/bilgi-bankasi/tahliye-ve-yikim-sureci.json";
import e_yapi_kayit_belgeli_bina_kentsel_donusum from "../../../content/kentsel-donusum/bilgi-bankasi/yapi-kayit-belgeli-bina-kentsel-donusum.json";
import e_yarisi_bizden_hibe_ve_kredi from "../../../content/kentsel-donusum/bilgi-bankasi/yarisi-bizden-hibe-ve-kredi.json";
import s_av_busrakiraz from "../../../content/kentsel-donusum/kaynaklar/av-busrakiraz.json";

export const ALL_ENTRIES = [e_dunya_bankasi_destekli_3_milyon_tl_kredi, e_guclendirme_mi_yeniden_yapim_mi, e_hak_sahipleri_rehberi, e_harc_ve_vergi_muafiyetleri, e_ipotekli_hacizli_daire_kentsel_donusum, e_istanbulda_kentsel_donusum_icin_nereye_basvurulur, e_kentsel_donusum_ne_kadar_surer, e_kentsel_donusum_sureci_adim_adim, e_kentsel_donusumde_kac_metrekare_daire_alirim, e_kentsel_donusumde_kiracinin_haklari, e_kentsel_donusumde_para_oder_miyim, e_kentsel_donusumde_tapu_islemleri, e_kentsel_donusumu_istemeyen_malik_olursa, e_kira_yardimi, e_malik_karari_salt_cogunluk, e_muteahhit_insaata_baslamazsa_sozlesme_feshi, e_muteahhit_sozlesmesinde_dikkat_edilecekler, e_riskli_yapi_riskli_alan_rezerv_yapi_alani_farki, e_riskli_yapi_tespiti_nasil_yapilir, e_riskli_yapi_tespitine_itiraz, e_tahliye_ve_yikim_sureci, e_yapi_kayit_belgeli_bina_kentsel_donusum, e_yarisi_bizden_hibe_ve_kredi] as unknown as KbEntry[];
export const ALL_EXPERT_SOURCES = [s_av_busrakiraz] as unknown as ExpertSource[];
