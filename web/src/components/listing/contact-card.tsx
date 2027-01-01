"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  HandCoins,
  LogIn,
  MessageSquareText,
  PhoneCall,
  Send,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { Badge, Spinner } from "@/components/ui";
import { ReportButton } from "@/components/listing/report-button";
import { apiFetch, ApiError, extractErrorMessages } from "@/lib/api";
import { PREFERRED_TIMES } from "@/lib/constants";
import { formatDateTimeFa, formatNumber, formatTomanFull, toEnglishDigits } from "@/lib/format";
import type { Lead, ListingDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

type LeadType = "contact" | "viewing";

export function ContactCard({ listing }: { listing: ListingDetail }) {
  const { user, loading: authLoading } = useAuth();
  const [type, setType] = useState<LeadType>("contact");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState(PREFERRED_TIMES[0]);
  const [minDate, setMinDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    setMinDate(local.toISOString().slice(0, 10));
  }, []);

  useEffect(() => {
    if (!user) return;
    setFullName((current) => current || user.full_name || "");
    setPhone((current) => current || user.phone || "");
  }, [user]);

  const loginHref = `/login?next=${encodeURIComponent(`/listing/${listing.slug}`)}`;

  const validate = () => {
    const errors: Record<string, string> = {};
    if (fullName.trim().length < 3) errors.full_name = "نام و نام خانوادگی را کامل وارد کنید.";
    const normalizedPhone = toEnglishDigits(phone).replace(/[\s-]/g, "");
    if (!/^09\d{9}$/.test(normalizedPhone)) errors.phone = "شماره موبایل معتبر وارد کنید. مثال: ۰۹۱۲۱۲۳۴۵۶۷";
    if (type === "contact" && !message.trim()) errors.message = "لطفاً پیام یا درخواست خود را بنویسید.";
    if (type === "viewing" && !preferredDate) errors.preferred_date = "تاریخ پیشنهادی بازدید را انتخاب کنید.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        listing_id: listing.id,
        type,
        full_name: fullName.trim(),
        phone: toEnglishDigits(phone).replace(/[\s-]/g, ""),
        message: message.trim(),
      };
      if (type === "viewing") {
        payload.preferred_date = preferredDate;
        payload.preferred_time = preferredTime;
      }
      const result = await apiFetch<{ detail: string; lead: Lead }>("/leads/", {
        method: "POST",
        body: payload,
      });
      toast.success(result.detail);
      setSubmitted(true);
      setMessage("");
    } catch (err) {
      const messages = extractErrorMessages(err);
      setError(messages[0] || "ثبت درخواست با خطا مواجه شد.");
      if (err instanceof ApiError && err.errors && typeof err.errors === "object" && !Array.isArray(err.errors)) {
        const mapped: Record<string, string> = {};
        for (const [key, value] of Object.entries(err.errors as Record<string, unknown>)) {
          mapped[key] = Array.isArray(value) ? String(value[0]) : String(value);
        }
        setFieldErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        {/* Price summary */}
        <div className="border-b border-line bg-cream/70 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">قیمت این آگهی</span>
            {listing.negotiable && <Badge className="bg-amber-100 text-amber-800">قابل مذاکره</Badge>}
          </div>

          {listing.deal_type === "sale" && (
            <>
              <p className="mt-2 text-[1.65rem] font-black tracking-tight text-brand">
                {formatTomanFull(listing.sale_price)}
              </p>
              {listing.price_per_sqm && (
                <p className="mt-1.5 text-xs text-slate-500">
                  قیمت هر متر: {formatTomanFull(listing.price_per_sqm)}
                </p>
              )}
            </>
          )}

          {listing.deal_type === "rent" && (
            <div className="mt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-slate-200/70">
                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  ودیعه (رهن)
                </span>
                <span className="text-sm font-extrabold text-ink">
                  {listing.deposit && listing.deposit > 0 ? formatTomanFull(listing.deposit) : "بدون ودیعه"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-slate-200/70">
                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <HandCoins className="h-4 w-4 text-brand" />
                  اجاره ماهانه
                </span>
                <span className="text-sm font-extrabold text-brand">
                  {formatTomanFull(listing.monthly_rent)}
                </span>
              </div>
            </div>
          )}

          {listing.deal_type === "full_mortgage" && (
            <>
              <p className="mt-2 text-[1.65rem] font-black tracking-tight text-ink">
                {formatTomanFull(listing.deposit)}
              </p>
              <p className="mt-1.5 text-xs font-medium text-emerald-700">رهن کامل، بدون اجاره ماهانه</p>
            </>
          )}

          <p className="mt-3 text-[11px] leading-5 text-slate-500">
            قیمت‌ها به تومان است. پیش از هرگونه پرداخت، ملک را حضوری بازدید کنید.
          </p>
        </div>

        {/* Contact form */}
        <div className="p-5">
          {listing.can_manage ? (
            <div className="rounded-xl bg-slate-50 p-4 text-center">
              <p className="text-sm font-bold text-ink">این آگهی متعلق به شماست</p>
              <p className="mt-1.5 text-xs leading-6 text-slate-500">
                درخواست‌های بازدید و تماس کاربران را از پنل کاربری مدیریت کنید.
              </p>
              <Link href="/dashboard/leads" className="btn-secondary mt-4 w-full">
                مشاهده درخواست‌ها
              </Link>
            </div>
          ) : authLoading ? (
            <div className="space-y-3">
              <div className="skeleton h-10 w-full" />
              <div className="skeleton h-24 w-full" />
              <div className="skeleton h-11 w-full" />
            </div>
          ) : !user ? (
            <div className="text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                <LogIn className="h-5 w-5" />
              </span>
              <h3 className="mt-3 text-base font-black text-ink">برای ثبت درخواست وارد شوید</h3>
              <p className="mt-2 text-xs leading-6 text-slate-500">
                برای حفظ حریم خصوصی مالکان و پیگیری آسان درخواست‌ها، ثبت شماره تماس و درخواست بازدید
                نیازمند ورود با شماره موبایل است. اطلاعات شما فقط در اختیار آگهی‌دهنده قرار می‌گیرد.
              </p>
              <Link href={loginHref} className="btn-primary mt-4 w-full">
                <PhoneCall className="h-4 w-4" />
                ورود با شماره موبایل
              </Link>
            </div>
          ) : submitted ? (
            <div className="rounded-2xl bg-emerald-50 p-4 text-center ring-1 ring-emerald-100">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h3 className="mt-2 text-base font-black text-ink">درخواست شما ثبت شد</h3>
              <p className="mt-1.5 text-xs leading-6 text-emerald-800">
                آگهی‌دهنده به‌زودی با شما تماس می‌گیرد. می‌توانید وضعیت درخواست را از بخش «درخواست‌های
                ارسالی» در پنل کاربری پیگیری کنید.
              </p>
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={() => setSubmitted(false)} className="btn-primary flex-1">
                  ارسال درخواست دیگر
                </button>
                <Link href="/dashboard/leads?box=sent" className="btn-secondary">
                  پیگیری
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
                  <MessageSquareText className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <h3 className="text-[15px] font-black text-ink">درخواست تماس یا بازدید</h3>
                  <p className="text-[11px] text-slate-500">بدون نمایش شماره شما به‌صورت عمومی</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                {(
                  [
                    { value: "contact", label: "درخواست تماس", icon: <PhoneCall className="h-4 w-4" /> },
                    { value: "viewing", label: "درخواست بازدید", icon: <CalendarDays className="h-4 w-4" /> },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setType(item.value);
                      setFieldErrors({});
                      setError(null);
                    }}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition",
                      type === item.value ? "bg-white text-brand shadow-sm" : "text-slate-500 hover:text-ink",
                    )}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                ))}
              </div>

              {error && (
                <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium leading-6 text-rose-700 ring-1 ring-rose-100">
                  {error}
                </p>
              )}

              <form onSubmit={submit} className="mt-4 space-y-3.5" noValidate>
                <div>
                  <label className="label-base" htmlFor="lead-full-name">
                    نام و نام خانوادگی
                  </label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="lead-full-name"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      className="input-base pr-10"
                      placeholder="مثلاً علی رضایی"
                      autoComplete="name"
                    />
                  </div>
                  {fieldErrors.full_name && <p className="field-error">{fieldErrors.full_name}</p>}
                </div>

                <div>
                  <label className="label-base" htmlFor="lead-phone">
                    شماره موبایل
                  </label>
                  <div className="relative">
                    <PhoneCall className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="lead-phone"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      className="input-base pr-10"
                      placeholder="۰۹۱۲۱۲۳۴۵۶۷"
                      inputMode="tel"
                      dir="ltr"
                      autoComplete="tel"
                    />
                  </div>
                  {fieldErrors.phone && <p className="field-error">{fieldErrors.phone}</p>}
                </div>

                {type === "viewing" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label-base" htmlFor="lead-date">
                        تاریخ بازدید
                      </label>
                      <input
                        id="lead-date"
                        type="date"
                        value={preferredDate}
                        min={minDate || undefined}
                        onChange={(event) => setPreferredDate(event.target.value)}
                        className="input-base"
                      />
                      {fieldErrors.preferred_date && (
                        <p className="field-error">{fieldErrors.preferred_date}</p>
                      )}
                    </div>
                    <div>
                      <label className="label-base" htmlFor="lead-time">
                        بازه زمانی
                      </label>
                      <select
                        id="lead-time"
                        value={preferredTime}
                        onChange={(event) => setPreferredTime(event.target.value)}
                        className="input-base"
                      >
                        {PREFERRED_TIMES.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="label-base" htmlFor="lead-message">
                    {type === "viewing" ? "توضیحات (اختیاری)" : "پیام شما"}
                  </label>
                  <textarea
                    id="lead-message"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    className="input-base min-h-[96px] resize-y leading-7"
                    placeholder={
                      type === "viewing"
                        ? "مثلاً: برای بازدید روز پنجشنبه ساعت ۱۷ هماهنگ کنید."
                        : "سلام، برای این واحد سؤال دارم. لطفاً تماس بگیرید."
                    }
                    maxLength={1500}
                  />
                  {fieldErrors.message && <p className="field-error">{fieldErrors.message}</p>}
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
                  {submitting ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                  ثبت درخواست
                </button>
                <p className="flex items-start gap-1.5 text-[11px] leading-5 text-slate-500">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  شماره تماس شما فقط پس از ثبت درخواست برای آگهی‌دهنده نمایش داده می‌شود.
                </p>
              </form>
            </>
          )}

          <div className="mt-5 border-t border-slate-100 pt-4">
            <ReportButton slug={listing.slug} isLoggedIn={Boolean(user)} loginHref={loginHref} />
          </div>
        </div>
      </div>

      <p className="mt-3 flex items-start gap-1.5 px-1 text-[11px] leading-5 text-slate-500">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
        هرگز پیش از بازدید حضوری و احراز هویت طرف معامله، وجهی واریز نکنید. مشاهده تاریخ انتشار:
        {" "}
        {formatDateTimeFa(listing.published_at || listing.created_at)}
        {" · "}
        {formatNumber(listing.views_count)} بازدید
      </p>
    </>
  );
}
