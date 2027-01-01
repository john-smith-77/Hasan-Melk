import { BLOG_CATEGORY_LABEL } from "@/lib/constants";
import type { BlogCategory, BlogPostSummary } from "@/lib/types";

export function blogPath(slug: string): string {
  return `/blog/${encodeURIComponent(slug)}`;
}

export function blogCategoryLabel(post: Pick<BlogPostSummary, "category" | "category_label">): string {
  return post.category_label || BLOG_CATEGORY_LABEL[post.category as BlogCategory] || "";
}

export function blogAuthorInitial(name: string | null | undefined): string {
  const trimmed = (name || "").trim();
  return trimmed ? trimmed.charAt(0) : "ا";
}
