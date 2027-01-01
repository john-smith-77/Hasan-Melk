"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Edit3,
  KeyRound,
  Phone,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { Spinner } from "@/components/ui";
import { apiFetch, ApiError, extractErrorMessages } from "@/lib/api";
import { toEnglishDigits, toPersianDigits } from "@/lib/format";
import type { User } from "@/lib/types";
import { safeNextPath } from "@/lib/utils";

interface OTPRequestResponse {
  detail: string;
  expires_in: number;
  retry_after: number;
  dev_code?: string;
  dev_note?: string;
  sms_configured?: boolean;
}

interface OTPVerifyResponse {
  detail: string;
  user: User;
  is_new_user: boolean;
}

function normalizePhoneInput(raw: string): string {
  let value = toEnglishDigits(raw).replace(/[\s\-()]/g, "");
  if (value.startsWith("+98")) value = `0${value.slice(3)}`;
  else if (value.startsWith("0098")) value = `0${value.slice(4)}`;
  else if (value.startsWith("98") && value.length === 12) value = `0${value.slice(2)}`;
  else if (value.startsWith("9") && value.length === 10) value = `0${value}`;
  return value.replace(/\D/g, "").slice(0, 11);
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));
  const { user, loading, setUser, logout } = useAuth();

  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (step === "code") {
      window.setTimeout(() => codeInputRef.current?.focus(), 80);
    }
  }, [step]);

  const requestCode = useCallback(
    async (isResend = false) => {
      setError(null);
      setInfo(null);
      setSubmitting(true);
      try {
        const result = await apiFetch<OTPRequestResponse>("/auth/otp/request/", {
          method: "POST",
          body: { phone },
        });
        setDevCode(result.dev_code || null);
        setCooldown(result.retry_after || 60);
        setCode("");
        setStep("code");
        setInfo(
          isResend
            ? "کد تأیید جدید ارسال شد."
            : `کد تأیید به شماره ${toPersianDigits(phone)} ارسال شد.`,
        );
        toast.success(isResend ? "کد تأیید جدید ارسال شد." : "کد تأیید ارسال شد.");
      } catch (err) {
        if (err instanceof ApiError && err.data && typeof err.data === "object") {
          const retryAfter = (err.data as { retry_after?: number }).retry_after;
          if (retryAfter) setCooldown(retryAfter);
        }
        setError(extractErrorMessages(err)[0] || "ارسال کد تأیید با خطا مواجه شد.");
      } finally {
        setSubmitting(false);
      }
    },
    [phone],
  );

  const submitPhone = (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = normalizePhoneInput(phone);
    if (!/^09\d{9}$/.test(normalized)) {
      setError("شماره موبایل معتبر نیست. نمونه درست: ۰۹۱۲۱۲۳۴۵۶۷");
      return;
    }
    setPhone(normalized);
    void requestCode(false);
  };

  const submitCode = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const normalizedCode = toEnglishDigits(code).replace(/\D/g, "");
    if (normalizedCode.length !== 6) {
      setError("کد تأیید باید ۶ رقم باشد.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await apiFetch<OTPVerifyResponse>("/auth/otp/verify/", {
        method: "POST",
        body: { phone, code: normalizedCode },
      });
      setUser(result.user);
      toast.success(
        result.is_new_user
          ? "حساب شما ساخته شد. به ایران ملک خوش آمدید!"
          : `خوش آمدید${result.user.full_name ? `، ${result.user.full_name}` : ""}!`,
      );
      router.replace(nextPath);
      router.refresh();
    } catch (err) {
      setError(extractErrorMessages(err)[0] || "کد تأیید نادرست است.");
      setCode("");
      codeInputRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  const displayCode = useMemo(() => toPersianDigits(code), [code]);
  const formattedPhone = useMemo(() => toPersianDigits(phone), [phone]);

  if (!loading && user) {
    return (
      <div className="rounded-3xl border border-line bg-white p-7 text-center shadow-card sm:p-9">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-xl font-black text-ink">شما وارد حساب کاربری هستید</h1>
        <p className="mt-2 text-sm leading-7 text-slate-600">
          {user.full_name ? `${user.full_name} عزیز، ` : ""}به پنل کاربری خود در ایران ملک خوش آمدید.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link href="/dashboard" className="btn-primary">
            رفتن به پنل کاربری
            <ArrowRight className="h-4 w-4 rotate-180" />
          </Link>
          <button type="button" onClick={() => void logout()} className="btn-secondary">
            خروج و ورود با شماره دیگر
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[2rem] border border-line bg-white shadow-float">
      <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
        {/* Form */}
        <div className="p-6 sm:p-9">
          <div className="flex items-center justify-between">
            <Logo />
            <span className="rounded-full bg-brand-soft px-3 py-1 text-[11px] font-bold text-brand">
              ورود امن با موبایل
            </span>
          </div>

          {step === "phone" ? (
            <>
              <h1 className="mt-7 text-2xl font-black tracking-tight text-ink">ورود یا ثبت‌نام در ایران ملک</h1>
              <p className="mt-2.5 text-sm leading-7 text-slate-600">
                شماره موبایل خود را وارد کنید تا کد تأیید یک‌بارمصرف برایتان پیامک شود. اگر حساب
                ندارید، به‌صورت خودکار ثبت‌نام می‌شوید.
              </p>

              <form onSubmit={submitPhone} className="mt-6 space-y-4" noValidate>
                <div>
                  <label className="label-base" htmlFor="login-phone">
                    شماره موبایل
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                    <input
                      id="login-phone"
                      value={formattedPhone}
                      onChange={(event) => {
                        setPhone(normalizePhoneInput(event.target.value));
                        setError(null);
                      }}
                      placeholder="۰۹۱۲۱۲۳۴۵۶۷"
                      inputMode="tel"
                      autoComplete="tel"
                      autoFocus
                      dir="ltr"
                      className="input-base !h-[52px] pr-11 pl-4 text-left text-base font-semibold tracking-wider"
                    />
                  </div>
                  {error && (
                    <p className="mt-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium leading-6 text-rose-700">
                      {error}
                    </p>
                  )}
                </div>

                <button type="submit" disabled={submitting} className="btn-primary !h-[52px] w-full text-[15px]">
                  {submitting ? <Spinner className="h-4 w-4" /> : <KeyRound className="h-[18px] w-[18px]" />}
                  دریافت کد تأیید
                </button>

                <p className="text-center text-[11px] leading-6 text-slate-500">
                  با ورود یا ثبت‌نام،{" "}
                  <Link href="/terms" className="font-semibold text-brand hover:underline">
                    قوانین و مقررات
                  </Link>{" "}
                  و{" "}
                  <Link href="/privacy" className="font-semibold text-brand hover:underline">
                    حریم خصوصی
                  </Link>{" "}
                  را می‌پذیرید.
                </p>
              </form>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setError(null);
                  setInfo(null);
                }}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-brand"
              >
                <Edit3 className="h-3.5 w-3.5" />
                تغییر شماره موبایل
              </button>

              <h1 className="mt-3 text-2xl font-black tracking-tight text-ink">کد تأیید را وارد کنید</h1>
              <p className="mt-2.5 text-sm leading-7 text-slate-600">
                کد ۶ رقمی ارسال‌شده به شماره{" "}
                <span className="font-bold text-ink" dir="ltr">
                  {formattedPhone}
                </span>{" "}
                را وارد کنید.
              </p>

              {devCode && (
                <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-[11px] font-bold text-amber-900">حالت توسعه (سرویس پیامک متصل نیست)</p>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="text-2xl font-black tracking-[0.35em] text-amber-950" dir="ltr">
                      {toPersianDigits(devCode)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCode(devCode)}
                      className="rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-amber-950"
                    >
                      درج خودکار کد
                    </button>
                  </div>
                </div>
              )}

              {info && !error && (
                <p className="mt-4 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium leading-6 text-emerald-800">
                  {info}
                </p>
              )}

              <form onSubmit={submitCode} className="mt-5 space-y-4" noValidate>
                <div>
                  <label className="label-base" htmlFor="login-code">
                    کد تأیید ۶ رقمی
                  </label>
                  <input
                    ref={codeInputRef}
                    id="login-code"
                    value={displayCode}
                    onChange={(event) => {
                      setCode(toEnglishDigits(event.target.value).replace(/\D/g, "").slice(0, 6));
                      setError(null);
                    }}
                    placeholder="········"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    dir="ltr"
                    className="input-base !h-[58px] text-center text-2xl font-black tracking-[0.45em] placeholder:tracking-[0.3em] placeholder:text-slate-300"
                  />
                  {error && (
                    <p className="mt-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium leading-6 text-rose-700">
                      {error}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting || code.length !== 6}
                  className="btn-primary !h-[52px] w-full text-[15px]"
                >
                  {submitting ? <Spinner className="h-4 w-4" /> : <ShieldCheck className="h-[18px] w-[18px]" />}
                  تأیید و ورود
                </button>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">کد را دریافت نکردید؟</span>
                  <button
                    type="button"
                    disabled={cooldown > 0 || submitting}
                    onClick={() => void requestCode(true)}
                    className="font-bold text-brand transition hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
                  >
                    {cooldown > 0
                      ? `ارسال مجدد کد تا ${toPersianDigits(cooldown)} ثانیه دیگر`
                      : "ارسال مجدد کد تأیید"}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* Visual panel */}
        <div className="relative hidden overflow-hidden bg-ink p-9 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="grid-pattern pointer-events-none absolute inset-0 opacity-70" />
          <div className="pointer-events-none absolute -left-16 -top-20 h-72 w-72 rounded-full bg-brand/35 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" />

          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-rose-200">
              <Sparkles className="h-3.5 w-3.5" />
              تجربه‌ای ساده و امن
            </span>
            <h2 className="mt-5 text-2xl font-black leading-[1.6]">
              خانه‌ی مناسب را پیدا کنید،
              <br />
              درخواست بازدید بفرستید،
              <br />
              <span className="text-rose-300">بدون واسطه‌های اضافه.</span>
            </h2>
          </div>

          <ul className="relative mt-10 space-y-4">
            {[
              "ذخیره آگهی‌ها و جستجوهای مورد علاقه",
              "ثبت و مدیریت آگهی ملک به‌صورت رایگان",
              "دریافت و پیگیری درخواست‌های تماس و بازدید",
              "مدیریت پروفایل آژانس و پروانه کسب",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3 text-sm text-white/85">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-rose-300">
                  {item.includes("آژانس") ? <UserPlus className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                </span>
                {item}
              </li>
            ))}
          </ul>

          <p className="relative mt-10 text-[11px] leading-6 text-white/45">
            شماره موبایل شما فقط برای ورود و پیگیری درخواست‌ها استفاده می‌شود و در اختیار اشخاص
            ثالث قرار نمی‌گیرد.
          </p>
        </div>
      </div>
    </div>
  );
}
