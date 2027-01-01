"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BellOff,
  Bookmark,
  ExternalLink,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState, Skeleton, Spinner } from "@/components/ui";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import { formatDateFa } from "@/lib/format";
import type { SavedSearch } from "@/lib/types";
import { cn } from "@/lib/utils";

function searchHref(query: string): string {
  const cleaned = query.replace(/^[?&]/, "");
  return cleaned ? `/search?${cleaned}` : "/search";
}

export default function DashboardSavedSearchesPage() {
  const [items, setItems] = useState<SavedSearch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavedSearch | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [savingTitle, setSavingTitle] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<SavedSearch[]>("/saved-searches/");
      setItems(data);
    } catch (err) {
      setError(extractErrorMessages(err)[0] || "دریافت جستجوهای ذخیره‌شده ممکن نشد.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const toggleAlerts = async (item: SavedSearch) => {
    setBusyId(item.id);
    try {
      const updated = await apiFetch<SavedSearch>(`/saved-searches/${item.id}/`, {
        method: "PATCH",
        body: { alerts_enabled: !item.alerts_enabled },
      });
      setItems((prev) => prev.map((entry) => (entry.id === updated.id ? updated : entry)));
      toast.success(updated.alerts_enabled ? "اطلاع‌رسانی آگهی‌های جدید فعال شد." : "اطلاع‌رسانی آگهی‌های جدید غیرفعال شد.");
    } catch (err) {
      toast.error(extractErrorMessages(err)[0] || "تغییر وضعیت اطلاع‌رسانی ممکن نشد.");
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (item: SavedSearch) => {
    setEditingId(item.id);
    setEditTitle(item.title);
  };

  const saveTitle = async (item: SavedSearch) => {
    const title = editTitle.trim();
    if (title.length < 2) {
      toast.error("عنوان جستجو را کامل وارد کنید.");
      return;
    }
    if (title === item.title) {
      setEditingId(null);
      return;
    }
    setSavingTitle(true);
    try {
      const updated = await apiFetch<SavedSearch>(`/saved-searches/${item.id}/`, {
        method: "PATCH",
        body: { title },
      });
      setItems((prev) => prev.map((entry) => (entry.id === updated.id ? updated : entry)));
      setEditingId(null);
      toast.success("عنوان جستجو تغییر کرد.");
    } catch (err) {
      toast.error(extractErrorMessages(err)[0] || "ویرایش عنوان ممکن نشد.");
    } finally {
      setSavingTitle(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await apiFetch(`/saved-searches/${deleteTarget.id}/`, { method: "DELETE" });
      setItems((prev) => prev.filter((entry) => entry.id !== deleteTarget.id));
      toast.success("جستجوی ذخیره‌شده حذف شد.");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(extractErrorMessages(err)[0] || "حذف جستجو ممکن نشد.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-ink">جستجوهای ذخیره‌شده</h2>
          <p className="mt-1.5 text-sm leading-7 text-slate-500">
            فیلترهای پرکاربردتان را ذخیره کنید تا هر زمان خواستید با یک کلیک همان نتایج را ببینید. برای ساخت جستجوی
            جدید، در صفحه جستجو فیلترها را تنظیم و گزینه «ذخیره جستجو» را انتخاب کنید.
          </p>
        </div>
        <Link href="/search" className="btn-primary !py-2.5">
          <Search className="h-4 w-4" />
          جستجوی جدید
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="rounded-2xl border border-line bg-white p-5">
              <div className="space-y-3">
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-8 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={<TriangleAlert className="h-6 w-6" />}
          title="دریافت جستجوهای ذخیره‌شده ممکن نشد"
          description={error}
          action={
            <button type="button" onClick={() => setReloadKey((value) => value + 1)} className="btn-primary">
              <RefreshCw className="h-4 w-4" />
              تلاش دوباره
            </button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-6 w-6" />}
          title="هنوز جستجویی ذخیره نکرده‌اید"
          description="در صفحه جستجو، بعد از انتخاب شهر، منطقه، قیمت و امکانات، دکمه «ذخیره جستجو» را بزنید تا فیلترها برای مراجعه بعدی نگه داشته شوند."
          action={
            <Link href="/search" className="btn-primary">
              <Search className="h-4 w-4" />
              رفتن به صفحه جستجو
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            const busy = busyId === item.id;
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.4)] sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <form
                        className="flex flex-wrap items-center gap-2"
                        onSubmit={(event) => {
                          event.preventDefault();
                          void saveTitle(item);
                        }}
                      >
                        <input
                          value={editTitle}
                          onChange={(event) => setEditTitle(event.target.value)}
                          className="input-base max-w-sm"
                          maxLength={100}
                          autoFocus
                          aria-label="عنوان جستجو"
                        />
                        <button type="submit" disabled={savingTitle} className="btn-primary !py-2.5">
                          {savingTitle && <Spinner className="h-4 w-4" />}
                          ذخیره
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          disabled={savingTitle}
                          className="btn-secondary !py-2.5"
                        >
                          <X className="h-4 w-4" />
                          انصراف
                        </button>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                          <Bookmark className="h-4 w-4" />
                        </span>
                        <h3 className="text-base font-black text-ink">{item.title}</h3>
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="btn-ghost !px-2 !py-1 text-xs text-slate-400 hover:!text-ink"
                          aria-label="ویرایش عنوان"
                          title="ویرایش عنوان"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    <p className="mt-2 text-xs leading-6 text-slate-500" dir="ltr">
                      {item.query || "بدون فیلتر (همه آگهی‌ها)"}
                    </p>
                    <p className="mt-1.5 text-[11px] text-slate-400">ذخیره‌شده در {formatDateFa(item.created_at)}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    <Link href={searchHref(item.query)} className="btn-secondary !px-3.5 !py-2 !text-xs">
                      <ExternalLink className="h-3.5 w-3.5" />
                      مشاهده نتایج
                    </Link>
                    <button
                      type="button"
                      onClick={() => void toggleAlerts(item)}
                      disabled={busy}
                      className={cn(
                        "inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition disabled:opacity-60",
                        item.alerts_enabled
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-ink",
                      )}
                      aria-pressed={item.alerts_enabled}
                      title={item.alerts_enabled ? "اطلاع‌رسانی فعال است" : "اطلاع‌رسانی غیرفعال است"}
                    >
                      {busy ? <Spinner className="h-3.5 w-3.5" /> : item.alerts_enabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                      {item.alerts_enabled ? "اطلاع‌رسانی فعال" : "اطلاع‌رسانی خاموش"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      disabled={busy}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      حذف
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
          <p className="text-center text-[11px] leading-6 text-slate-400">
            اطلاع‌رسانی آگهی‌های جدید در نسخه فعلی صرفاً یک تنظیم ذخیره‌شده است و پیام یا ایمیل جداگانه‌ای ارسال
            نمی‌شود.
          </p>
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="حذف جستجوی ذخیره‌شده"
        description={`جستجوی «${deleteTarget?.title || ""}» برای همیشه حذف می‌شود.`}
        confirmLabel="بله، حذف کن"
        loading={deleteTarget !== null && busyId === deleteTarget.id}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
