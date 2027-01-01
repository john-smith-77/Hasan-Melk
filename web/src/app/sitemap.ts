import type { MetadataRoute } from "next";

import { serverApiOrNull } from "@/lib/api";
import type {
  AgencyPublic,
  BlogListResponse,
  BranchPublic,
  HomeData,
  Listing,
  Paginated,
} from "@/lib/types";

export const dynamic = "force-dynamic";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

function safeDate(value: string | null | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function absolute(path: string): string {
  return `${siteUrl}${path}`;
}

const STATIC_PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, changeFrequency: "daily" },
  { path: "/search", priority: 0.9, changeFrequency: "daily" },
  { path: "/assistant", priority: 0.9, changeFrequency: "weekly" },
  { path: "/investment", priority: 0.85, changeFrequency: "weekly" },
  { path: "/statistics", priority: 0.85, changeFrequency: "daily" },
  { path: "/blog", priority: 0.85, changeFrequency: "daily" },
  { path: "/consultation", priority: 0.85, changeFrequency: "weekly" },
  { path: "/support", priority: 0.8, changeFrequency: "weekly" },
  { path: "/branches", priority: 0.85, changeFrequency: "weekly" },
  { path: "/agencies", priority: 0.8, changeFrequency: "weekly" },
  { path: "/about", priority: 0.4, changeFrequency: "monthly" },
  { path: "/faq", priority: 0.4, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.4, changeFrequency: "monthly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
];

/** Maximum number of listing pages (48 per page) included in the sitemap. */
const MAX_LISTING_PAGES = 20;
/** Maximum number of blog pages (48 posts per page) included in the sitemap. */
const MAX_BLOG_PAGES = 10;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = STATIC_PAGES.map((page) => ({
    url: absolute(page.path),
    lastModified: new Date(),
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));

  // Active listings (newest first), paginated to keep the sitemap bounded.
  for (let page = 1; page <= MAX_LISTING_PAGES; page += 1) {
    const data = await serverApiOrNull<Paginated<Listing>>(
      `/listings/?ordering=newest&page_size=48&page=${page}`,
    );
    if (!data || data.results.length === 0) break;
    for (const listing of data.results) {
      if (listing.status !== "active" || listing.is_expired) continue;
      entries.push({
        url: absolute(`/listing/${encodeURIComponent(listing.slug)}`),
        lastModified: safeDate(listing.published_at || listing.created_at),
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
    if (!data.next || page >= data.total_pages) break;
  }

  // City search pages for cities that currently have active listings.
  const home = await serverApiOrNull<HomeData>("/home/");
  if (home) {
    for (const city of home.top_cities || []) {
      entries.push({
        url: absolute(`/search?city=${encodeURIComponent(city.slug)}`),
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
  }

  // Published blog posts (newest first), paginated to keep the sitemap bounded.
  for (let page = 1; page <= MAX_BLOG_PAGES; page += 1) {
    const data = await serverApiOrNull<BlogListResponse>(
      `/blog/?page_size=48&page=${page}`,
    );
    if (!data || data.results.length === 0) break;
    for (const post of data.results) {
      entries.push({
        url: absolute(`/blog/${encodeURIComponent(post.slug)}`),
        lastModified: safeDate(post.published_at),
        changeFrequency: "weekly",
        priority: 0.65,
      });
    }
    if (!data.next || page >= data.total_pages) break;
  }

  // Official Iran Malek branches.
  const branches = await serverApiOrNull<BranchPublic[]>("/branches/");
  if (branches) {
    for (const branch of branches) {
      entries.push({
        url: absolute(`/branches/${encodeURIComponent(branch.slug)}`),
        lastModified: safeDate(branch.verified_at || branch.created_at),
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }
  }

  // Verified partner agencies.
  const agencies = await serverApiOrNull<AgencyPublic[]>("/agencies/");
  if (agencies) {
    for (const agency of agencies) {
      if (!agency.is_verified) continue;
      entries.push({
        url: absolute(`/agencies/${encodeURIComponent(agency.slug)}`),
        lastModified: safeDate(agency.verified_at || agency.created_at),
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  }

  return entries;
}
