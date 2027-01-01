"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Clock,
  Eye,
  EyeOff,
  ExternalLink,
  ImageOff,
  ImagePlus,
  Newspaper,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Star,
  Trash2,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { ReviewTabs } from "@/components/admin/review-tabs";
import { Badge } from "@/components/ui";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import {
  BLOG_CATEGORIES,
  BLOG_CATEGORY_BADGE,
  BLOG_STATUS_BADGE,
  BLOG_STATUS_LABEL,
} from "@/lib/constants";
import {
  formatDateFa,
  formatDateTimeFa,
  formatNumber,
  formatRelativeTime,
} from "@/lib/format";
import type {
  BlogAdminListResponse,
  BlogCategory,
  BlogPostAdmin,
  BlogStatus,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type StatusTab = "all" | BlogStatus;

const TABS: { value: StatusTab; label: string; tone: "default" | "amber" | "emerald" }[] = [
  { value: "all", label: "همه مقالات", tone: "default" },
  { value: "published", label: "منتشرشده", tone: "emerald" },
  { value: "draft", label: "پیش‌نویس", tone: "amber" },
];

interface PostFormState {
  title: string;
  category: BlogCategory;
  excerpt: string;
  content: string;
  coverAlt: string;
  authorName: string;
  authorRole: string;
  tags: string;
  readTime: string;
  status: BlogStatus;
  isFeatured: boolean;
}

const EMPTY_FORM: PostFormState = {
  title: "",
  category: "market",
  excerpt: "",
  content: "",
  coverAlt: "",
  authorName: "تحریریه ایران ملک",
  authorRole: "کارشناس محتوای مسکن",
  tags: "",
  readTime: "",
  status: "draft",
  isFeatured: false,
};

function AdminBlogSkeleton() {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="skeleton h-32 w-full rounded-xl sm:h-24 sm:w-36" />
        <div className="flex-1 space-y-3">
          <div className="flex gap-2">
            <div className="skeleton h-5 w-20 rounded-full" />
            <div className="skeleton h-5 w-20 rounded-full" />
          </div>
          <div className="skeleton h-5 w-2/3" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-1/2" />
        </div>
      </div>
    </div>
  );
}

export default function AdminBlogPage() {
  const [status, setStatus] = useState<StatusTab>("all");
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [data, setData] = useState<BlogAdminListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<PostFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [existingCover, setExistingCover] = useState<string | null>(null);
  const [removeExistingCover, setRemoveExistingCover] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const params = new URLSearchParams({ status, page_size: "8" });
        if (page > 1) params.set("page", String(page));
        if (query) params.set("q", query);
        const result = await apiFetch<BlogAdminListResponse>(`/blog/manage/?${params.toString()}`);
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) {
          setError(extractErrorMessages(err)[0] || "دریافت فهرست مقالات ممکن نشد.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, page, query, reloadKey]);

  const counts = data?.counts || { draft: 0, published: 0, all: 0 };
  const results = data?.results || [];
  const deleteTarget = deletingId ? results.find((item) => item.id === deletingId) || null : null;
  const previewSrc = coverPreview || (!removeExistingCover ? existingCover : null);

  const resetForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setCoverFile(null);
    setCoverPreview(null);
    setExistingCover(null);
    setRemoveExistingCover(false);
    setFileInputKey((value) => value + 1);
  };

  const scrollToForm = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setCoverFile(null);
    setCoverPreview(null);
    setExistingCover(null);
    setRemoveExistingCover(false);
    setFileInputKey((value) => value + 1);
    setFormOpen(true);
    scrollToForm();
  };

  const openEdit = (item: BlogPostAdmin) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      category: item.category,
      excerpt: item.excerpt || "",
      content: item.content || "",
      coverAlt: item.cover_alt || "",
      authorName: item.author_name || "تحریریه ایران ملک",
      authorRole: item.author_role || "",
      tags: (item.tags || []).join("، "),
      readTime: item.read_time_minutes ? String(item.read_time_minutes) : "",
      status: item.status,
      isFeatured: item.is_featured,
    });
    setFormError(null);
    setCoverFile(null);
    setCoverPreview(null);
    setExistingCover(item.cover_image);
    setRemoveExistingCover(false);
    setFileInputKey((value) => value + 1);
    setFormOpen(true);
    scrollToForm();
  };

  const changeTab = (next: StatusTab) => {
    setStatus(next);
    setPage(1);
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setQuery(searchInput.trim());
  };

  const clearSearch = () => {
    setSearchInput("");
    setPage(1);
    setQuery("");
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    if (!file) {
      setCoverFile(null);
      setCoverPreview(null);
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("فرمت تصویر کاور باید JPG، PNG یا WebP باشد.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("حجم تصویر کاور حداکثر ۵ مگابایت است.");
      event.target.value = "";
      return;
    }
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
    setRemoveExistingCover(false);
  };

  const removeCover = () => {
    setCoverFile(null);
    setCoverPreview(null);
    if (existingCover) setRemoveExistingCover(true);
    setFileInputKey((value) => value + 1);
  };

  const restoreCover = () => {
    setRemoveExistingCover(false);
  };

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const title = form.title.trim();
    const content = form.content.trim();
    if (title.length < 5) {
      setFormError("عنوان مقاله باید حداقل ۵ حرف باشد.");
      return;
    }
    if (content.length < 80) {
      setFormError("متن مقاله باید حداقل ۸۰ حرف باشد.");
      return;
    }
    if (form.readTime.trim() && !/^[0-9۰-۹]+$/.test(form.readTime.trim())) {
      setFormError("زمان مطالعه باید یک عدد صحیح بین ۱ تا ۱۸۰ دقیقه باشد.");
      return;
    }

    setSaving(true);
    setFormError(null);

    const payload = new FormData();
    payload.append("title", title);
    payload.append("category", form.category);
    payload.append("excerpt", form.excerpt.trim());
    payload.append("content", content);
    payload.append("cover_alt", form.coverAlt.trim());
    payload.append("author_name", form.authorName.trim());
    payload.append("author_role", form.authorRole.trim());
    payload.append("tags", form.tags);
    payload.append("status", form.status);
    payload.append("is_featured", form.isFeatured ? "true" : "false");
    const readTime = form.readTime.trim();
    if (readTime) {
      payload.append("read_time_minutes", readTime.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))));
    }
    if (coverFile) payload.append("cover_image", coverFile);
    if (editingId && removeExistingCover && !coverFile) payload.append("remove_cover", "true");

    try {
      const result = editingId
        ? await apiFetch<{ detail: string; post: BlogPostAdmin }>(`/blog/manage/${editingId}/`, {
            method: "PATCH",
            body: payload,
          })
        : await apiFetch<{ detail: string; post: BlogPostAdmin }>("/blog/manage/", {
            method: "POST",
            body: payload,
          });

      toast.success(result.detail || "مقاله با موفقیت ذخیره شد.");
      resetForm();

      const filteredOut = status !== "all" && result.post.status !== status;
      if (filteredOut) {
        if (page !== 1) setPage(1);
        else reload();
      } else if (!editingId) {
        if (page !== 1) setPage(1);
        else reload();
      } else {
        reload();
      }
    } catch (err) {
      const messages = extractErrorMessages(err);
      setFormError(messages.join(" · ") || "ذخیره مقاله ممکن نشد.");
      toast.error(messages[0] || "ذخیره مقاله ممکن نشد.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (item: BlogPostAdmin) => {
    if (togglingId) return;
    setTogglingId(item.id);
    const nextStatus: BlogStatus = item.status === "published" ? "draft" : "published";
    try {
      const result = await apiFetch<{ detail: string; post: BlogPostAdmin }>(`/blog/manage/${item.id}/`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
      toast.success(
        nextStatus === "published" ? "مقاله با موفقیت منتشر شد." : "مقاله به پیش‌نویس منتقل شد.",
      );
      if (status !== "all" && result.post.status !== status) {
        if (results.length === 1 && page > 1) setPage((value) => value - 1);
        else reload();
      } else {
        reload();
      }
    } catch (err) {
      toast.error(extractErrorMessages(err)[0] || "تغییر وضعیت مقاله ممکن نشد.");
    } finally {
      setTogglingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deletingId) return;
    setDeleteLoading(true);
    try {
      await apiFetch(`/blog/manage/${deletingId}/`, { method: "DELETE" });
      toast.success("مقاله با موفقیت حذف شد.");
      setDeletingId(null);
      if (results.length === 1 && page > 1) setPage((value) => value - 1);
      else reload();
    } catch (err) {
      toast.error(extractErrorMessages(err)[0] || "حذف مقاله ممکن نشد.");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-ink">مدیریت بلاگ</h2>
          <p className="mt-1.5 max-w-3xl text-sm leading-7 text-slate-500">
            مقالات بلاگ ایران ملک را بنویسید، ویرایش کنید، تصویر کاور بارگذاری کنید و بین پیش‌نویس و منتشرشده جابه‌جا
            کنید. مقاله‌های منتشرشده بلافاصله در صفحه بلاگ و نقشه سایت نمایش داده می‌شوند.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/blog" target="_blank" className="btn-secondary !py-2.5 !text-xs">
            <Newspaper className="h-3.5 w-3.5" />
            صفحه بلاگ
          </Link>
          <button
            type="button"
            onClick={reload}
            disabled={loading}
            className="btn-secondary !py-2.5 !text-xs"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            به‌روزرسانی
          </button>
          <button type="button" onClick={openCreate} className="btn-primary !py-2.5 !text-xs">
            <Plus className="h-3.5 w-3.5" />
            مقاله جدید
          </button>
        </div>
      </div>

      {formOpen && (
        <section className="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.45)] sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="inline-flex items-center gap-2 text-base font-black text-ink">
                <Newspaper className="h-5 w-5 text-brand" />
                {editingId ? "ویرایش مقاله" : "ایجاد مقاله جدید"}
              </h3>
              <p className="mt-1.5 text-xs leading-6 text-slate-500">
                متن مقاله را به‌صورت ساده بنویسید؛ برای قالب‌بندی از <code className="rounded bg-slate-100 px-1">## تیتر</code>،{" "}
                <code className="rounded bg-slate-100 px-1">&gt; نقل‌قول</code>،{" "}
                <code className="rounded bg-slate-100 px-1">- فهرست</code>،{" "}
                <code className="rounded bg-slate-100 px-1">**پررنگ**</code> و{" "}
                <code className="rounded bg-slate-100 px-1">[لینک](/search)</code> استفاده کنید. HTML خام نمایش داده
                نمی‌شود.
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              disabled={saving}
              aria-label="بستن فرم"
              className="btn-ghost !px-2"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={submitForm} className="mt-5 grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <label htmlFor="blog-title" className="mb-1.5 block text-[11px] font-bold text-slate-600">
                عنوان مقاله <span className="text-rose-500">*</span>
              </label>
              <input
                id="blog-title"
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                maxLength={180}
                placeholder="مثلاً راهنمای کامل خرید آپارتمان در تهران"
                className="input-field !py-2.5 !text-sm"
              />
            </div>
            <div className="lg:col-span-2">
              <label htmlFor="blog-status" className="mb-1.5 block text-[11px] font-bold text-slate-600">
                وضعیت انتشار
              </label>
              <select
                id="blog-status"
                value={form.status}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, status: event.target.value as BlogStatus }))
                }
                className="input-field !py-2.5 !text-sm"
              >
                <option value="draft">{BLOG_STATUS_LABEL.draft}</option>
                <option value="published">{BLOG_STATUS_LABEL.published}</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <span className="mb-1.5 block text-[11px] font-bold text-slate-600">مقاله ویژه</span>
              <label className="flex h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, isFeatured: event.target.checked }))
                  }
                  className="h-4 w-4 accent-brand"
                />
                <Star className="h-3.5 w-3.5 text-amber-500" />
                نمایش به‌عنوان ویژه
              </label>
            </div>

            <div className="lg:col-span-4">
              <label htmlFor="blog-category" className="mb-1.5 block text-[11px] font-bold text-slate-600">
                دسته‌بندی <span className="text-rose-500">*</span>
              </label>
              <select
                id="blog-category"
                value={form.category}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, category: event.target.value as BlogCategory }))
                }
                className="input-field !py-2.5 !text-sm"
              >
                {BLOG_CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-4">
              <label htmlFor="blog-author" className="mb-1.5 block text-[11px] font-bold text-slate-600">
                نام نویسنده
              </label>
              <input
                id="blog-author"
                value={form.authorName}
                onChange={(event) => setForm((prev) => ({ ...prev, authorName: event.target.value }))}
                maxLength={120}
                placeholder="تحریریه ایران ملک"
                className="input-field !py-2.5 !text-sm"
              />
            </div>
            <div className="lg:col-span-4">
              <label htmlFor="blog-author-role" className="mb-1.5 block text-[11px] font-bold text-slate-600">
                سمت نویسنده
              </label>
              <input
                id="blog-author-role"
                value={form.authorRole}
                onChange={(event) => setForm((prev) => ({ ...prev, authorRole: event.target.value }))}
                maxLength={120}
                placeholder="مثلاً کارشناس حقوقی و اسناد"
                className="input-field !py-2.5 !text-sm"
              />
            </div>

            <div className="lg:col-span-12">
              <label htmlFor="blog-excerpt" className="mb-1.5 block text-[11px] font-bold text-slate-600">
                خلاصه مقاله
              </label>
              <textarea
                id="blog-excerpt"
                value={form.excerpt}
                onChange={(event) => setForm((prev) => ({ ...prev, excerpt: event.target.value }))}
                rows={2}
                maxLength={300}
                placeholder="اگر خالی بگذارید، از ابتدای متن مقاله به‌صورت خودکار ساخته می‌شود."
                className="input-field !py-2.5 !text-sm leading-7"
              />
              <p className="mt-1 text-[10px] text-slate-400">
                حداکثر ۳۰۰ حرف؛ در کارت مقاله، متادیتای صفحه و نتیجه جستجو نمایش داده می‌شود.
              </p>
            </div>

            <div className="lg:col-span-12">
              <label htmlFor="blog-content" className="mb-1.5 block text-[11px] font-bold text-slate-600">
                متن مقاله <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="blog-content"
                value={form.content}
                onChange={(event) => setForm((prev) => ({ ...prev, content: event.target.value }))}
                rows={14}
                placeholder={"## تیتر بخش اول\n\nمتن پاراگراف اول...\n\n> یک نقل‌قول یا نکته کلیدی\n\n- مورد اول\n- مورد دوم"}
                className="input-field !py-3 !text-sm leading-8"
              />
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                <span>حداقل ۸۰ حرف؛ تغییرات با قالب‌بندی ساده بالا ذخیره و به‌صورت امن نمایش داده می‌شوند.</span>
                <span>{formatNumber(form.content.trim().length)} حرف</span>
              </div>
            </div>

            <div className="lg:col-span-4">
              <label htmlFor="blog-tags" className="mb-1.5 block text-[11px] font-bold text-slate-600">
                برچسب‌ها
              </label>
              <input
                id="blog-tags"
                value={form.tags}
                onChange={(event) => setForm((prev) => ({ ...prev, tags: event.target.value }))}
                maxLength={300}
                placeholder="خرید آپارتمان، تهران، سند"
                className="input-field !py-2.5 !text-sm"
              />
              <p className="mt-1 text-[10px] text-slate-400">برچسب‌ها را با ویرگول (فارسی یا انگلیسی) جدا کنید؛ حداکثر ۸ برچسب.</p>
            </div>
            <div className="lg:col-span-4">
              <label htmlFor="blog-read-time" className="mb-1.5 block text-[11px] font-bold text-slate-600">
                زمان مطالعه (دقیقه)
              </label>
              <input
                id="blog-read-time"
                value={form.readTime}
                onChange={(event) => setForm((prev) => ({ ...prev, readTime: event.target.value }))}
                inputMode="numeric"
                maxLength={3}
                placeholder="خودکار بر اساس متن"
                className="input-field !py-2.5 !text-sm"
              />
              <p className="mt-1 text-[10px] text-slate-400">خالی بگذارید تا بر اساس تعداد کلمات محاسبه شود.</p>
            </div>
            <div className="lg:col-span-4">
              <label htmlFor="blog-cover-alt" className="mb-1.5 block text-[11px] font-bold text-slate-600">
                متن جایگزین تصویر کاور
              </label>
              <input
                id="blog-cover-alt"
                value={form.coverAlt}
                onChange={(event) => setForm((prev) => ({ ...prev, coverAlt: event.target.value }))}
                maxLength={200}
                placeholder="مثلاً نمای یک آپارتمان مدرن در تهران"
                className="input-field !py-2.5 !text-sm"
              />
            </div>

            <div className="lg:col-span-12">
              <span className="mb-1.5 block text-[11px] font-bold text-slate-600">
                تصویر کاور (JPG، PNG یا WebP؛ حداکثر ۵ مگابایت)
              </span>
              <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-4 sm:flex-row sm:items-center">
                <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white sm:w-44">
                  {previewSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewSrc}
                      alt={form.coverAlt || form.title || "پیش‌نمایش تصویر کاور"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-400">
                      <ImageOff className="h-6 w-6" />
                      <span className="text-[10px]">بدون تصویر کاور</span>
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-2.5">
                  <input
                    key={fileInputKey}
                    id="blog-cover"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-white text-xs text-slate-600 file:mr-3 file:cursor-pointer file:border-0 file:bg-brand-soft file:px-3.5 file:py-2.5 file:text-xs file:font-bold file:text-brand"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    {coverFile && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                        <ImagePlus className="h-3 w-3" />
                        {coverFile.name}
                      </span>
                    )}
                    {previewSrc && (
                      <button
                        type="button"
                        onClick={removeCover}
                        disabled={saving}
                        className="btn-secondary !px-3 !py-1.5 !text-[11px] text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        حذف تصویر کاور
                      </button>
                    )}
                    {existingCover && removeExistingCover && !coverFile && (
                      <button
                        type="button"
                        onClick={restoreCover}
                        disabled={saving}
                        className="btn-secondary !px-3 !py-1.5 !text-[11px]"
                      >
                        بازگردانی تصویر قبلی
                      </button>
                    )}
                  </div>
                  {existingCover && removeExistingCover && !coverFile && (
                    <p className="text-[10px] font-semibold text-amber-700">
                      تصویر کاور فعلی هنگام ذخیره حذف می‌شود.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {formError && (
              <div className="lg:col-span-12">
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-6 text-rose-700"
                >
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  {formError}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4 lg:col-span-12">
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="btn-secondary !px-4 !py-2.5 !text-xs"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary !px-5 !py-2.5 !text-xs disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving
                  ? "در حال ذخیره…"
                  : editingId
                    ? "ذخیره تغییرات مقاله"
                    : "ایجاد مقاله"}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-2.5 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.45)]">
        <ReviewTabs
          ariaLabel="وضعیت مقالات بلاگ"
          value={status}
          onChange={changeTab}
          tabs={TABS.map((tab) => ({ ...tab, count: counts[tab.value] || 0 }))}
        />
        <form onSubmit={submitSearch} role="search" className="relative flex">
          <label htmlFor="admin-blog-search" className="sr-only">
            جستجو در مقالات بلاگ
          </label>
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="admin-blog-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            maxLength={80}
            placeholder="جستجو در عنوان، متن، نامک یا نویسنده…"
            className="input-field h-10 !py-2 pr-10 pl-28 text-xs"
          />
          {query && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="پاک کردن جستجو"
              className="absolute left-[5.5rem] top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            className="absolute left-1.5 top-1/2 h-7 -translate-y-1/2 rounded-lg bg-brand px-3.5 text-xs font-bold text-white transition hover:bg-brand-dark"
          >
            جستجو
          </button>
        </form>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <AdminBlogSkeleton key={index} />
          ))}
        </div>
      ) : error || !data ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-rose-200 bg-rose-50/40 px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-rose-500 shadow-sm ring-1 ring-rose-100">
            <TriangleAlert className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-bold text-ink">دریافت فهرست مقالات ممکن نشد</h3>
          <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">{error || "لطفاً دوباره تلاش کنید."}</p>
          <button type="button" onClick={reload} className="btn-primary mt-5">
            <RefreshCw className="h-4 w-4" />
            تلاش دوباره
          </button>
        </div>
      ) : results.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
            <Newspaper className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-bold text-ink">
            {query
              ? `مقاله‌ای برای «${query}» پیدا نشد`
              : status === "all"
                ? "هنوز مقاله‌ای ثبت نشده است"
                : `مقاله‌ای در وضعیت «${BLOG_STATUS_LABEL[status]}» وجود ندارد`}
          </h3>
          <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">
            {query || status !== "all"
              ? "فیلتر یا جستجو را تغییر دهید یا مقاله جدیدی ایجاد کنید."
              : "اولین مقاله بلاگ ایران ملک را بنویسید و منتشر کنید."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {(query || status !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setStatus("all");
                  clearSearch();
                }}
                className="btn-secondary"
              >
                حذف فیلترها
              </button>
            )}
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" />
              مقاله جدید
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-3.5">
            {results.map((item) => {
              const busy = togglingId === item.id;
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.4)] sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100 sm:h-24 sm:w-36">
                      {item.cover_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.cover_image}
                          alt={item.cover_alt || item.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          <ImageOff className="h-6 w-6" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge className={BLOG_CATEGORY_BADGE[item.category]}>{item.category_label}</Badge>
                        <Badge className={BLOG_STATUS_BADGE[item.status]}>
                          {item.status_label || BLOG_STATUS_LABEL[item.status]}
                        </Badge>
                        {item.is_featured && (
                          <Badge className="bg-amber-100 text-amber-800">
                            <Star className="h-3 w-3" />
                            ویژه
                          </Badge>
                        )}
                        <span
                          className="mr-auto text-[11px] text-slate-400"
                          title={formatDateTimeFa(item.updated_at)}
                        >
                          آخرین ویرایش: {formatRelativeTime(item.updated_at)}
                        </span>
                      </div>

                      <h3 className="mt-2 text-base font-black leading-7 text-ink">{item.title}</h3>
                      {item.excerpt && (
                        <p className="mt-1 line-clamp-2 text-xs leading-6 text-slate-500">{item.excerpt}</p>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <UserRound className="h-3.5 w-3.5 text-slate-400" />
                          {item.author_name || "تحریریه ایران ملک"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                          {item.status === "published" && item.published_at
                            ? formatDateFa(item.published_at)
                            : "در انتظار انتشار"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {formatNumber(item.read_time_minutes)} دقیقه مطالعه
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5 text-slate-400" />
                          {formatNumber(item.views_count)} بازدید
                        </span>
                        {item.tags.length > 0 && (
                          <span dir="rtl" className="truncate text-slate-400">
                            {item.tags.slice(0, 3).map((tag) => `#${tag}`).join("  ")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3.5">
                    {item.status === "published" && (
                      <Link
                        href={`/blog/${encodeURIComponent(item.slug)}`}
                        target="_blank"
                        className="btn-secondary !px-3.5 !py-2 !text-xs"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        مشاهده مقاله
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => void toggleStatus(item)}
                      disabled={busy}
                      className="btn-secondary !px-3.5 !py-2 !text-xs disabled:opacity-60"
                    >
                      {item.status === "published" ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          {busy ? "در حال تغییر…" : "انتقال به پیش‌نویس"}
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          {busy ? "در حال انتشار…" : "انتشار مقاله"}
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="btn-primary !px-3.5 !py-2 !text-xs"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      ویرایش
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingId(item.id)}
                      className="btn-secondary !px-3.5 !py-2 !text-xs text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      حذف
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {data.total_pages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page <= 1}
                className="btn-secondary !px-3.5 !py-2 !text-xs"
              >
                قبلی
              </button>
              <span className="px-2 text-xs font-semibold text-slate-500">
                صفحه {formatNumber(page)} از {formatNumber(data.total_pages)}
              </span>
              <button
                type="button"
                onClick={() => setPage((value) => Math.min(data.total_pages, value + 1))}
                disabled={page >= data.total_pages}
                className="btn-secondary !px-3.5 !py-2 !text-xs"
              >
                بعدی
              </button>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={deletingId !== null}
        title="حذف مقاله بلاگ"
        description={`آیا از حذف «${deleteTarget?.title || "این مقاله"}» مطمئن هستید؟ این عملیات قابل بازگشت نیست و تصویر کاور مقاله هم حذف می‌شود.`}
        confirmLabel="حذف مقاله"
        cancelLabel="انصراف"
        loading={deleteLoading}
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          if (!deleteLoading) setDeletingId(null);
        }}
      />
    </div>
  );
}
