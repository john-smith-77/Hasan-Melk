"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { toast } from "sonner";

export function CopyLinkButton({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success("پیوند مقاله کپی شد.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("کپی پیوند ممکن نشد. می‌توانید نشانی صفحه را از نوار مرورگر کپی کنید.");
    }
  };

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className={
        className ||
        "inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 transition hover:border-slate-300 hover:text-ink"
      }
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Link2 className="h-3.5 w-3.5" />}
      {copied ? "کپی شد" : "کپی پیوند"}
    </button>
  );
}
