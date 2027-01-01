import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ArrowUpDown,
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  CalendarDays,
  Car,
  Check,
  ChevronLeft,
  FileText,
  Layers,
  MapPin,
  Phone,
  Ruler,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  Warehouse,
  X,
} from "lucide-react";

import { FavoriteButton } from "@/components/favorite-button";
import { ContactCard } from "@/components/listing/contact-card";
import { ListingGallery } from "@/components/listing/listing-gallery";
import { OwnerEditLink } from "@/components/listing/owner-edit-link";
import { ListingCard } from "@/components/listing-card";
import { ListingMap } from "@/components/map/listing-map";
import { SectionHeading, VerifiedBadge } from "@/components/ui";
import { serverApiOrNull } from "@/lib/api";
import { DEAL_TAB_LABEL, PROPERTY_LABEL } from "@/lib/constants";
import { formatDateFa, formatNumber, truncate } from "@/lib/format";
import { bedroomsLabel, getListingPrice } from "@/lib/listings";
import type { Listing, ListingDetail, Paginated } from "@/lib/types";

export const dynamic = "force-dynamic";

const getListing = cache(async (slug: string) => {
  return serverApiOrNull<ListingDetail>(`/listings/${encodeURIComponent(slug)}/`);
});

const VERIFICATION_COPY: Record<string, string> = {
  phone: "شماره موبایل آگهی‌دهنده با کد یک‌بارمصرف تأیید شده است.",
  license: "پروانه کسب آژانس توسط تیم بررسی ایران ملک کنترل و تأیید شده است.",
  document: "مدارک مالکیت و اطلاعات ملک توسط تیم بررسی ایران ملک بررسی شده است.",
};

function siteOrigin() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getListing(decodeURIComponent(slug));
  if (!listing) {
    return { title: "آگهی یافت نشد", robots: { index: false, follow: false } };
  }
  const description = truncate(listing.description.replace(/\s+/g, " ").trim(), 160);
  const cover = listing.cover_image ? new URL(listing.cover_image, siteOrigin()).toString() : undefined;
  return {
    title: listing.title,
    description,
    alternates: { canonical: `/listing/${listing.slug}` },
    openGraph: {
      type: "article",
      title: listing.title,
      description,
      url: `/listing/${listing.slug}`,
      images: cover ? [{ url: cover, alt: listing.title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: listing.title,
      description,
      images: cover ? [cover] : undefined,
    },
  };
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = await getListing(decodeURIComponent(slug));
  if (!listing) notFound();

  const price = getListingPrice(listing);
  const isResidential = listing.property_type === "apartment" || listing.property_type === "house";
  const districtLabel =
    listing.city.slug === "tehran"
      ? `منطقه ${formatNumber(listing.district.number)} - ${listing.district.name}`
      : listing.district.name;
  const agencyHref = listing.agency
    ? listing.agency.is_own_branch
      ? `/branches/${encodeURIComponent(listing.agency.slug)}`
      : `/agencies/${encodeURIComponent(listing.agency.slug)}`
    : null;

  // Similar listings: same deal type and district first, then same city, then across Iran.
  const [districtResult, cityResult, fallbackResult] = await Promise.all([
    serverApiOrNull<Paginated<Listing>>(
      `/listings/?deal_type=${listing.deal_type}&city=${encodeURIComponent(listing.city.slug)}&district=${listing.district.id}&page_size=8&ordering=newest`,
    ),
    serverApiOrNull<Paginated<Listing>>(
      `/listings/?deal_type=${listing.deal_type}&city=${encodeURIComponent(listing.city.slug)}&page_size=8&ordering=newest`,
    ),
    serverApiOrNull<Paginated<Listing>>(
      `/listings/?deal_type=${listing.deal_type}&page_size=8&ordering=newest`,
    ),
  ]);
  const seen = new Set<number>([listing.id]);
  const similar: Listing[] = [];
  for (const item of [
    ...(districtResult?.results || []),
    ...(cityResult?.results || []),
    ...(fallbackResult?.results || []),
  ]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    similar.push(item);
    if (similar.length >= 4) break;
  }

  const floorText =
    listing.floor !== null
      ? `${formatNumber(listing.floor)}${listing.total_floors ? ` از ${formatNumber(listing.total_floors)}` : ""}`
      : "—";

  const specs: { label: string; value: string; icon: React.ReactNode }[] = [
    { label: "متراژ", value: `${formatNumber(listing.area)} متر مربع`, icon: <Ruler className="h-[18px] w-[18px]" /> },
  ];
  if (listing.land_area) {
    specs.push({ label: "متراژ زمین", value: `${formatNumber(listing.land_area)} متر مربع`, icon: <Layers className="h-[18px] w-[18px]" /> });
  }
  if (isResidential && listing.bedrooms !== null) {
    specs.push({ label: "اتاق خواب", value: bedroomsLabel(listing.bedrooms), icon: <BedDouble className="h-[18px] w-[18px]" /> });
  }
  if (listing.property_type === "apartment" && listing.floor !== null) {
    specs.push({ label: "طبقه", value: floorText, icon: <Building2 className="h-[18px] w-[18px]" /> });
  }
  if (listing.build_year) {
    specs.push({ label: "سال ساخت", value: formatNumber(listing.build_year), icon: <CalendarDays className="h-[18px] w-[18px]" /> });
  }
  if (listing.renovation_label) {
    specs.push({ label: "وضعیت بازسازی", value: listing.renovation_label, icon: <Sparkles className="h-[18px] w-[18px]" /> });
  }
  if (listing.document_type_label) {
    specs.push({ label: "نوع سند", value: listing.document_type_label, icon: <FileText className="h-[18px] w-[18px]" /> });
  }
  if (listing.bathrooms) {
    specs.push({ label: "سرویس بهداشتی", value: `${formatNumber(listing.bathrooms)} عدد`, icon: <Bath className="h-[18px] w-[18px]" /> });
  }
  if (listing.property_type === "office" && listing.floor !== null) {
    specs.push({ label: "طبقه", value: floorText, icon: <Building2 className="h-[18px] w-[18px]" /> });
  }

  const features = [
    { label: "پارکینگ", available: listing.has_parking, icon: <Car className="h-[18px] w-[18px]" /> },
    { label: "آسانسور", available: listing.has_elevator, icon: <ArrowUpDown className="h-[18px] w-[18px]" /> },
    { label: "انباری", available: listing.has_storage, icon: <Warehouse className="h-[18px] w-[18px]" /> },
    { label: "بالکن", available: listing.has_balcony, icon: <Sun className="h-[18px] w-[18px]" /> },
  ];

  const hasCoordinates = Boolean(listing.latitude && listing.longitude);
  const mapItems = hasCoordinates
    ? [
        {
          id: listing.id,
          slug: listing.slug,
          title: listing.title,
          latitude: Number(listing.latitude),
          longitude: Number(listing.longitude),
          priceLabel: price.primary,
          coverImage: listing.cover_image,
          isFeatured: listing.is_featured,
        },
      ]
    : [];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: listing.title,
    description: listing.description,
    url: `${siteOrigin()}/listing/${listing.slug}`,
    image: listing.images.map((image) => new URL(image.url, siteOrigin()).toString()),
    datePosted: listing.published_at || listing.created_at,
    ...(listing.deal_type === "sale" && listing.sale_price
      ? {
          offers: {
            "@type": "Offer",
            price: listing.sale_price * 10,
            priceCurrency: "IRR",
            availability: "https://schema.org/InStock",
            url: `${siteOrigin()}/listing/${listing.slug}`,
          },
        }
      : {}),
    accommodationCategory: PROPERTY_LABEL[listing.property_type] || listing.property_type_label,
    floorSize: { "@type": "QuantitativeValue", value: listing.area, unitCode: "MTK" },
    ...(listing.bedrooms !== null && isResidential ? { numberOfBedrooms: listing.bedrooms } : {}),
    address: {
      "@type": "PostalAddress",
      addressLocality: listing.city.name,
      addressRegion: listing.city.province || listing.city.name,
      addressCountry: "IR",
      streetAddress: `${listing.neighborhood?.name || listing.district.name}، ${districtLabel}`,
    },
    ...(hasCoordinates
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: Number(listing.latitude),
            longitude: Number(listing.longitude),
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: siteOrigin() },
      { "@type": "ListItem", position: 2, name: DEAL_TAB_LABEL[listing.deal_type], item: `${siteOrigin()}/search?deal_type=${listing.deal_type}` },
      { "@type": "ListItem", position: 3, name: listing.title, item: `${siteOrigin()}/listing/${listing.slug}` },
    ],
  };

  const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

  return (
    <div className="min-h-screen bg-[#faf9f6]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(breadcrumbJsonLd) }} />

      {/* Breadcrumb */}
      <div className="border-b border-slate-200/70 bg-white">
        <div className="container-page flex items-center gap-1.5 overflow-x-auto py-3.5 text-xs text-slate-500">
          <Link href="/" className="shrink-0 transition hover:text-brand">
            خانه
          </Link>
          <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
          <Link href="/search" className="shrink-0 transition hover:text-brand">
            جستجوی ملک
          </Link>
          <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
          <Link
            href={`/search?deal_type=${listing.deal_type}`}
            className="shrink-0 transition hover:text-brand"
          >
            {DEAL_TAB_LABEL[listing.deal_type]}
          </Link>
          <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate font-medium text-slate-700">{listing.title}</span>
        </div>
      </div>

      <div className="container-page py-6 lg:py-8">
        {listing.status !== "active" && listing.can_manage && (
          <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            وضعیت این آگهی «{listing.status_label}» است و برای عموم نمایش داده نمی‌شود.
          </div>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_380px]">
          {/* Main column */}
          <div className="min-w-0 space-y-5">
            <ListingGallery
              images={listing.images}
              title={listing.title}
              dealType={listing.deal_type}
              isFeatured={listing.is_featured}
              slug={listing.slug}
              isFavorited={listing.is_favorited}
              favoritesCount={listing.favorites_count}
            />

            <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                  {PROPERTY_LABEL[listing.property_type] || listing.property_type_label}
                </span>
                {listing.deal_type === "rent" && listing.monthly_rent && (
                  <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-bold text-brand">
                    ودیعه {formatNumber(listing.deposit)} تومان + اجاره ماهانه
                  </span>
                )}
                {listing.is_investment && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                    <TrendingUp className="h-3 w-3" />
                    فرصت سرمایه‌گذاری
                  </span>
                )}
                <VerifiedBadge level={listing.verification_level} label={listing.verification_level_label} />
                {listing.can_manage && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                    {listing.status_label}
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-xl font-black leading-[1.7] tracking-tight text-ink sm:text-2xl">
                {listing.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <MapPin className="h-4 w-4 text-brand" />
                  {listing.city.name}، {districtLabel}
                  {listing.neighborhood ? `، ${listing.neighborhood.name}` : ""}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <CalendarDays className="h-4 w-4" />
                  انتشار: {formatDateFa(listing.published_at || listing.created_at)}
                </span>
                <span className="text-xs text-slate-500">{formatNumber(listing.views_count)} بازدید</span>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-5">
                <FavoriteButton
                  variant="inline"
                  slug={listing.slug}
                  initialFavorited={listing.is_favorited}
                  initialCount={listing.favorites_count}
                />
                <OwnerEditLink slug={listing.slug} />
                <span className="mr-auto text-xs text-slate-400">
                  کد آگهی: {formatNumber(listing.id)}
                </span>
              </div>

              {listing.verification_level !== "none" && (
                <div className="mt-5 flex items-start gap-3 rounded-xl bg-emerald-50/70 p-3.5 ring-1 ring-emerald-100">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-sm font-bold text-emerald-900">{listing.verification_level_label}</p>
                    <p className="mt-1 text-xs leading-6 text-emerald-800/80">
                      {VERIFICATION_COPY[listing.verification_level] ||
                        "اطلاعات این آگهی توسط تیم بررسی ایران ملک کنترل شده است."}
                    </p>
                  </div>
                </div>
              )}
            </section>

            {listing.is_investment && (
              <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-base font-black text-emerald-900">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                      <TrendingUp className="h-4 w-4" />
                    </span>
                    تحلیل سرمایه‌گذاری ایران ملک
                  </h2>
                  <Link
                    href="/investment"
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 transition hover:underline"
                  >
                    مشاهده همه فرصت‌ها
                    <ArrowRight className="h-3.5 w-3.5 rotate-180" />
                  </Link>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {listing.investment_price_good && (
                    <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                      قیمت مناسب
                    </span>
                  )}
                  {listing.investment_growth_potential && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200">
                      <TrendingUp className="h-3 w-3" />
                      پتانسیل رشد قیمت در آینده
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm leading-8 text-emerald-950/85">
                  {listing.investment_note ||
                    "این آگهی پس از بررسی تیم ایران ملک به‌عنوان فرصت سرمایه‌گذاری انتخاب شده است؛ قیمت آن نسبت به میانگین منطقه مناسب ارزیابی شده یا پتانسیل رشد قیمت در آینده دارد."}
                </p>
                <p className="mt-3 rounded-xl bg-white/70 px-3.5 py-2.5 text-[11px] leading-6 text-emerald-900/70 ring-1 ring-emerald-100">
                  این تحلیل جنبه کارشناسی دارد و تضمین سود یا رشد قیمت نیست. پیش از معامله، ملک را حضوری بازدید کنید و وضعیت سند و قیمت منطقه را شخصاً بررسی کنید.
                </p>
              </section>
            )}

            {/* Specs */}
            <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-6">
              <h2 className="text-base font-black text-ink">مشخصات ملک</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {specs.map((item) => (
                  <div key={item.label} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3.5 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200/70">
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">{item.label}</p>
                      <p className="mt-0.5 truncate text-sm font-bold text-ink">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              {(isResidential || listing.has_parking || listing.has_elevator || listing.has_storage || listing.has_balcony) && (
                <div className="mt-5 border-t border-slate-100 pt-5">
                  <p className="mb-3 text-sm font-bold text-ink">امکانات و ویژگی‌ها</p>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {features.map((feature) => (
                      <div
                        key={feature.label}
                        className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ${
                          feature.available
                            ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-100"
                            : "bg-slate-50 text-slate-400"
                        }`}
                      >
                        {feature.icon}
                        <span className="flex-1">{feature.label}</span>
                        {feature.available ? (
                          <Check className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <X className="h-4 w-4 text-slate-300" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {listing.amenities.length > 0 && (
                <div className="mt-5 border-t border-slate-100 pt-5">
                  <p className="mb-3 text-sm font-bold text-ink">امکانات و تجهیزات</p>
                  <div className="flex flex-wrap gap-2">
                    {listing.amenities.map((amenity) => (
                      <span
                        key={amenity}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                      >
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Description */}
            <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-6">
              <h2 className="text-base font-black text-ink">توضیحات آگهی</h2>
              <p className="mt-4 whitespace-pre-line text-sm leading-8 text-slate-700">{listing.description}</p>
              <p className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-6 text-slate-500">
                {listing.agency?.is_own_branch
                  ? "این آگهی متعلق به شعبه رسمی ایران ملک است و معامله آن مستقیماً از طریق دفتر مرکزی و شعب حضوری انجام می‌شود. برای هماهنگی بازدید یا دریافت مشاوره با شعبه تماس بگیرید."
                  : "این توضیحات توسط آگهی‌دهنده ثبت شده است. ایران ملک واسطه معامله نیست؛ پیش از هرگونه تعهد، ملک را بازدید و مدارک مالکیت را بررسی کنید."}
              </p>
            </section>

            {/* Approximate location */}
            <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)]">
              <div className="flex flex-wrap items-center justify-between gap-2 p-5 pb-4 sm:px-6">
                <div>
                  <h2 className="text-base font-black text-ink">موقعیت ملک روی نقشه</h2>
                  <p className="mt-1 text-xs leading-6 text-slate-500">
                    موقعیت نمایش‌داده‌شده تقریبی است (حدود ۲۵۰ متر شعاع) تا آدرس دقیق ملک عمومی نشود.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-brand" />
                  {listing.neighborhood?.name || listing.district.name}، {listing.city.name}
                </span>
              </div>
              {hasCoordinates ? (
                <div className="h-[320px] w-full border-t border-slate-100">
                  <ListingMap items={mapItems} height="100%" showApproxCircle interactivePopup={false} />
                </div>
              ) : (
                <div className="flex h-40 items-center justify-center border-t border-slate-100 bg-slate-50 text-sm text-slate-500">
                  موقعیت مکانی برای این آگهی ثبت نشده است.
                </div>
              )}
            </section>
          </div>

          {/* Sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-[92px]">
            <ContactCard listing={listing} />

            {listing.agency && agencyHref ? (
              <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)]">
                <p className="text-[11px] font-semibold text-slate-500">
                  {listing.agency.is_own_branch
                    ? "ارائه‌شده توسط شعبه رسمی ایران ملک"
                    : "ارائه‌شده توسط آژانس املاک"}
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-ink text-lg font-black text-white">
                    {listing.agency.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={listing.agency.logo_url} alt={listing.agency.name} className="h-full w-full object-cover" />
                    ) : (
                      listing.agency.name.charAt(0)
                    )}
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={agencyHref}
                      className="block truncate text-sm font-black text-ink transition hover:text-brand"
                    >
                      {listing.agency.name}
                    </Link>
                    <div className="mt-1">
                      {listing.agency.is_own_branch ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-1 text-[10px] font-bold text-brand ring-1 ring-rose-200/80">
                          <BadgeCheck className="h-3 w-3" />
                          شعبه رسمی ایران ملک
                        </span>
                      ) : listing.agency.is_verified ? (
                        <VerifiedBadge level="license" label="آژانس دارای پروانه تأییدشده" compact />
                      ) : (
                        <span className="text-[11px] text-slate-500">آژانس املاک</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <a href={`tel:${listing.agency.phone}`} className="btn-secondary !px-3.5 !py-2 text-xs" dir="ltr">
                    <Phone className="h-3.5 w-3.5" />
                    {listing.agency.phone}
                  </a>
                  <Link
                    href={agencyHref}
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                  >
                    {listing.agency.is_own_branch ? "مشاهده شعبه" : "مشاهده پروفایل"}
                    <ArrowRight className="h-3.5 w-3.5 rotate-180" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)]">
                <p className="text-[11px] font-semibold text-slate-500">آگهی‌دهنده</p>
                <div className="mt-3 flex items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cream text-lg font-black text-ink ring-1 ring-slate-200">
                    {(listing.owner_display || "م").charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-black text-ink">{listing.owner_display || "مالک مستقیم"}</p>
                    <p className="mt-0.5 text-xs text-slate-500">مالک مستقیم</p>
                  </div>
                </div>
                <p className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3 text-[11px] leading-6 text-slate-500">
                  برای حفظ حریم خصوصی، شماره تماس و آدرس دقیق مالک به‌صورت عمومی نمایش داده نمی‌شود.
                  درخواست خود را از فرم بالا ثبت کنید تا مالک با شما تماس بگیرد.
                </p>
              </div>
            )}

            <div className="rounded-2xl border border-amber-200/70 bg-amber-50 p-4">
              <p className="flex items-center gap-2 text-xs font-black text-amber-900">
                <ShieldCheck className="h-4 w-4" />
                توصیه‌های ایمنی معامله
              </p>
              <ul className="mt-2.5 space-y-1.5 pr-4 text-[11px] leading-6 text-amber-900/80 [list-style:disc]">
                <li>پیش از پرداخت بیعانه، ملک را حضوری بازدید کنید.</li>
                <li>سند مالکیت و هویت فروشنده را با مدارک تطبیق دهید.</li>
                <li>هرگونه پرداخت را با رسید و قرارداد کتبی انجام دهید.</li>
              </ul>
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="mt-12 border-t border-slate-200 pt-10">
            <SectionHeading
              eyebrow="شاید به این‌ها هم علاقه داشته باشید"
              title="آگهی‌های مشابه"
              action={
                <Link
                  href={`/search?deal_type=${listing.deal_type}&city=${encodeURIComponent(listing.city.slug)}&district=${listing.district.id}`}
                  className="btn-secondary"
                >
                  آگهی‌های بیشتر در این منطقه
                  <ArrowRight className="h-4 w-4 rotate-180" />
                </Link>
              }
            />
            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {similar.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
