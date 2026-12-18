// OTOMATİK ÜRETİLİR: elle düzenlemeyin. `npm run kb` (scripts/kb-build.mjs)
import type { ExpertSource, KbEntry } from "./types";

import e_dunya_bankasi_destekli_3_milyon_tl_kredi from "../../../content/kentsel-donusum/bilgi-bankasi/dunya-bankasi-destekli-3-milyon-tl-kredi.json";
import e_hak_sahipleri_rehberi from "../../../content/kentsel-donusum/bilgi-bankasi/hak-sahipleri-rehberi.json";
import e_harc_ve_vergi_muafiyetleri from "../../../content/kentsel-donusum/bilgi-bankasi/harc-ve-vergi-muafiyetleri.json";
import e_kentsel_donusum_sureci_adim_adim from "../../../content/kentsel-donusum/bilgi-bankasi/kentsel-donusum-sureci-adim-adim.json";
import e_kira_yardimi from "../../../content/kentsel-donusum/bilgi-bankasi/kira-yardimi.json";
import e_malik_karari_salt_cogunluk from "../../../content/kentsel-donusum/bilgi-bankasi/malik-karari-salt-cogunluk.json";
import e_muteahhit_sozlesmesinde_dikkat_edilecekler from "../../../content/kentsel-donusum/bilgi-bankasi/muteahhit-sozlesmesinde-dikkat-edilecekler.json";
import e_riskli_yapi_tespiti_nasil_yapilir from "../../../content/kentsel-donusum/bilgi-bankasi/riskli-yapi-tespiti-nasil-yapilir.json";
import e_riskli_yapi_tespitine_itiraz from "../../../content/kentsel-donusum/bilgi-bankasi/riskli-yapi-tespitine-itiraz.json";
import e_tahliye_ve_yikim_sureci from "../../../content/kentsel-donusum/bilgi-bankasi/tahliye-ve-yikim-sureci.json";
import e_yarisi_bizden_hibe_ve_kredi from "../../../content/kentsel-donusum/bilgi-bankasi/yarisi-bizden-hibe-ve-kredi.json";
import s_av_busrakiraz from "../../../content/kentsel-donusum/kaynaklar/av-busrakiraz.json";

export const ALL_ENTRIES = [e_dunya_bankasi_destekli_3_milyon_tl_kredi, e_hak_sahipleri_rehberi, e_harc_ve_vergi_muafiyetleri, e_kentsel_donusum_sureci_adim_adim, e_kira_yardimi, e_malik_karari_salt_cogunluk, e_muteahhit_sozlesmesinde_dikkat_edilecekler, e_riskli_yapi_tespiti_nasil_yapilir, e_riskli_yapi_tespitine_itiraz, e_tahliye_ve_yikim_sureci, e_yarisi_bizden_hibe_ve_kredi] as unknown as KbEntry[];
export const ALL_EXPERT_SOURCES = [s_av_busrakiraz] as unknown as ExpertSource[];
