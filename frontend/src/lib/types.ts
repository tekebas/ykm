export type Image = { url: string; width: number; height: number; alt: string } | null;

export type StreamBlock<T = Record<string, unknown>> = { type: string; id: string; value: T };

export type PageMeta = {
  type: string;
  html_url: string | null;
  slug: string;
  first_published_at: string | null;
  last_published_at?: string | null;
  parent?: { id: number; meta: { type: string }; title: string } | null;
};

export type BasePage = {
  id: number;
  title: string;
  meta: PageMeta & { seo_title: string; search_description: string };
  og_image: Image;
  noindex: boolean;
  last_reviewed: string | null;
  search_description: string;
};

export type HomePage = BasePage & { body: StreamBlock[] };
export type FlexPage = BasePage & {
  schema_type: "WebPage" | "AboutPage" | "ContactPage" | "FAQPage" | "Service";
  intro: string;
  hero_image?: Image;
  body: StreamBlock[];
};
export type DistrictRef = { name: string; slug: string; guide_path?: string | null } | null;
/** "" = durumu doğrulanmamış (künyede ve rozette gösterilmez). */
export type ProjectStatus = "ongoing" | "completed" | "planned" | "";
export type ProjectPage = BasePage & {
  status: ProjectStatus;
  is_demo: boolean;
  district: DistrictRef;
  neighbourhood: { name: string; slug: string } | null;
  summary: string;
  cover_image: Image;
  cover_thumb: Image;
  unit_count: number | null;
  unit_mix?: string;
  shop_count?: number | null;
  commercial_area?: number | null;
  block_count?: number | null;
  floor_count: number | null;
  floors_label?: string;
  parking_floors?: number | null;
  build_years?: string;
  started_on: string | null;
  delivered_on: string | null;
  delivery_type: string;
  gallery: StreamBlock[];
  floor_plans?: StreamBlock[];
  video_url: string;
  is_visualization: boolean;
  body: StreamBlock[];
};
export type ProjectIndexPage = BasePage & { intro: string };
export type DistrictIndexPage = BasePage & { intro: string; body: StreamBlock[] };
export type DistrictGuidePage = BasePage & {
  district: DistrictRef;
  answer_summary: string;
  body: StreamBlock[];
  faq: StreamBlock[];
  sources: string;
  nearby_guides?: { name: string; slug: string; path: string }[];
};
export type NeighbourhoodGuidePage = BasePage & { answer_summary: string; body: StreamBlock[] };

/** Onaya bağlı hukuki metnin yayındaki sürümü (SHA-256 parmak izi sihirbazdan geri gönderilir). */
export type LegalTextVersion = { version: string; content_hash: string; published_at: string | null; path: string | null };
export type LegalVersions = { aydinlatma: LegalTextVersion | null; acik_riza_pazarlama: LegalTextVersion | null };
export type LegalPage = BasePage & {
  legal_kind: "aydinlatma" | "acik_riza_pazarlama" | "cerez" | "gizlilik";
  intro: string;
  body: string;
  text_version: LegalTextVersion | null;
};

export type AnyPage =
  | HomePage
  | FlexPage
  | ProjectPage
  | ProjectIndexPage
  | DistrictIndexPage
  | DistrictGuidePage
  | NeighbourhoodGuidePage
  | LegalPage;

export type SiteInfo = {
  organization: {
    legal_name: string;
    brand_name: string;
    short_description: string;
    phone: string;
    whatsapp: string;
    email: string;
    address: { street_address: string; district: string; city: string; postal_code: string; country: string };
    geo: { lat: number; lng: number } | null;
    founding_year: number | null;
    opening_hours: string;
    same_as: string[];
    logo?: Image;
    share_image?: Image;
  };
  served_districts: { name: string; slug: string; guide_path: string | null }[];
  serves_all_istanbul?: boolean;
};
