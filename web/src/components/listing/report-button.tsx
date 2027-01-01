"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Flag, X } from "lucide-react";
import { toast } from "sonner";

import { Spinner } from "@/components/ui";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import { REPORT_REASONS } from "@/lib/constants";

export function ReportButton({
  slug,
  isLoggedIn,
  loginHref,
}: {
  slug: string;
  isLoggedIn: boolean;
  loginHref: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REPORT_REASONS[0].value);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const start = () => {
    if (!isLoggedIn) {
      toast.info("برای ثبت گزارش تخلف ابتدا وارد حساب کاربری شوید.");
      router.push(loginHref);
      return;
    }
    setError(null);
    setOpen(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result = await apiFetch<{ detail: string }>(`/listings/${encodeURIComponent(slug)}/report/`, {
        method: "POST",
        body: { reason, description: description.trim() },
      });
      toast.success(result.detail);
      setOpen(false);
      setDescription("");
    } catch (err) {
      setError(extractErrorMessages(err)[0] || "ثبت گزارش با خطا مواجه شد.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={start}
        className="mx-auto inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-rose-600"
      >
        <Flag className="h-3.5 w-3.5" />
        گزارش این آگهی
      </button>

      {open && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="بستن"
            className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
          <form onSubmit={submit} className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 text-right shadow-float">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-ink">گزارش تخلف آگهی</h2>
                <p className="mt-1 text-xs leading-6 text-slate-500">
                  گزارش شما محرمانه است و توسط تیم بررسی محتوا رسیدگی می‌شود.
                </p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="btn-ghost !px-2" aria-label="بستن">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5">
              <label className="label-base" htmlFor="report-reason">
                دلیل گزارش
              </label>
              <select
                id="report-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className="input-base"
              >
                {REPORT_REASONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4">
              <label className="label-base" htmlFor="report-description">
                توضیحات (اختیاری)
              </label>
              <textarea
                id="report-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="input-base min-h-[100px] resize-y leading-7"
                placeholder="اگر اطلاعات بیشتری دارید که به بررسی کمک می‌کند بنویسید…"
                maxLength={1000}
              />
            </div>

            {error && <p className="mt-3 text-xs font-medium text-rose-600">{error}</p>}

            <div className="mt-5 flex gap-2.5">
              <button type="submit" disabled={submitting} className="btn-primary flex-1">
                {submitting ? <Spinner className="h-4 w-4" /> : <Flag className="h-4 w-4" />}
                ارسال گزارش
              </button>
              <button type="button" onClick={() => setOpen(false)} className="btn-secondary">
                انصراف
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
