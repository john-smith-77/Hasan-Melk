"use client";

import { useState } from "react";
import { CheckCircle2, Clock, LifeBuoy, Search, Ticket } from "lucide-react";

import { Spinner } from "@/components/ui";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import { SUPPORT_STATUS_BADGE, SUPPORT_STATUS_LABEL } from "@/lib/constants";
import { formatDateTimeFa, toEnglishDigits } from "@/lib/format";
import type { SupportTrackTicket } from "@/lib/types";
import { cn } from "@/lib/utils";

export function SupportTracker() {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<SupportTrackTicket | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setTicket(null);
    const cleanCode = code.trim().toUpperCase();
    const cleanPhone = toEnglishDigits(phone).replace(/[\s-]/g, "");
    if (!cleanCode) {
      setError("کد پیگیری تیکت را وارد کنید.");
      return;
    }
    if (!/^09\d{9}$/.test(cleanPhone)) {
      setError("شماره موبایل معتبر وارد کنید. مثال: ۰۹۱۲۱۲۳۴۵۶۷");
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams({ code: cleanCode, phone: cleanPhone });
      const response = await apiFetch<{ ticket: SupportTrackTicket }>(`/support/track/?${params.toString()}`);
      setTicket(response.ticket);
    } catch (err) {
      setError(extractErrorMessages(err)[0] || "دریافت وضعیت تیکت ممکن نشد.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-3xl border border-white/20 bg-white p-5 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.55)] sm:p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
          <Search className="h-5 w-5" />
        </span>
        <div>
          <h3 className="text-base font-black text-ink">جستجوی تیکت</h3>
          <p className="mt-0.5 text-[11px] text-slate-500">کد پیگیری و شماره موبایل ثبت‌شده را وارد کنید.</p>
        </div>
      </div>

      <form onSubmit={submit} noValidate className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <label htmlFor="track-code" className="mb-1.5 block text-[11px] font-bold text-slate-700">
            کد پیگیری
          </label>
          <input
            id="track-code"
            type="text"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="SUP-XXXXXX"
            dir="ltr"
            autoCapitalize="characters"
            className="input-field !py-2.5 text-left !text-xs font-bold tracking-wider"
          />
        </div>
        <div>
          <label htmlFor="track-phone" className="mb-1.5 block text-[11px] font-bold text-slate-700">
            شماره موبایل
          </label>
          <input
            id="track-phone"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="۰۹۱۲۱۲۳۴۵۶۷"
            dir="ltr"
            className="input-field !py-2.5 text-right !text-xs"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="btn-primary h-[42px] justify-center !px-5 !py-2.5 !text-xs disabled:opacity-70 sm:w-auto"
        >
          {loading ? <Spinner className="h-3.5 w-3.5" /> : <Search className="h-3.5 w-3.5" />}
          {loading ? "در حال بررسی…" : "پیگیری"}
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold leading-6 text-rose-700"
        >
          {error}
        </div>
      )}

      {ticket && (
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              اطلاعات تیکت پیدا شد
            </span>
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-bold",
                SUPPORT_STATUS_BADGE[ticket.status] || "bg-slate-100 text-slate-600",
              )}
            >
              {ticket.status_label || SUPPORT_STATUS_LABEL[ticket.status]}
            </span>
          </div>
          <div className="mt-3 grid gap-2.5 text-xs text-slate-600 sm:grid-cols-2">
            <div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2">
              <Ticket className="h-4 w-4 shrink-0 text-teal-600" />
              کد پیگیری:
              <span dir="ltr" className="font-black tracking-wider text-ink">
                {ticket.tracking_code}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2">
              <LifeBuoy className="h-4 w-4 shrink-0 text-teal-600" />
              دسته: <span className="font-bold text-ink">{ticket.category_label}</span>
            </div>
            <div className="flex items-start gap-2 rounded-xl bg-white/80 px-3 py-2 sm:col-span-2">
              <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
              <span className="font-bold text-ink">{ticket.subject}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2">
              <Clock className="h-4 w-4 shrink-0 text-teal-600" />
              ثبت: <span className="font-bold text-ink">{formatDateTimeFa(ticket.created_at)}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2">
              <Clock className="h-4 w-4 shrink-0 text-teal-600" />
              آخرین به‌روزرسانی: <span className="font-bold text-ink">{formatDateTimeFa(ticket.updated_at)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
