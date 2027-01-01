"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

import { Spinner } from "@/components/ui";
import { cn } from "@/lib/utils";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "تأیید",
  cancelLabel = "انصراف",
  tone = "danger",
  loading = false,
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary" | "dark";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const confirmClass =
    tone === "danger" ? "btn-primary" : tone === "dark" ? "btn-dark" : "btn-primary";

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label="بستن"
        className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
        onClick={() => !loading && onCancel()}
      />
      <div className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 text-right shadow-float">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-ink">{title}</h2>
            {description && <p className="mt-2 text-sm leading-7 text-slate-600">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="btn-ghost !px-2"
            aria-label="بستن"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {children && <div className="mt-4">{children}</div>}

        <div className="mt-6 flex gap-2.5">
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={cn(confirmClass, "flex-1")}
          >
            {loading && <Spinner className="h-4 w-4" />}
            {confirmLabel}
          </button>
          <button type="button" onClick={onCancel} disabled={loading} className="btn-secondary">
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
