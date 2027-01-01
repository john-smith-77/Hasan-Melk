"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  Copy,
  MessageSquareText,
  PhoneCall,
  Send,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { Spinner } from "@/components/ui";
import { apiFetch, ApiError, extractErrorMessages } from "@/lib/api";
import { toEnglishDigits } from "@/lib/format";
import type {
  ConsultationChannel,
  ConsultationMeta,
  ConsultationPreferredTime,
  ConsultationRequest,
  ConsultationTopic,
  MiniCity,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface ConsultationFormProps {
  meta: ConsultationMeta;
  cities: MiniCity[];
  initialTopic?: ConsultationTopic;
}

function formatPreferredDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);
  } catch {
    return value;
  }
}

export function ConsultationForm({ meta, cities, initialTopic }: ConsultationFormProps) {
  const { user } = useAuth();
  const defaultTopic = initialTopic || meta.topics[0]?.value || "buy";
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState<ConsultationTopic>(defaultTopic);
  const [cityId, setCityId] = useState("");
  const [channel, setChannel] = useState<ConsultationChannel>(meta.channels[0]?.value || "phone");
  const [preferredTime, setPreferredTime] = useState<ConsultationPreferredTime>(
    meta.preferred_times[0]?.value || "any",
  );
  const [preferredDate, setPreferredDate] = useState("");
  const [budget, setBudget] = useState("");
  const [message, setMessage] = useState("");
  const [minDate, setMinDate] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ detail: string; consultation: ConsultationRequest } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    setMinDate(local.toISOString().slice(0, 10));
  }, []);

  useEffect(() => {
    if (initialTopic) setTopic(initialTopic);
  }, [initialTopic]);

  useEffect(() => {
    if (!user) return;
    setFullName((current) => current || user.full_name || "");
    setPhone((current) => current || user.phone || "");
  }, [user]);

  const selectedTopicLabel = useMemo(
    () => meta.topics.find((item) => item.value === topic)?.label || "",
    [meta.topics, topic],
  );
  const selectedChannelLabel = useMemo(
    () => meta.channels.find((item) => item.value === channel)?.label || "",
    [meta.channels, channel],
  );
  const selectedTimeLabel = useMemo(
    () => meta.preferred_times.find((item) => item.value === preferredTime)?.label || "",
    [meta.preferred_times, preferredTime],
  );

  const validate = () => {
    const errors: Record<string, string> = {};
    if (fullName.trim().length < 3) errors.full_name = "نام و نام خانوادگی را کامل وارد کنید.";
    const normalizedPhone = toEnglishDigits(phone).replace(/[\s-]/g, "");
    if (!/^09\d{9}$/.test(normalizedPhone)) {
      errors.phone = "شماره موبایل معتبر وارد کنید. مثال: ۰۹۱۲۱۲۳۴۵۶۷";
    }
    if (preferredDate && minDate && preferredDate < minDate) {
      errors.preferred_date = "تاریخ پیشنهادی نمی‌تواند در گذشته باشد.";
    }
    if (message.trim().length > 0 && message.trim().length < 10) {
      errors.message = "توضیحات را کمی کامل‌تر بنویسید (حداقل ۱۰ حرف).";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const resetForm = () => {
    setResult(null);
    setCopied(false);
    setError(null);
    setFieldErrors({});
    setMessage("");
    setBudget("");
    setPreferredDate("");
    setPreferredTime(meta.preferred_times[0]?.value || "any");
    setChannel(meta.channels[0]?.value || "phone");
    setCityId("");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        full_name: fullName.trim(),
        phone: toEnglishDigits(phone).replace(/[\s-]/g, ""),
        topic,
        city_id: cityId ? Number(cityId) : null,
        preferred_channel: channel,
        preferred_time: preferredTime,
        preferred_date: preferredDate || null,
        budget: budget.trim(),
        message: message.trim(),
      };
      const response = await apiFetch<{ detail: string; consultation: ConsultationRequest }>(
        "/consultations/",
        { method: "POST", body: payload },
      );
      toast.success("درخواست مشاوره شما ثبت شد.");
      setResult(response);
    } catch (err) {
      const messages = extractErrorMessages(err);
      setError(messages[0] || "ثبت درخواست مشاوره با خطا مواجه شد.");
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
      await navigator.clipboard.writeText(result.consultation.tracking_code);
      setCopied(true);
      toast.success("کد پیگیری کپی شد.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("کپی خودکار ممکن نشد؛ کد را دستی یادداشت کنید.");
    }
  };

  if (result) {
    const consultation = result.consultation;
    return (
      <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-card sm:p-8">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </span>
        <h2 className="mt-5 text-xl font-black text-ink sm:text-2xl">درخواست مشاوره شما ثبت شد</h2>
        <p className="mt-3 text-sm leading-8 text-slate-600">{result.detail}</p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5">
          <div>
            <p className="text-[11px] font-semibold text-emerald-700">کد پیگیری درخواست</p>
            <p dir="ltr" className="mt-1 text-lg font-black tracking-wider text-emerald-900">
              {consultation.tracking_code}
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
            <MessageSquareText className="h-4 w-4 text-brand" />
            موضوع: <span className="font-bold text-ink">{consultation.topic_label}</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5">
            <PhoneCall className="h-4 w-4 text-brand" />
            روش مشاوره: <span className="font-bold text-ink">{consultation.preferred_channel_label}</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5">
            <Clock className="h-4 w-4 text-brand" />
            بازه زمانی: <span className="font-bold text-ink">{consultation.preferred_time_label}</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5">
            <PhoneCall className="h-4 w-4 text-brand" />
            شماره تماس:{" "}
            <span dir="ltr" className="font-bold text-ink">
              {consultation.phone}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2.5">
          <button type="button" onClick={resetForm} className="btn-secondary">
            ثبت درخواست جدید
          </button>
          <Link href="/search" className="btn-primary">
            جستجوی ملک
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Link href="/assistant" className="btn-secondary">
            <Sparkles className="h-4 w-4" />
            دستیار هوش مصنوعی
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      id="consultation-form"
      onSubmit={submit}
      noValidate
      className="scroll-mt-24 rounded-3xl border border-line bg-white p-5 shadow-card sm:p-7"
    >
      <div className="flex items-start gap-3.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <MessageSquareText className="h-6 w-6" />
        </span>
        <div>
          <h2 className="text-lg font-black text-ink sm:text-xl">فرم درخواست مشاوره</h2>
          <p className="mt-1.5 text-xs leading-6 text-slate-500 sm:text-sm">
            اطلاعات خود را وارد کنید؛ کارشناس مرتبط با موضوع شما در کوتاه‌ترین زمان تماس می‌گیرد.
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
          <label htmlFor="consultation-full-name" className="mb-1.5 block text-xs font-bold text-slate-700">
            نام و نام خانوادگی <span className="text-brand">*</span>
          </label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="consultation-full-name"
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
          <label htmlFor="consultation-phone" className="mb-1.5 block text-xs font-bold text-slate-700">
            شماره موبایل <span className="text-brand">*</span>
          </label>
          <div className="relative">
            <PhoneCall className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="consultation-phone"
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
          موضوع مشاوره <span className="text-brand">*</span>
        </span>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="موضوع مشاوره">
          {meta.topics.map((item) => {
            const active = topic === item.value;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => setTopic(item.value)}
                className={cn(
                  "rounded-xl border px-3.5 py-2.5 text-right text-xs font-bold transition sm:text-[13px]",
                  active
                    ? "border-brand bg-brand-soft text-brand shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-brand/30 hover:bg-slate-50",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {fieldErrors.topic && <p className="field-error">{fieldErrors.topic}</p>}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="consultation-city" className="mb-1.5 block text-xs font-bold text-slate-700">
            شهر ملک یا محل مشاوره
          </label>
          <select
            id="consultation-city"
            value={cityId}
            onChange={(event) => setCityId(event.target.value)}
            className="input-field"
          >
            <option value="">مهم نیست / سراسر ایران</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
                {city.province ? ` (${city.province})` : ""}
              </option>
            ))}
          </select>
          {fieldErrors.city_id && <p className="field-error">{fieldErrors.city_id}</p>}
        </div>

        <div>
          <label htmlFor="consultation-channel" className="mb-1.5 block text-xs font-bold text-slate-700">
            روش مشاوره
          </label>
          <select
            id="consultation-channel"
            value={channel}
            onChange={(event) => setChannel(event.target.value as ConsultationChannel)}
            className="input-field"
          >
            {meta.channels.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          {fieldErrors.preferred_channel && <p className="field-error">{fieldErrors.preferred_channel}</p>}
        </div>

        <div>
          <label htmlFor="consultation-time" className="mb-1.5 block text-xs font-bold text-slate-700">
            بازه زمانی مناسب برای تماس
          </label>
          <select
            id="consultation-time"
            value={preferredTime}
            onChange={(event) => setPreferredTime(event.target.value as ConsultationPreferredTime)}
            className="input-field"
          >
            {meta.preferred_times.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          {fieldErrors.preferred_time && <p className="field-error">{fieldErrors.preferred_time}</p>}
        </div>

        <div>
          <label htmlFor="consultation-date" className="mb-1.5 block text-xs font-bold text-slate-700">
            تاریخ پیشنهادی <span className="font-normal text-slate-400">(اختیاری)</span>
          </label>
          <div className="relative">
            <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="consultation-date"
              type="date"
              value={preferredDate}
              min={minDate}
              onChange={(event) => setPreferredDate(event.target.value)}
              className="input-field pl-9"
              aria-invalid={Boolean(fieldErrors.preferred_date)}
            />
          </div>
          {fieldErrors.preferred_date && <p className="field-error">{fieldErrors.preferred_date}</p>}
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="consultation-budget" className="mb-1.5 block text-xs font-bold text-slate-700">
          بودجه یا بازه قیمتی <span className="font-normal text-slate-400">(اختیاری)</span>
        </label>
        <input
          id="consultation-budget"
          type="text"
          value={budget}
          onChange={(event) => setBudget(event.target.value)}
          placeholder="مثلاً تا ۵ میلیارد تومان یا اجاره ماهانه تا ۳۰ میلیون"
          maxLength={120}
          className="input-field"
          aria-invalid={Boolean(fieldErrors.budget)}
        />
        {fieldErrors.budget && <p className="field-error">{fieldErrors.budget}</p>}
      </div>

      <div className="mt-5">
        <label htmlFor="consultation-message" className="mb-1.5 block text-xs font-bold text-slate-700">
          توضیحات درخواست <span className="font-normal text-slate-400">(اختیاری)</span>
        </label>
        <textarea
          id="consultation-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          maxLength={1500}
          placeholder="مثلاً: دنبال آپارتمان دوخوابه نزدیک مترو در تهران هستم و می‌خواهم شرایط سند و وام را هم بررسی کنم."
          className="input-field resize-y leading-7"
          aria-invalid={Boolean(fieldErrors.message)}
        />
        <div className="mt-1 flex items-center justify-between gap-2">
          {fieldErrors.message ? (
            <p className="field-error !mt-0">{fieldErrors.message}</p>
          ) : (
            <p className="text-[11px] leading-5 text-slate-400">
              هرچه دقیق‌تر بنویسید، کارشناس ما دقیق‌تر راهنمایی‌تان می‌کند.
            </p>
          )}
          <span className="shrink-0 text-[10px] text-slate-400">{toEnglishDigits(String(message.length))}/۱۵۰۰</span>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex max-w-md items-start gap-2 text-[11px] leading-6 text-slate-500">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          اطلاعات تماس شما فقط برای هماهنگی همین مشاوره در اختیار کارشناسان ایران ملک قرار می‌گیرد و به‌صورت عمومی
          نمایش داده نمی‌شود.
        </p>
        <button type="submit" disabled={submitting} className="btn-primary shrink-0 !px-6 !py-3 disabled:opacity-70">
          {submitting ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
          {submitting ? "در حال ثبت درخواست…" : "ارسال درخواست مشاوره"}
        </button>
      </div>

      {/* Hidden summary for accessibility / no-JS context */}
      <p className="sr-only">
        انتخاب فعلی: {selectedTopicLabel}، {selectedChannelLabel}، {selectedTimeLabel}
        {preferredDate ? `، تاریخ ${formatPreferredDate(preferredDate)}` : ""}
      </p>
    </form>
  );
}
