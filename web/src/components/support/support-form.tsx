"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  LifeBuoy,
  Mail,
  MessageSquareText,
  PhoneCall,
  Send,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { Spinner } from "@/components/ui";
import { apiFetch, ApiError, extractErrorMessages } from "@/lib/api";
import { toEnglishDigits } from "@/lib/format";
import type { SupportCategory, SupportMeta, SupportTicket } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SupportFormProps {
  meta: SupportMeta;
  initialCategory?: SupportCategory;
}

export function SupportForm({ meta, initialCategory }: SupportFormProps) {
  const { user } = useAuth();
  const defaultCategory = initialCategory || meta.categories[0]?.value || "listing";
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState<SupportCategory>(defaultCategory);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ detail: string; ticket: SupportTicket } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialCategory) setCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    if (!user) return;
    setFullName((current) => current || user.full_name || "");
    setPhone((current) => current || user.phone || "");
  }, [user]);

  const validate = () => {
    const errors: Record<string, string> = {};
    if (fullName.trim().length < 3) errors.full_name = "نام و نام خانوادگی را کامل وارد کنید.";
    const normalizedPhone = toEnglishDigits(phone).replace(/[\s-]/g, "");
    if (!/^09\d{9}$/.test(normalizedPhone)) {
      errors.phone = "شماره موبایل معتبر وارد کنید. مثال: ۰۹۱۲۱۲۳۴۵۶۷";
    }
    if (subject.trim().length < 5) {
      errors.subject = "موضوع تیکت را کمی کامل‌تر بنویسید (حداقل ۵ حرف).";
    }
    if (message.trim().length < 10) {
      errors.message = "متن پیام را کامل‌تر بنویسید (حداقل ۱۰ حرف).";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const resetForm = () => {
    setResult(null);
    setCopied(false);
    setError(null);
    setFieldErrors({});
    setSubject("");
    setMessage("");
    setCategory(initialCategory || meta.categories[0]?.value || "listing");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = {
        full_name: fullName.trim(),
        phone: toEnglishDigits(phone).replace(/[\s-]/g, ""),
        category,
        subject: subject.trim(),
        message: message.trim(),
      };
      const response = await apiFetch<{ detail: string; ticket: SupportTicket }>("/support/", {
        method: "POST",
        body: payload,
      });
      toast.success("تیکت پشتیبانی شما ثبت شد.");
      setResult(response);
    } catch (err) {
      const messages = extractErrorMessages(err);
      setError(messages[0] || "ثبت تیکت پشتیبانی با خطا مواجه شد.");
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

  const copyTrackingCode = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.ticket.tracking_code);
      setCopied(true);
      toast.success("کد پیگیری کپی شد.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("کپی خودکار ممکن نشد؛ کد را دستی یادداشت کنید.");
    }
  };

  if (result) {
    const ticket = result.ticket;
    return (
      <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-card sm:p-8">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </span>
        <h2 className="mt-5 text-xl font-black text-ink sm:text-2xl">تیکت پشتیبانی شما ثبت شد</h2>
        <p className="mt-3 text-sm leading-8 text-slate-600">{result.detail}</p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5">
          <div>
            <p className="text-[11px] font-semibold text-emerald-700">کد پیگیری تیکت</p>
            <p dir="ltr" className="mt-1 text-lg font-black tracking-wider text-emerald-900">
              {ticket.tracking_code}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void copyTrackingCode()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-50"
          >
            <Copy className="h-3.5 w-3.5" />
            {copied ? "کپی شد" : "کپی کد پیگیری"}
          </button>
        </div>

        <div className="mt-5 grid gap-2.5 text-xs text-slate-600 sm:grid-cols-2">
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5">
            <LifeBuoy className="h-4 w-4 shrink-0 text-teal-600" />
            دسته‌بندی: <span className="font-bold text-ink">{ticket.category_label}</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5">
            <PhoneCall className="h-4 w-4 shrink-0 text-teal-600" />
            شماره تماس:{" "}
            <span dir="ltr" className="font-bold text-ink">
              {ticket.phone}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 sm:col-span-2">
            <MessageSquareText className="h-4 w-4 shrink-0 text-teal-600" />
            موضوع: <span className="font-bold text-ink">{ticket.subject}</span>
          </div>
        </div>

        <p className="mt-4 flex items-start gap-2 rounded-xl border border-sky-100 bg-sky-50/70 px-3.5 py-3 text-[11px] leading-6 text-sky-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
          کد پیگیری را نگه دارید؛ با آن و شماره موبایلی که وارد کردید می‌توانید از بخش «پیگیری تیکت» وضعیت درخواست را
          ببینید. پاسخ‌گویی معمولاً {meta.response_time.toLowerCase()} انجام می‌شود.
        </p>

        <div className="mt-6 flex flex-wrap gap-2.5">
          <button type="button" onClick={resetForm} className="btn-secondary">
            ثبت تیکت جدید
          </button>
          <Link href="#track-ticket" className="btn-secondary">
            پیگیری وضعیت تیکت
          </Link>
          <Link href="/consultation" className="btn-primary">
            مشاوره تخصصی ملک
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      id="support-form"
      onSubmit={submit}
      noValidate
      className="scroll-mt-24 rounded-3xl border border-line bg-white p-5 shadow-card sm:p-7"
    >
      <div className="flex items-start gap-3.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
          <LifeBuoy className="h-6 w-6" />
        </span>
        <div>
          <h2 className="text-lg font-black text-ink sm:text-xl">فرم ثبت تیکت پشتیبانی</h2>
          <p className="mt-1.5 text-xs leading-6 text-slate-500 sm:text-sm">
            موضوع را دقیق انتخاب کنید و مشکل یا پرسش خود را بنویسید؛ تیم پشتیبانی ایران ملک در کوتاه‌ترین زمان به
            تیکت شما رسیدگی می‌کند.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-semibold leading-6 text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="support-full-name" className="mb-1.5 block text-xs font-bold text-slate-700">
            نام و نام خانوادگی <span className="text-teal-600">*</span>
          </label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="support-full-name"
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="مثلاً سارا احمدی"
              autoComplete="name"
              className="input-field pr-10"
              aria-invalid={Boolean(fieldErrors.full_name)}
            />
          </div>
          {fieldErrors.full_name && <p className="field-error">{fieldErrors.full_name}</p>}
        </div>

        <div>
          <label htmlFor="support-phone" className="mb-1.5 block text-xs font-bold text-slate-700">
            شماره موبایل <span className="text-teal-600">*</span>
          </label>
          <div className="relative">
            <PhoneCall className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="support-phone"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="۰۹۱۲۱۲۳۴۵۶۷"
              autoComplete="tel"
              dir="ltr"
              className="input-field pr-10 text-right"
              aria-invalid={Boolean(fieldErrors.phone)}
            />
          </div>
          {fieldErrors.phone && <p className="field-error">{fieldErrors.phone}</p>}
        </div>
      </div>

      <div className="mt-5">
        <span className="mb-2 block text-xs font-bold text-slate-700">
          دسته‌بندی تیکت <span className="text-teal-600">*</span>
        </span>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4" role="group" aria-label="دسته‌بندی تیکت">
          {meta.categories.map((item) => {
            const active = category === item.value;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(item.value)}
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-right text-xs font-bold leading-5 transition sm:text-[13px]",
                  active
                    ? "border-teal-500 bg-teal-50 text-teal-700 shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-slate-50",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {fieldErrors.category && <p className="field-error">{fieldErrors.category}</p>}
      </div>

      <div className="mt-5">
        <label htmlFor="support-subject" className="mb-1.5 block text-xs font-bold text-slate-700">
          موضوع تیکت <span className="text-teal-600">*</span>
        </label>
        <input
          id="support-subject"
          type="text"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          placeholder="مثلاً آگهی من پس از تأیید در جستجو نمایش داده نمی‌شود"
          maxLength={150}
          className="input-field"
          aria-invalid={Boolean(fieldErrors.subject)}
        />
        <div className="mt-1 flex items-center justify-between gap-2">
          {fieldErrors.subject ? (
            <p className="field-error !mt-0">{fieldErrors.subject}</p>
          ) : (
            <p className="text-[11px] leading-5 text-slate-400">موضوع را کوتاه و دقیق بنویسید.</p>
          )}
          <span className="shrink-0 text-[10px] text-slate-400">{toEnglishDigits(String(subject.length))}/۱۵۰</span>
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="support-message" className="mb-1.5 block text-xs font-bold text-slate-700">
          متن پیام <span className="text-teal-600">*</span>
        </label>
        <textarea
          id="support-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={5}
          maxLength={2000}
          placeholder="مشکل یا پرسش خود را همراه با جزئیات لازم بنویسید؛ مثلاً نام آگهی، ساعت بروز مشکل یا پیام خطایی که می‌بینید."
          className="input-field resize-y leading-7"
          aria-invalid={Boolean(fieldErrors.message)}
        />
        <div className="mt-1 flex items-center justify-between gap-2">
          {fieldErrors.message ? (
            <p className="field-error !mt-0">{fieldErrors.message}</p>
          ) : (
            <p className="text-[11px] leading-5 text-slate-400">
              هرچه جزئیات بیشتری بنویسید، رسیدگی سریع‌تر و دقیق‌تر خواهد بود.
            </p>
          )}
          <span className="shrink-0 text-[10px] text-slate-400">{toEnglishDigits(String(message.length))}/۲۰۰۰</span>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex max-w-md items-start gap-2 text-[11px] leading-6 text-slate-500">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          اطلاعات تماس شما فقط برای بررسی و پاسخ به همین تیکت در اختیار تیم پشتیبانی قرار می‌گیرد و به‌صورت عمومی
          نمایش داده نمی‌شود.
        </p>
        <button type="submit" disabled={submitting} className="btn-primary shrink-0 !px-6 !py-3 disabled:opacity-70">
          {submitting ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
          {submitting ? "در حال ثبت تیکت…" : "ارسال تیکت پشتیبانی"}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <PhoneCall className="h-3.5 w-3.5 text-teal-600" />
          تماس مستقیم:{" "}
          <a href={`tel:${meta.support_phone.replace(/[^\d+]/g, "")}`} dir="ltr" className="font-bold text-ink">
            {meta.support_phone}
          </a>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Mail className="h-3.5 w-3.5 text-teal-600" />
          ایمیل:{" "}
          <a href={`mailto:${meta.support_email}`} dir="ltr" className="font-bold text-ink">
            {meta.support_email}
          </a>
        </span>
      </div>
    </form>
  );
}
