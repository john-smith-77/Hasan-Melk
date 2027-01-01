"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  LogOut,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { ButtonSpinner } from "@/components/dashboard/button-spinner";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import { formatDateFa, toPersianDigits } from "@/lib/format";
import type { User } from "@/lib/types";

export default function DashboardProfilePage() {
  const { user, setUser, logout } = useAuth();
  const [fullName, setFullName] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ full_name?: string; national_id?: string }>({});

  useEffect(() => {
    if (!user) return;
    setFullName(user.full_name || "");
    setNationalId(user.national_id || "");
  }, [user]);

  if (!user) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const errors: { full_name?: string; national_id?: string } = {};
    const trimmedName = fullName.trim();
    if (trimmedName && trimmedName.length < 3) {
      errors.full_name = "نام و نام خانوادگی باید حداقل ۳ حرف باشد.";
    }
    const trimmedNationalId = nationalId.trim();
    if (trimmedNationalId && !/^\d{10}$/.test(trimmedNationalId)) {
      errors.national_id = "کد ملی باید ۱۰ رقم باشد.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const updated = await apiFetch<User>("/auth/me/", {
        method: "PATCH",
        body: { full_name: trimmedName, national_id: trimmedNationalId },
      });
      setUser(updated);
      toast.success("اطلاعات حساب شما ذخیره شد.");
    } catch (err) {
      const messages = extractErrorMessages(err);
      toast.error(messages[0] || "ذخیره اطلاعات ممکن نشد.");
    } finally {
      setSaving(false);
    }
  };

  const dirty = fullName.trim() !== (user.full_name || "") || nationalId.trim() !== (user.national_id || "");

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-black text-ink">اطلاعات حساب</h2>
        <p className="mt-1.5 text-sm leading-7 text-slate-500">
          نام و کد ملی شما فقط برای پیگیری درخواست‌ها و هماهنگی بهتر استفاده می‌شود و به‌صورت عمومی نمایش داده
          نمی‌شود. شماره موبایل به‌عنوان شناسه ورود شما قابل تغییر نیست.
        </p>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-6"
        >
          <div className="flex items-center gap-3.5 border-b border-slate-100 pb-5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-ink text-xl font-black text-white">
              {(user.full_name || "ک").trim().charAt(0)}
            </span>
            <div>
              <p className="text-base font-black text-ink">{user.full_name?.trim() || "کاربر ایران ملک"}</p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span dir="ltr">{toPersianDigits(user.phone)}</span>
                {user.is_phone_verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    <BadgeCheck className="h-3 w-3" />
                    شماره تأییدشده
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="profile-phone" className="label-base">
                شماره موبایل
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-phone"
                  value={toPersianDigits(user.phone)}
                  disabled
                  className="input-base !pr-10"
                  dir="ltr"
                  style={{ textAlign: "right" }}
                />
              </div>
              <p className="helper-text">برای تغییر شماره موبایل باید با شماره جدید وارد حساب شوید.</p>
            </div>

            <div>
              <label htmlFor="profile-full-name" className="label-base">
                نام و نام خانوادگی
              </label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-full-name"
                  value={fullName}
                  onChange={(event) => {
                    setFullName(event.target.value);
                    if (fieldErrors.full_name) setFieldErrors((prev) => ({ ...prev, full_name: undefined }));
                  }}
                  className="input-base !pr-10"
                  placeholder="مثلاً: سارا محمدی"
                  maxLength={120}
                  autoComplete="name"
                />
              </div>
              {fieldErrors.full_name ? (
                <p className="field-error">{fieldErrors.full_name}</p>
              ) : (
                <p className="helper-text">این نام در پنل کاربری، درخواست‌های شما و کنار آگهی‌هایتان نمایش داده می‌شود.</p>
              )}
            </div>

            <div>
              <label htmlFor="profile-national-id" className="label-base">
                کد ملی <span className="text-xs font-normal text-slate-400">(اختیاری)</span>
              </label>
              <input
                id="profile-national-id"
                value={nationalId}
                onChange={(event) => {
                  setNationalId(event.target.value.replace(/[^\d۰-۹]/g, "").slice(0, 10));
                  if (fieldErrors.national_id) setFieldErrors((prev) => ({ ...prev, national_id: undefined }));
                }}
                className="input-base"
                placeholder="۱۰ رقم"
                inputMode="numeric"
                dir="ltr"
                style={{ textAlign: "right" }}
              />
              {fieldErrors.national_id ? (
                <p className="field-error">{fieldErrors.national_id}</p>
              ) : (
                <p className="helper-text">
                  کد ملی به‌صورت عمومی نمایش داده نمی‌شود و فقط برای احراز هویت و پیگیری درخواست‌ها استفاده می‌شود.
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
            <button type="submit" disabled={saving || !dirty} className="btn-primary">
              {saving ? <ButtonSpinner /> : <Save className="h-4 w-4" />}
              ذخیره تغییرات
            </button>
            {dirty && (
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setFullName(user.full_name || "");
                  setNationalId(user.national_id || "");
                  setFieldErrors({});
                }}
                className="btn-secondary"
              >
                لغو تغییرات
              </button>
            )}
            {!dirty && !saving && <span className="text-xs text-slate-400">تغییری برای ذخیره وجود ندارد.</span>}
          </div>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-line bg-white p-5">
            <h3 className="text-sm font-black text-ink">وضعیت حساب کاربری</h3>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-dashed border-slate-200 pb-2.5">
                <dt className="text-slate-500">تاریخ عضویت</dt>
                <dd className="font-bold text-ink">{formatDateFa(user.date_joined)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-dashed border-slate-200 pb-2.5">
                <dt className="text-slate-500">تأیید شماره موبایل</dt>
                <dd className="font-bold text-emerald-700">{user.is_phone_verified ? "تأییدشده" : "در انتظار تأیید"}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-500">نقش مدیریتی</dt>
                <dd className="font-bold text-ink">{user.is_staff ? "مدیر سامانه" : "کاربر عادی"}</dd>
              </div>
            </dl>
            {user.is_staff && (
              <Link href="/admin" className="btn-dark mt-4 w-full !py-2.5 !text-xs">
                <ShieldCheck className="h-4 w-4" />
                ورود به پنل مدیریت
              </Link>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-black text-ink">خروج از حساب</h3>
            <p className="mt-2 text-xs leading-7 text-slate-500">
              اگر از دستگاه مشترک استفاده می‌کنید، پس از پایان کار از حساب خود خارج شوید.
            </p>
            <button
              type="button"
              onClick={() => void logout()}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-600 transition hover:bg-rose-100"
            >
              <LogOut className="h-4 w-4" />
              خروج از حساب کاربری
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
