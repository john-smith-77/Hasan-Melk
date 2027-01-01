export type DealType = "sale" | "rent" | "full_mortgage";
export type PropertyType = "apartment" | "house" | "land" | "commercial" | "office";
export type ListingStatus = "draft" | "pending" | "active" | "rejected" | "closed" | "archived";

export interface User {
  id: number;
  phone: string;
  full_name: string;
  national_id: string;
  is_staff: boolean;
  is_phone_verified: boolean;
  date_joined?: string;
}

export interface MiniCity {
  id: number;
  name: string;
  slug: string;
  province: string;
}

export interface MiniDistrict {
  id: number;
  number: number;
  name: string;
  slug: string;
}

export interface MiniNeighborhood {
  id: number;
  name: string;
  slug: string;
}

export interface Neighborhood extends MiniNeighborhood {
  latitude: string | null;
  longitude: string | null;
}

export interface District extends MiniDistrict {
  label: string;
  latitude: string | null;
  longitude: string | null;
  neighborhoods: Neighborhood[];
}

export interface City extends MiniCity {
  province: string;
  latitude: string | null;
  longitude: string | null;
  districts: District[];
}

export interface LocationsResponse {
  cities: City[];
}

export interface MiniAgency {
  id: number;
  name: string;
  slug: string;
  phone: string;
  is_verified: boolean;
  is_own_branch: boolean;
  logo_url: string | null;
}

export interface Listing {
  id: number;
  slug: string;
  title: string;
  deal_type: DealType;
  deal_type_label: string;
  property_type: PropertyType;
  property_type_label: string;
  status: ListingStatus;
  status_label: string;
  closure: string;
  closure_label: string;
  is_expired: boolean;
  area: number;
  bedrooms: number | null;
  floor: number | null;
  has_parking: boolean;
  has_elevator: boolean;
  has_storage: boolean;
  has_balcony: boolean;
  sale_price: number | null;
  deposit: number | null;
  monthly_rent: number | null;
  negotiable: boolean;
  price_per_sqm: number | null;
  is_featured: boolean;
  is_investment: boolean;
  investment_price_good: boolean;
  investment_growth_potential: boolean;
  investment_note: string;
  is_verified: boolean;
  verification_level: string;
  verification_level_label: string;
  is_favorited: boolean;
  favorites_count: number;
  cover_image: string | null;
  image_count: number;
  city: MiniCity;
  district: MiniDistrict;
  neighborhood: MiniNeighborhood | null;
  latitude: string | null;
  longitude: string | null;
  agency: MiniAgency | null;
  owner_display: string;
  published_at: string | null;
  created_at: string;
  expires_at: string | null;
  views_count: number;
  rejection_reason: string;
  can_manage: boolean;
}

export interface ListingImage {
  id: number;
  url: string;
  is_cover: boolean;
  order: number;
}

export interface ListingDetail extends Listing {
  description: string;
  land_area: number | null;
  bathrooms: number | null;
  total_floors: number | null;
  units_per_floor: number | null;
  build_year: number | null;
  renovation: string;
  renovation_label: string;
  document_type: string;
  document_type_label: string;
  amenities: string[];
  images: ListingImage[];
  address: string | null;
  latitude: string | null;
  longitude: string | null;
  owner_phone: string | null;
  leads_count: number | null;
  submitted_at: string | null;
  closed_at: string | null;
  updated_at: string;
}

export interface ListingModeration extends ListingDetail {
  owner_full_name: string;
  owner_phone_number: string;
  owner_id: number;
}

export interface Paginated<T> {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface TopDistrict {
  id: number;
  number: number;
  name: string;
  label: string;
  slug: string;
  city_id: number;
  city_name: string;
  city_slug: string;
  listing_count: number;
  cover_image: string | null;
}

export interface TopCity {
  id: number;
  name: string;
  slug: string;
  province: string;
  listing_count: number;
  cover_image: string | null;
}

export interface HomeStats {
  active_listings: number;
  verified_agencies: number;
  cities: number;
  districts: number;
  neighborhoods: number;
  total_leads: number;
  investment_listings: number;
}

export interface InvestmentOverview {
  total: number;
  price_good: number;
  growth: number;
  cities_count: number;
}

export interface HomeData {
  featured: Listing[];
  latest: Listing[];
  top_districts: TopDistrict[];
  top_cities: TopCity[];
  stats: HomeStats;
}

export interface AssistantChip {
  key: string;
  label: string;
}

export interface AssistantNearbyFilter {
  kind: string;
  kind_label: string;
  max_distance_m: number;
}

export interface AssistantNearestAmenity {
  kind: string;
  kind_label: string;
  name: string;
  distance_m: number;
  distance_label: string;
  max_distance_m: number;
}

export interface AssistantFilters {
  deal_type: DealType | null;
  property_types: PropertyType[];
  city_slug: string | null;
  city_name: string | null;
  province: string | null;
  district_slug: string | null;
  district_name: string | null;
  district_number: number | null;
  neighborhood_slug: string | null;
  neighborhood_name: string | null;
  min_bedrooms: number | null;
  min_area: number | null;
  max_area: number | null;
  area_target: number | null;
  min_sale_price: number | null;
  max_sale_price: number | null;
  min_deposit: number | null;
  max_deposit: number | null;
  min_monthly_rent: number | null;
  max_monthly_rent: number | null;
  features: string[];
  verified: boolean;
  featured: boolean;
  investment: boolean;
  investment_tag: "price" | "growth" | null;
  renovation: string | null;
  nearby: string[];
  nearby_max_distance_m: number | null;
  sort: string;
}

export interface AssistantInterpretation {
  summary: string;
  filters: AssistantFilters;
  chips: AssistantChip[];
  nearby: AssistantNearbyFilter[];
  sort: string;
  sort_label: string;
  notes?: string[];
}

export interface AssistantListing extends Listing {
  match_score: number;
  match_reasons: string[];
  nearest_amenity: AssistantNearestAmenity | null;
  nearest_amenities: AssistantNearestAmenity[];
}

export interface AssistantResponse {
  query: string;
  interpretation: AssistantInterpretation;
  count: number;
  total: number;
  limit: number;
  relaxed: boolean;
  relaxed_labels: string[];
  effective_filters: Partial<AssistantFilters>;
  results: AssistantListing[];
  search_query: string;
  engine: "local" | "local+ai" | string;
  ai_enabled: boolean;
  suggestions: string[];
}

export interface AssistantMeta {
  examples: string[];
  engine: string;
  ai_enabled: boolean;
  amenity_kinds: { value: string; label: string }[];
  limits: {
    max_query_length: number;
    default_limit: number;
    max_limit: number;
    default_nearby_distance_m: number;
  };
}

export interface AgencyPublic {
  id: number;
  name: string;
  slug: string;
  city_name: string;
  city_slug: string;
  phone: string;
  address: string;
  bio: string;
  logo_url: string | null;
  license_number: string;
  is_verified: boolean;
  is_own_branch: boolean;
  working_hours: string;
  services: string[];
  latitude: string | null;
  longitude: string | null;
  active_listings_count: number;
  verified_at: string | null;
  created_at: string;
}

export interface BranchPublic {
  id: number;
  name: string;
  slug: string;
  city_name: string;
  city_slug: string;
  phone: string;
  address: string;
  bio: string;
  logo_url: string | null;
  license_number: string;
  is_verified: boolean;
  is_own_branch: boolean;
  working_hours: string;
  services: string[];
  latitude: string | null;
  longitude: string | null;
  active_listings_count: number;
  verified_at: string | null;
  created_at: string;
}

export interface AgencyMe extends AgencyPublic {
  city_id: number;
  license_image_url: string | null;
  status: "pending" | "verified" | "rejected" | "suspended";
  status_label: string;
  rejection_reason: string;
  owner_name: string;
  owner_phone: string;
  updated_at: string;
}

export interface MyAgencyResponse {
  agency: AgencyMe | null;
  role: string | null;
  role_label: string | null;
}

export interface LeadListing {
  id: number;
  slug: string;
  title: string;
  deal_type: DealType;
  deal_type_label: string;
  cover_image: string | null;
  city_name: string;
  district_name: string;
}

export interface Lead {
  id: number;
  listing: LeadListing;
  type: "contact" | "viewing";
  type_label: string;
  full_name: string;
  phone: string;
  message: string;
  preferred_date: string | null;
  preferred_time: string;
  status: "new" | "contacted" | "closed";
  status_label: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardSummary {
  user: { id: number; full_name: string; phone: string; is_staff: boolean };
  listings: {
    total: number;
    active: number;
    pending: number;
    draft: number;
    rejected: number;
    closed: number;
  };
  total_views: number;
  new_leads: number;
  favorites_count: number;
  saved_searches_count: number;
  agency: {
    id: number;
    name: string;
    slug: string;
    status: string;
    status_label: string;
    role: string;
    role_label: string;
  } | null;
  recent_listings: Listing[];
  recent_leads: Lead[];
}

export interface SavedSearch {
  id: number;
  title: string;
  query: string;
  alerts_enabled: boolean;
  created_at: string;
}

export interface ModerationLog {
  id: number;
  action: string;
  note: string;
  listing_title: string;
  actor_name: string;
  created_at: string;
}

export interface ModerationSummary {
  pending_listings: number;
  pending_agencies: number;
  new_reports: number;
  active_listings: number;
  total_listings: number;
  verified_agencies: number;
  total_users: number;
  recent_logs: ModerationLog[];
}

export interface ReportAdmin {
  id: number;
  listing: number;
  listing_title: string;
  listing_slug: string;
  listing_status: string;
  listing_cover: string | null;
  reporter: number | null;
  reporter_phone: string;
  reason: string;
  reason_label: string;
  description: string;
  status: "new" | "reviewed" | "dismissed";
  status_label: string;
  admin_note: string;
  created_at: string;
  reviewed_at: string | null;
  reviewed_by_name: string;
}

export interface ApiFieldErrors {
  [key: string]: string | string[];
}

export type ConsultationTopic = "buy" | "sell" | "rent" | "investment" | "legal" | "valuation";
export type ConsultationChannel = "phone" | "in_person" | "online";
export type ConsultationPreferredTime = "any" | "morning" | "afternoon" | "evening";
export type ConsultationStatus = "new" | "contacted" | "scheduled" | "completed" | "cancelled";

export interface ConsultationOption<T extends string = string> {
  value: T;
  label: string;
}

export interface ConsultationMeta {
  topics: ConsultationOption<ConsultationTopic>[];
  channels: ConsultationOption<ConsultationChannel>[];
  preferred_times: ConsultationOption<ConsultationPreferredTime>[];
  statuses: ConsultationOption<ConsultationStatus>[];
  response_time: string;
  support_hours: string;
  support_phone: string;
}

export interface ConsultationRequest {
  id: number;
  tracking_code: string;
  full_name: string;
  phone: string;
  topic: ConsultationTopic;
  topic_label: string;
  city: number | null;
  city_name: string;
  preferred_channel: ConsultationChannel;
  preferred_channel_label: string;
  preferred_time: ConsultationPreferredTime;
  preferred_time_label: string;
  preferred_date: string | null;
  budget: string;
  message: string;
  status: ConsultationStatus;
  status_label: string;
  admin_note: string;
  created_at: string;
  updated_at: string;
}

export interface ConsultationListResponse extends Paginated<ConsultationRequest> {
  counts: Record<ConsultationStatus, number>;
}

export type SupportCategory =
  | "account"
  | "listing"
  | "agency"
  | "consultation"
  | "report"
  | "technical"
  | "suggestion"
  | "other";
export type SupportStatus = "new" | "in_progress" | "resolved" | "closed";

export interface SupportMeta {
  categories: ConsultationOption<SupportCategory>[];
  statuses: ConsultationOption<SupportStatus>[];
  response_time: string;
  support_hours: string;
  support_phone: string;
  support_email: string;
}

export interface SupportTicket {
  id: number;
  tracking_code: string;
  full_name: string;
  phone: string;
  category: SupportCategory;
  category_label: string;
  subject: string;
  message: string;
  status: SupportStatus;
  status_label: string;
  admin_note: string;
  created_at: string;
  updated_at: string;
}

export interface SupportTrackTicket {
  tracking_code: string;
  category: SupportCategory;
  category_label: string;
  subject: string;
  status: SupportStatus;
  status_label: string;
  created_at: string;
  updated_at: string;
}

export interface SupportListResponse extends Paginated<SupportTicket> {
  counts: Record<SupportStatus, number>;
}
