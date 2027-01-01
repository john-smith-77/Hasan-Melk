"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TriangleAlert,
} from "lucide-react";

import { ListingCard, ListingCardSkeleton } from "@/components/listing-card";
import { EmptyState, Spinner } from "@/components/ui";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import { ASSISTANT_FALLBACK_EXAMPLES } from "@/lib/constants";
import { formatNumber, toPersianDigits } from "@/lib/format";
import type { AssistantMeta, AssistantResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 24;

export function AssistantClient({
  initialQuery,
  meta,
}: {
  initialQuery: string;
  meta: AssistantMeta | null;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [data, setData] = useState<AssistantResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(meta?.limits.default_limit || DEFAULT_LIMIT);
  const requestRef = useRef(0);

  const examples = meta?.examples?.length ? meta.examples : ASSISTANT_FALLBACK_EXAMPLES;
  const maxQuery = meta?.limits.max_query_length || 600;
  const minLimit = meta?.limits.default_limit || DEFAULT_LIMIT;
  const maxLimit = meta?.limits.max_limit || MAX_LIMIT;
  const aiEnabled = Boolean(meta?.ai_enabled);
  const engineLabel = aiEnabled ? "هوش مصنوعی + تحلیل قواعد فارسی" : "تحلیل‌گر زبانی ایران ملک";

  const runSearch = useCallback(
    async (rawQuery: string, nextLimit = minLimit, syncUrl = true) => {
      const trimmed = rawQuery.trim();
      if (!trimmed) {
        setError("لطفاً درخواست خود را به فارسی و کامل بنویسید.");
        return;
      }
      const requestId = requestRef.current + 1;
      requestRef.current = requestId;
      setLoading(true);
      setError(null);
      if (syncUrl && typeof window !== "undefined") {
        window.history.replaceState(null, "", `/assistant?q=${encodeURIComponent(trimmed)}`);
      }
      try {
        const response = await apiFetch<AssistantResponse>("/assistant/", {
          method: "POST",
          body: { query: trimmed, limit: nextLimit },
        });
        if (requestRef.current !== requestId) return;
        setData(response);
        setLimit(nextLimit);
      } catch (err) {
        if (requestRef.current !== requestId) return;
        setData(null);
        setError(extractErrorMessages(err)[0] || "ارتباط با دستیار برقرار نشد. لطفاً دوباره تلاش کنید.");
      } finally {
        if (requestRef.current === requestId) setLoading(false);
      }
    },
    [minLimit],
  );

  useEffect(() => {
    if (initialQuery.trim()) {
      void runSearch(initialQuery, minLimit, false);
    }
  }, [initialQuery, minLimit, runSearch]);

  useEffect(() => {
    return () => {
      requestRef.current += 1;
    };
  }, []);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runSearch(query, minLimit, true);
  };

  const handleExample = (example: string) => {
    setQuery(example);
    void runSearch(example, minLimit, true);
  };

  const handleReset = () => {
    requestRef.current += 1;
    setQuery("");
    setData(null);
    setError(null);
    setLoading(false);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/assistant");
    }
  };

  const handleShowMore = () => {
    if (!data) return;
    void runSearch(data.query, Math.min(maxLimit, limit + minLimit), false);
  };

  return (
    <div>
      <form
        onSubmit={handleSubmit}
        className="relative overflow-hidden rounded-3xl border border-line bg-white p-4 shadow-[0_18px_50px_-34px_rgba(16,28,44,0.55)] sm:p-6"
      >
        <div className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-soft text-brand ring-1 ring-brand/15">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-black text-ink">درخواست خود را طبیعی بنویسید</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  لازم نیست فیلترها را دستی انتخاب کنید؛ ترکیب شهر، بودجه، امکانات و مجاورت را یک‌جا بگویید.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              {engineLabel}
            </span>
          </div>

          <label htmlFor="assistant-query" className="mt-5 block text-xs font-bold text-slate-600">
            درخواست شما
          </label>
          <textarea
            id="assistant-query"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={maxQuery}
            rows={3}
            disabled={loading}
            placeholder="مثلاً: یک خانه می‌خواهم که در نزدیکی یک مدرسه باشد؛ یا آپارتمان سه‌خوابه اجاره‌ای در تهران نزدیک مترو تا ۳۰ میلیون"
            className="input-base mt-2 min-h-[112px] w-full resize-y py-3 leading-8"
          />

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] leading-5 text-slate-400">
              دستیار فقط میان آگهی‌های فعال جستجو می‌کند و نزدیکی به مدرسه، دانشگاه، بیمارستان، مترو، پارک، مرکز خرید و
              سایر امکانات را بر اساس فاصله واقعی محاسبه می‌کند.
            </p>
            <div className="flex shrink-0 items-center gap-2">
              {(data || query) && (
                <button type="button" onClick={handleReset} className="btn-secondary !px-3.5 !py-2.5 text-xs">
                  <RotateCcw className="h-3.5 w-3.5" />
                  پاک کردن
                </button>
              )}
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="btn-primary !px-5 !py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                {loading ? "در حال تحلیل..." : "پرسیدن از دستیار"}
              </button>
            </div>
          </div>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
          <Sparkles className="h-3.5 w-3.5 text-brand" />
          نمونه درخواست‌ها:
        </span>
        {examples.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => handleExample(example)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-600 transition hover:border-brand/40 hover:bg-brand-soft hover:text-brand disabled:opacity-60"
          >
            {example}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="leading-7">{error}</p>
        </div>
      )}

      {loading && (
        <div className="mt-8">
          <div className="flex items-center gap-2.5 rounded-2xl border border-brand/20 bg-brand-soft px-4 py-3.5 text-sm font-semibold text-brand">
            <Spinner className="h-4 w-4" />
            دستیار در حال تحلیل درخواست شما، جستجو میان آگهی‌های فعال و محاسبه فاصله تا امکانات اطراف است...
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <ListingCardSkeleton key={index} />
            ))}
          </div>
        </div>
      )}

      {!loading && data && (
        <div className="mt-8">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_16px_44px_-32px_rgba(16,28,44,0.45)]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-brand">
                  <Sparkles className="h-3.5 w-3.5" />
                  تفسیر درخواست شما
                </p>
                <p className="mt-2 text-sm leading-8 text-slate-700">{data.interpretation.summary}</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-600">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                {data.engine === "local+ai" ? "هوش مصنوعی + قواعد محلی" : "موتور تحلیل فارسی ایران ملک"}
              </span>
            </div>

            {data.interpretation.chips.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {data.interpretation.chips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-[11px] font-bold text-brand"
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    {chip.label}
                  </span>
                ))}
              </div>
            )}

            {data.interpretation.notes && data.interpretation.notes.length > 0 && (
              <div className="mt-4 space-y-1.5 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-6 text-slate-600 ring-1 ring-slate-200/70">
                {data.interpretation.notes.map((note) => (
                  <p key={note} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    {note}
                  </p>
                ))}
              </div>
            )}

            {data.relaxed && (
              <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3.5 text-xs leading-6 text-amber-900 ring-1 ring-amber-200/80">
                <p className="flex items-start gap-2 font-bold">
                  <TriangleAlert className="mt-1 h-3.5 w-3.5 shrink-0" />
                  با فیلترهای دقیق درخواست نتیجه‌ای پیدا نشد؛ برای نمایش پیشنهادها شرایط کمی بازتر شد:
                </p>
                <ul className="mt-1.5 list-inside list-disc space-y-1 pr-5">
                  {data.relaxed_labels.map((label) => (
                    <li key={label}>{label}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-4 flex flex-col gap-3 border-t border-dashed border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-600">
                <span className="font-black text-ink">{formatNumber(data.total)}</span>
                <span>ملک مناسب با درخواست شما پیدا شد</span>
                <span className="hidden h-4 w-px bg-slate-200 sm:block" />
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-brand" />
                  {data.interpretation.nearby.length > 0
                    ? `نزدیکی به ${data.interpretation.nearby.map((item) => item.kind_label).join("، ")}`
                    : "جستجو بر اساس فیلترهای استخراج‌شده"}
                </span>
              </div>
              <Link
                href={data.search_query ? `/search?${data.search_query}` : "/search"}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-brand/40 hover:text-brand"
              >
                <Search className="h-3.5 w-3.5" />
                {data.search_query ? "ادامه در جستجوی پیشرفته" : "جستجوی پیشرفته ملک"}
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          {data.results.length === 0 ? (
            <EmptyState
              className="mt-6"
              icon={<Search className="h-6 w-6" />}
              title="پاسخی برای این درخواست پیدا نشد"
              description={
                data.suggestions.length > 0
                  ? data.suggestions.join(" ")
                  : "درخواست خود را ساده‌تر بنویسید یا فیلترهای شهر، بودجه و امکانات را تغییر دهید."
              }
              action={
                <Link href="/search" className="btn-primary">
                  جستجوی ملک با فیلترهای پیشرفته
                </Link>
              }
            />
          ) : (
            <>
              <div className="mt-6 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-bold text-ink">
                  {data.count < data.total
                    ? `نمایش ${toPersianDigits(data.count)} مورد از ${toPersianDigits(data.total)} نتیجه برتر`
                    : "نتایج بر اساس میزان تطابق و نزدیکی به امکانات مرتب شده‌اند"}
                </p>
                <p className="text-xs text-slate-500">
                  امتیاز تطابق ترکیبی از فیلترهای خواسته‌شده و فاصله واقعی تا امکانات است.
                </p>
              </div>

              <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {data.results.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    matchScore={listing.match_score}
                    matchReasons={listing.match_reasons}
                  />
                ))}
              </div>

              {data.total > data.results.length && data.results.length < maxLimit && (
                <div className="mt-8 flex justify-center">
                  <button type="button" onClick={handleShowMore} className="btn-secondary !px-6">
                    <Sparkles className="h-4 w-4 text-brand" />
                    نمایش {toPersianDigits(Math.min(minLimit, data.total - data.results.length))} نتیجه بیشتر
                  </button>
                </div>
              )}
            </>
          )}

          <p className="mt-8 flex items-start gap-2 rounded-xl bg-slate-50 px-4 py-3 text-[11px] leading-6 text-slate-500 ring-1 ring-slate-200/70">
            <ShieldCheck className="mt-1 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            نتایج دستیار پیشنهاد اولیه بر اساس آگهی‌های فعال است؛ قیمت‌ها به تومان و فاصله‌ها تقریبی هستند. پیش از هر
            معامله، بازدید حضوری و بررسی اسناد را انجام دهید.
          </p>
        </div>
      )}

      {!loading && !data && !error && (
        <section className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              title: "جستجوی معنایی به زبان فارسی",
              description:
                "«خانه‌ای نزدیک مدرسه»، «آپارتمان سه‌خوابه اجاره‌ای نزدیک مترو» یا «ملک سرمایه‌گذاری با پتانسیل رشد» را همان‌طور که می‌گویید بنویسید.",
            },
            {
              title: "فاصله واقعی تا امکانات محله",
              description:
                "دستیار نزدیک‌ترین مدرسه، دانشگاه، بیمارستان، مترو، پارک، سوپرمارکت و سایر نقاط شاخص را روی نقشه پیدا می‌کند و فاصله هر آگهی تا آن‌ها را حساب می‌کند.",
            },
            {
              title: "پیشنهاد هوشمند و شفاف",
              description:
                "هر نتیجه دلیل تطابق و امتیاز خود را نشان می‌دهد؛ اگر هیچ ملکی همه شرایط را نداشته باشد، دستیار پیشنهادهای نزدیک‌تر را با اطلاع‌رسانی کامل ارائه می‌کند.",
            },
          ].map((item, index) => (
            <div
              key={item.title}
              className={cn(
                "rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)]",
                index === 0 && "bg-gradient-to-br from-brand-soft/70 to-white",
              )}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand ring-1 ring-brand/10">
                {index === 0 ? (
                  <Sparkles className="h-5 w-5" />
                ) : index === 1 ? (
                  <MapPin className="h-5 w-5" />
                ) : (
                  <CheckCircle2 className="h-5 w-5" />
                )}
              </span>
              <h2 className="mt-3 text-sm font-black text-ink">{item.title}</h2>
              <p className="mt-1.5 text-xs leading-6 text-slate-500">{item.description}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
