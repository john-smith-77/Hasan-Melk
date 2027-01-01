import { PageHero } from "@/components/page-hero";

export interface LegalSection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

export function LegalPage({
  title,
  description,
  updatedAt,
  intro,
  sections,
}: {
  title: string;
  description: string;
  updatedAt: string;
  intro: string[];
  sections: LegalSection[];
}) {
  return (
    <>
      <PageHero breadcrumb={[{ label: title }]} eyebrow="صفحات قانونی" title={title} description={description}>
        <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-500">
          آخرین به‌روزرسانی: {updatedAt}
        </p>
      </PageHero>

      <div className="container-page py-10 lg:py-14">
        <div className="grid items-start gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="hidden lg:sticky lg:top-[96px] lg:block">
            <nav className="rounded-2xl border border-line bg-white p-3" aria-label="فهرست بخش‌ها">
              <p className="px-3 py-2 text-xs font-bold text-slate-400">در این صفحه</p>
              <ul className="space-y-0.5">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium leading-6 text-slate-600 transition hover:bg-brand-soft hover:text-brand"
                    >
                      <span className="w-5 shrink-0 text-[11px] font-black text-slate-400">
                        {(index + 1).toLocaleString("fa-IR")}
                      </span>
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          <article className="min-w-0 rounded-2xl border border-line bg-white p-6 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-8">
            <div className="space-y-3 rounded-2xl bg-cream/70 p-4 text-sm leading-8 text-slate-700">
              {intro.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-8 space-y-9">
              {sections.map((section, index) => (
                <section key={section.id} id={section.id} className="scroll-mt-28">
                  <h2 className="flex items-center gap-2.5 text-base font-black text-ink sm:text-lg">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-xs font-black text-brand">
                      {(index + 1).toLocaleString("fa-IR")}
                    </span>
                    {section.title}
                  </h2>
                  <div className="mt-3 space-y-3 pr-9 text-sm leading-8 text-slate-600">
                    {section.paragraphs?.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                    {section.bullets && section.bullets.length > 0 && (
                      <ul className="space-y-2 pr-5 [list-style:disc] marker:text-brand">
                        {section.bullets.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              ))}
            </div>
          </article>
        </div>
      </div>
    </>
  );
}
