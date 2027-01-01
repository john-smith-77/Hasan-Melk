import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, MapPin, Search, Sparkles } from "lucide-react";

import { AssistantClient } from "@/components/assistant/assistant-client";
import { PageHero } from "@/components/page-hero";
import { serverApiOrNull } from "@/lib/api";
import type { AssistantMeta } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "دستیار هوش مصنوعی جستجوی ملک",
  description:
    "درخواست خود را به زبان فارسی از دستیار هوش مصنوعی ایران ملک بپرسید؛ مثلاً «خانه‌ای در نزدیکی مدرسه» یا «آپارتمان سه‌خوابه اجاره‌ای نزدیک مترو». دستیار ملک‌های مناسب را با دلیل تطابق پیدا می‌کند.",
  alternates: { canonical: "/assistant" },
  openGraph: {
    type: "website",
    title: "دستیار هوش مصنوعی جستجوی ملک | ایران ملک",
    description:
      "جستجوی ملک با زبان طبیعی؛ نزدیکی به مدرسه، مترو، بیمارستان، پارک و سایر امکانات محله را از دستیار هوش مصنوعی ایران ملک بپرسید.",
    url: "/assistant",
  },
};

function paramString(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] || "";
  return value || "";
}

export default async function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const initialQuery = paramString(params.q || params.query).slice(0, 600);
  const meta = await serverApiOrNull<AssistantMeta>("/assistant/");

  const highlights = [
    {
      icon: <Sparkles className="h-4 w-4" />,
      title: "فهم درخواست‌های پیچیده",
      description: "ترکیب نوع معامله، بودجه، تعداد خواب، امکانات و مجاورت را یک‌جا بگویید.",
    },
    {
      icon: <MapPin className="h-4 w-4" />,
      title: "نزدیکی واقعی به امکانات",
      description: "فاصله آگهی تا مدرسه، دانشگاه، بیمارستان، مترو، پارک و مراکز خرید محاسبه می‌شود.",
    },
    {
      icon: <Search className="h-4 w-4" />,
      title: "شفاف و قابل ادامه",
      description: "هر نتیجه دلیل تطابق دارد و می‌توانید همان فیلترها را در جستجوی پیشرفته ادامه دهید.",
    },
  ];

  return (
    <>
      <PageHero
        eyebrow="دستیار هوش مصنوعی ایران ملک"
        title="هر چیزی که می‌خواهید، به زبان خودتان بپرسید"
        description="فیلترهای ساده همیشه کافی نیستند؛ مثلاً «یک خانه می‌خواهم که در نزدیکی یک مدرسه باشد». دستیار هوش مصنوعی ایران ملک درخواست شما را می‌فهمد، آن را به فیلترهای دقیق و فاصله واقعی تا امکانات محله تبدیل می‌کند و بهترین آگهی‌های فعال را با دلیل تطابق نشان می‌دهد."
        breadcrumb={[{ label: "دستیار هوش مصنوعی" }]}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {highlights.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-line bg-white/85 px-4 py-3.5 shadow-[0_12px_30px_-24px_rgba(16,28,44,0.35)] backdrop-blur"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  {item.icon}
                </span>
                <p className="text-xs font-black text-ink sm:text-[13px]">{item.title}</p>
              </div>
              <p className="mt-2 text-[11px] leading-6 text-slate-500">{item.description}</p>
            </div>
          ))}
        </div>
      </PageHero>

      <div className="container-page py-8 lg:py-10">
        <AssistantClient initialQuery={initialQuery} meta={meta} />

        <section className="relative mt-12 overflow-hidden rounded-3xl bg-ink p-6 text-white sm:p-8">
          <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-brand/30 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-xl font-black sm:text-2xl">می‌خواهید با یک مشاور انسانی هم صحبت کنید؟</h2>
              <p className="mt-2 text-sm leading-7 text-white/70">
                کارشناسان ایران ملک در شعب حضوری و آژانس‌های دارای پروانه، بازدید و معامله را با شما هماهنگ می‌کنند؛ یا
                می‌توانید جستجوی دقیق‌تر را در صفحه جستجوی ملک ادامه دهید.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/branches"
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-brand/90"
              >
                شعب حضوری ایران ملک
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link
                href="/search"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/15"
              >
                جستجوی پیشرفته ملک
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
