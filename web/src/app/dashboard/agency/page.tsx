"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Building2,
  Clock,
  FileBadge2,
  ImagePlus,
  Info,
  MapPin,
  Phone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { ButtonSpinner } from "@/components/dashboard/button-spinner";
import { EmptyState, Skeleton } from "@/components/ui";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import { formatDateFa } from "@/lib/format";
import { groupCitiesByProvince } from "@/lib/locations";
import type { AgencyMe, City, LocationsResponse, MyAgencyResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

interface FormState {
  name: string;
  license_number: string;
  city: string;
  phone: string;
  address: string;
  bio: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  license_number: "",
  city: "",
  phone: "",
  address: "",
  bio: "",
};

const MAX_LOGO_MB = 5;
const MAX_LICENSE_MB = 8;

const AGENCY_STATUS: Record<
  string,
  { box: string; icon: React.ReactNode; title: string; description: string }
> = {
  pending: {
    box: "border-amber-200 bg-amber-50 text-amber-900",
    icon: <Clock className="h-5 w-5" />,
    title: "پروانه کسب در انتظار تأیید است",
    description:
      "اطلاعات آژانس شما ثبت شده و در صف بررسی تیم ایران ملک قرار دارد. نتیجه بررسی معمولاً کمتر از ۲۴ ساعت کاری زمان می‌برد. تا زمان تأیید، امکان انتشار آگهی به نام آژانس وجود ندارد.",
  },
  verified: {
    box: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icon: <BadgeCheck className="h-5 w-5" />,
    title: "پروانه کسب آژانس تأیید شده است",
    description:
      "پروفایل عمومی آژانس شما در صفحه آژانس‌های املاک نمایش داده می‌شود و می‌توانید آگهی‌های جدید را به نام آژانس ثبت کنید.",
  },
  rejected: {
    box: "border-rose-200 bg-rose-50 text-rose-900",
    icon: <ShieldAlert className="h-5 w-5" />,
    title: "درخواست تأیید آژانس رد شد",
    description:
      "اطلاعات یا تصویر پروانه کسب نیاز به اصلاح دارد. پس از ویرایش و ذخیره فرم، وضعیت آژانس دوباره به «در انتظار تأیید» تغییر می‌کند.",
  },
  suspended: {
    box: "border-rose-200 bg-rose-50 text-rose-900",
    icon: <ShieldAlert className="h-5 w-5" />,
    title: "حساب آژانس معلق شده است",
    description: "برای پیگیری با پشتیبانی ایران ملک تماس بگیرید.",
  },
};

function validateImage(file: File, maxMb: number, label: string): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return `${label} باید با فرمت JPG، PNG یا WEBP باشد.`;
  }
  if (file.size > maxMb * 1024 * 1024) {
    return `حجم ${label} نباید بیشتر از ${maxMb.toLocaleString("fa-IR")} مگابایت باشد.`;
  }
  return null;
}

function fileLabel(file: File | null): string {
  return file ? file.name : "";
}

export default function DashboardAgencyPage() {
  const { refresh } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [agency, setAgency] = useState<AgencyMe | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [roleLabel, setRoleLabel] = useState<string | null>(null);
  const [cities, setCities] = useState<City[]>([]);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [logoInputKey, setLogoInputKey] = useState(0);
  const [licenseInputKey, setLicenseInputKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const logoRef = useRef<HTMLInputElement>(null);
  const licenseRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [myAgency, locations] = await Promise.all([
        apiFetch<MyAgencyResponse>("/my-agency/"),
        apiFetch<LocationsResponse>("/locations/"),
      ]);
      setAgency(myAgency.agency);
      setRole(myAgency.role);
      setRoleLabel(myAgency.role_label);
      setCities(locations.cities);
      if (myAgency.agency) {
        setForm({
          name: myAgency.agency.name || "",
          license_number: myAgency.agency.license_number || "",
          city: String(myAgency.agency.city_id || ""),
          phone: myAgency.agency.phone || "",
          address: myAgency.agency.address || "",
          bio: myAgency.agency.bio || "",
        });
      } else {
        setForm({ ...EMPTY_FORM, city: "" });
      }
      setLogoFile(null);
      setLicenseFile(null);
      setLogoInputKey((value) => value + 1);
      setLicenseInputKey((value) => value + 1);
    } catch (err) {
      setError(extractErrorMessages(err)[0] || "دریافت اطلاعات آژانس ممکن نشد.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const cityGroups = useMemo(() => groupCitiesByProvince(cities), [cities]);
  const canEdit = !agency || role === "owner" || role === "manager";
  const isCreate = agency === null;

  const logoPreview = useMemo(() => (logoFile ? URL.createObjectURL(logoFile) : null), [logoFile]);
  const licensePreview = useMemo(() => (licenseFile ? URL.createObjectURL(licenseFile) : null), [licenseFile]);
  useEffect(() => {
    return () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
    };
  }, [logoPreview]);
  useEffect(() => {
    return () => {
      if (licensePreview) URL.revokeObjectURL(licensePreview);
    };
  }, [licensePreview]);

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const pickLogo = (file: File | null) => {
    if (!file) {
      setLogoFile(null);
      setLogoInputKey((value) => value + 1);
      return;
    }
    const message = validateImage(file, MAX_LOGO_MB, "لوگو");
    if (message) {
      toast.error(message);
      setLogoInputKey((value) => value + 1);
      return;
    }
    if (fieldErrors.logo) setFieldErrors((prev) => ({ ...prev, logo: "" }));
    setLogoFile(file);
  };

  const pickLicense = (file: File | null) => {
    if (!file) {
      setLicenseFile(null);
      setLicenseInputKey((value) => value + 1);
      return;
    }
    const message = validateImage(file, MAX_LICENSE_MB, "تصویر پروانه کسب");
    if (message) {
      toast.error(message);
      setLicenseInputKey((value) => value + 1);
      return;
    }
    if (fieldErrors.license_image) setFieldErrors((prev) => ({ ...prev, license_image: "" }));
    setLicenseFile(file);
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (form.name.trim().length < 3) errors.name = "نام آژانس باید حداقل ۳ حرف باشد.";
    if (form.license_number.trim().length < 3) errors.license_number = "شماره پروانه کسب را کامل وارد کنید.";
    if (!form.city) errors.city = "شهر فعالیت آژانس را انتخاب کنید.";
    const phone = form.phone.trim().replace(/[\s\-()]/g, "");
    if (phone && !/^0\d{9,10}$/.test(phone)) errors.phone = "شماره تلفن دفتر معتبر نیست. مثال: ۰۲۱۸۸۷۷۶۶۵۵";
    if (form.bio.length > 1000) errors.bio = "متن معرفی حداکثر ۱۰۰۰ حرف است.";
    if (isCreate && !licenseFile) errors.license_image = "تصویر پروانه کسب را بارگذاری کنید.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canEdit) return;
    if (!validate()) {
      toast.error("لطفاً خطاهای فرم را برطرف کنید.");
      return;
    }

    const data = new FormData();
    data.append("name", form.name.trim());
    data.append("license_number", form.license_number.trim());
    data.append("city", form.city);
    data.append("phone", form.phone.trim());
    data.append("address", form.address.trim());
    data.append("bio", form.bio.trim());
    if (logoFile) data.append("logo", logoFile);
    if (licenseFile) data.append("license_image", licenseFile);

    const wasVerified = agency?.status === "verified";
    const licenseChanged =
      wasVerified &&
      (licenseFile !== null || (agency && form.license_number.trim() !== agency.license_number));

    setSaving(true);
    try {
      const result = await apiFetch<MyAgencyResponse>("/my-agency/", {
        method: isCreate ? "POST" : "PATCH",
        body: data,
      });
      setAgency(result.agency);
      setRole(result.role);
      setRoleLabel(result.role_label);
      setLogoFile(null);
      setLicenseFile(null);
      setLogoInputKey((value) => value + 1);
      setLicenseInputKey((value) => value + 1);
      if (isCreate) {
        toast.success("آژانس شما ثبت شد و پروانه کسب برای بررسی ارسال شد.", {
          description: "نتیجه بررسی از همین صفحه قابل پیگیری است.",
        });
      } else if (licenseChanged) {
        toast.success("اطلاعات ذخیره شد؛ به دلیل تغییر پروانه کسب، وضعیت آژانس دوباره در انتظار تأیید است.", {
          duration: 6000,
        });
      } else {
        toast.success("اطلاعات آژانس ذخیره شد.");
      }
      void refresh();
    } catch (err) {
      const messages = extractErrorMessages(err);
      const errors = (err as { errors?: unknown })?.errors;
      if (errors && typeof errors === "object" && !Array.isArray(errors)) {
        const mapped: Record<string, string> = {};
        for (const [key, value] of Object.entries(errors as Record<string, unknown>)) {
          mapped[key] = Array.isArray(value) ? String(value[0]) : String(value);
        }
        setFieldErrors(mapped);
      }
      toast.error(messages[0] || "ذخیره اطلاعات آژانس ممکن نشد.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Skeleton className="h-[480px] w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        icon={<TriangleAlert className="h-6 w-6" />}
        title="دریافت اطلاعات آژانس ممکن نشد"
        description={error}
        action={
          <button type="button" onClick={() => setReloadKey((value) => value + 1)} className="btn-primary">
            <RefreshCw className="h-4 w-4" />
            تلاش دوباره
          </button>
        }
      />
    );
  }

  const statusInfo = agency ? AGENCY_STATUS[agency.status] : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-ink">{isCreate ? "ثبت آژانس املاک" : "آژانس من"}</h2>
          <p className="mt-1.5 text-sm leading-7 text-slate-500">
            {isCreate
              ? "برای دریافت پروفایل اختصاصی و انتشار آگهی به نام آژانس، اطلاعات آژانس و تصویر پروانه کسب را ثبت کنید. پس از تأیید تیم بررسی، نشان پروانه تأییدشده به آگهی‌های آژانس شما اضافه می‌شود."
              : "اطلاعات آژانس خود را کامل نگه دارید. تغییر شماره پروانه یا بارگذاری تصویر جدید پروانه، آژانس را دوباره در صف بررسی قرار می‌دهد."}
          </p>
        </div>
        {agency?.status === "verified" && role && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
            <ShieldCheck className="h-4 w-4" />
            نقش شما: {roleLabel || "عضو آژانس"}
          </span>
        )}
      </div>

      {agency && statusInfo && (
        <div className={cn("rounded-2xl border p-4 sm:p-5", statusInfo.box)}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 shrink-0">{statusInfo.icon}</span>
              <div>
                <p className="text-sm font-black">
                  {statusInfo.title}
                  {agency.status === "verified" && agency.verified_at ? (
                    <span className="mr-2 text-xs font-medium opacity-70">
                      (تأیید در {formatDateFa(agency.verified_at)})
                    </span>
                  ) : null}
                </p>
                <p className="mt-1.5 text-xs leading-7 opacity-80">{statusInfo.description}</p>
                {agency.status === "rejected" && agency.rejection_reason && (
                  <p className="mt-2.5 rounded-xl bg-white/70 px-3.5 py-2.5 text-xs leading-6 ring-1 ring-rose-200/70">
                    <span className="font-bold">دلیل رد: </span>
                    {agency.rejection_reason}
                  </p>
                )}
              </div>
            </div>
            {agency.status === "verified" && (
              <Link
                href={`/agencies/${encodeURIComponent(agency.slug)}`}
                className="btn-secondary shrink-0 !bg-white/70 !py-2 !text-xs"
              >
                مشاهده پروفایل عمومی
              </Link>
            )}
          </div>
        </div>
      )}

      {!canEdit && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-xs leading-6 text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          شما به‌عنوان «{roleLabel || "عضو آژانس"}» فقط می‌توانید اطلاعات آژانس را ببینید. ویرایش اطلاعات آژانس فقط
          توسط مدیر آژانس امکان‌پذیر است.
        </div>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-6"
        >
          <fieldset disabled={saving || !canEdit} className="space-y-5">
            <legend className="mb-4 flex items-center gap-2 text-sm font-black text-ink">
              <Building2 className="h-4 w-4 text-brand" />
              اطلاعات آژانس
            </legend>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="agency-name" className="label-base">
                  نام آژانس <span className="text-brand">*</span>
                </label>
                <input
                  id="agency-name"
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  className="input-base"
                  placeholder="مثلاً: مشاور املاک آرین"
                  maxLength={120}
                  aria-invalid={Boolean(fieldErrors.name)}
                />
                {fieldErrors.name ? <p className="field-error">{fieldErrors.name}</p> : null}
              </div>

              <div>
                <label htmlFor="agency-license" className="label-base">
                  شماره پروانه کسب <span className="text-brand">*</span>
                </label>
                <div className="relative">
                  <FileBadge2 className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="agency-license"
                    value={form.license_number}
                    onChange={(event) => updateField("license_number", event.target.value)}
                    className="input-base !pr-10"
                    placeholder="شماره پروانه رسمی اتحادیه"
                    maxLength={60}
                    aria-invalid={Boolean(fieldErrors.license_number)}
                  />
                </div>
                {fieldErrors.license_number ? <p className="field-error">{fieldErrors.license_number}</p> : null}
              </div>

              <div>
                <label htmlFor="agency-city" className="label-base">
                  شهر فعالیت <span className="text-brand">*</span>
                </label>
                <select
                  id="agency-city"
                  value={form.city}
                  onChange={(event) => updateField("city", event.target.value)}
                  className="input-base"
                  aria-invalid={Boolean(fieldErrors.city)}
                >
                  <option value="">انتخاب شهر…</option>
                  {cityGroups.map((group) => (
                    <optgroup key={group.province} label={group.province}>
                      {group.cities.map((city) => (
                        <option key={city.id} value={city.id}>
                          {city.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                {fieldErrors.city ? <p className="field-error">{fieldErrors.city}</p> : null}
              </div>

              <div>
                <label htmlFor="agency-phone" className="label-base">
                  تلفن دفتر
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="agency-phone"
                    value={form.phone}
                    onChange={(event) => updateField("phone", event.target.value)}
                    className="input-base !pr-10"
                    placeholder="۰۲۱۸۸۷۷۶۶۵۵"
                    inputMode="tel"
                    dir="ltr"
                    style={{ textAlign: "right" }}
                    aria-invalid={Boolean(fieldErrors.phone)}
                  />
                </div>
                {fieldErrors.phone ? (
                  <p className="field-error">{fieldErrors.phone}</p>
                ) : (
                  <p className="helper-text">این شماره در پروفایل عمومی آژانس نمایش داده می‌شود.</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="agency-address" className="label-base">
                نشانی دفتر
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  id="agency-address"
                  value={form.address}
                  onChange={(event) => updateField("address", event.target.value)}
                  className="input-base !pr-10"
                  placeholder="مثلاً: مشهد، بلوار وکیل‌آباد، پلاک ۱۲"
                  maxLength={255}
                />
              </div>
              <p className="helper-text">نشانی دفتر آژانس (نه آدرس دقیق ملک‌ها) در پروفایل آژانس نمایش داده می‌شود.</p>
            </div>

            <div>
              <label htmlFor="agency-bio" className="label-base">
                معرفی آژانس
              </label>
              <textarea
                id="agency-bio"
                value={form.bio}
                onChange={(event) => updateField("bio", event.target.value)}
                className="input-base min-h-28 resize-y leading-8"
                placeholder="حوزه فعالیت، سابقه کاری، محله‌های تخصصی و خدمات آژانس را کوتاه معرفی کنید."
                maxLength={1000}
                rows={4}
                aria-invalid={Boolean(fieldErrors.bio)}
              />
              <div className="mt-1 flex items-center justify-between">
                {fieldErrors.bio ? <p className="field-error !mt-0">{fieldErrors.bio}</p> : <span />}
                <span className="text-[11px] text-slate-400">{form.bio.length.toLocaleString("fa-IR")} / ۱۰۰۰</span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5">
              <p className="mb-4 flex items-center gap-2 text-sm font-black text-ink">
                <Upload className="h-4 w-4 text-brand" />
                تصاویر آژانس و پروانه کسب
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Logo */}
                <div>
                  <p className="label-base">لوگوی آژانس</p>
                  <input
                    key={logoInputKey}
                    ref={logoRef}
                    id="agency-logo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(event) => pickLogo(event.target.files?.[0] || null)}
                  />
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-4">
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white text-slate-400 ring-1 ring-slate-200">
                        {logoPreview ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={logoPreview} alt="پیش‌نمایش لوگو" className="h-full w-full object-cover" />
                        ) : agency?.logo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={agency.logo_url} alt={agency.name} className="h-full w-full object-cover" />
                        ) : (
                          <Building2 className="h-7 w-7" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        {logoFile ? (
                          <>
                            <p className="truncate text-xs font-bold text-ink">{fileLabel(logoFile)}</p>
                            <div className="mt-2 flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => logoRef.current?.click()}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:border-slate-300"
                              >
                                تغییر
                              </button>
                              <button
                                type="button"
                                onClick={() => pickLogo(null)}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                              >
                                <X className="h-3 w-3" />
                                حذف انتخاب
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => logoRef.current?.click()}
                              disabled={!canEdit}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-ink transition hover:border-brand/40 hover:text-brand disabled:opacity-50"
                            >
                              <ImagePlus className="h-3.5 w-3.5" />
                              انتخاب لوگو
                            </button>
                            <p className="mt-2 text-[11px] leading-5 text-slate-500">
                              JPG، PNG یا WEBP · حداکثر {MAX_LOGO_MB.toLocaleString("fa-IR")} مگابایت
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  {fieldErrors.logo ? <p className="field-error">{fieldErrors.logo}</p> : null}
                </div>

                {/* License image */}
                <div>
                  <p className="label-base">
                    تصویر پروانه کسب {isCreate && <span className="text-brand">*</span>}
                  </p>
                  <input
                    key={licenseInputKey}
                    ref={licenseRef}
                    id="agency-license-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(event) => pickLicense(event.target.files?.[0] || null)}
                  />
                  <div
                    className={cn(
                      "rounded-2xl border border-dashed p-4",
                      fieldErrors.license_image
                        ? "border-rose-300 bg-rose-50/50"
                        : "border-slate-300 bg-slate-50/60",
                    )}
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white text-slate-400 ring-1 ring-slate-200">
                        {licensePreview ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={licensePreview} alt="پیش‌نمایش پروانه" className="h-full w-full object-cover" />
                        ) : agency?.license_image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={agency.license_image_url}
                            alt="تصویر پروانه کسب"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <FileBadge2 className="h-7 w-7" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        {licenseFile ? (
                          <>
                            <p className="truncate text-xs font-bold text-ink">{fileLabel(licenseFile)}</p>
                            <div className="mt-2 flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => licenseRef.current?.click()}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:border-slate-300"
                              >
                                تغییر
                              </button>
                              <button
                                type="button"
                                onClick={() => pickLicense(null)}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50"
                              >
                                <X className="h-3 w-3" />
                                حذف انتخاب
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => licenseRef.current?.click()}
                              disabled={!canEdit}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-ink transition hover:border-brand/40 hover:text-brand disabled:opacity-50"
                            >
                              <ImagePlus className="h-3.5 w-3.5" />
                              {agency?.license_image_url ? "تغییر تصویر پروانه" : "انتخاب تصویر پروانه"}
                            </button>
                            <p className="mt-2 text-[11px] leading-5 text-slate-500">
                              تصویر واضح پروانه رسمی · JPG، PNG یا WEBP · حداکثر{" "}
                              {MAX_LICENSE_MB.toLocaleString("fa-IR")} مگابایت
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  {fieldErrors.license_image ? <p className="field-error">{fieldErrors.license_image}</p> : null}
                </div>
              </div>

              {agency?.status === "verified" && (
                <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-3 text-xs leading-6 text-amber-800">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  اگر شماره پروانه کسب را تغییر دهید یا تصویر پروانه جدید بارگذاری کنید، وضعیت آژانس دوباره به «در
                  انتظار تأیید» برمی‌گردد و تا زمان بررسی مجدد امکان انتشار آگهی جدید به نام آژانس وجود ندارد.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
              <button type="submit" disabled={saving || !canEdit} className="btn-primary">
                {saving ? <ButtonSpinner /> : <ShieldCheck className="h-4 w-4" />}
                {isCreate ? "ثبت آژانس و ارسال برای بررسی" : "ذخیره تغییرات"}
              </button>
              {!isCreate && (
                <Link href="/dashboard" className="btn-secondary">
                  بازگشت به پنل
                </Link>
              )}
            </div>
          </fieldset>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-line bg-white p-5">
            <h3 className="flex items-center gap-2 text-sm font-black text-ink">
              <BadgeCheck className="h-4 w-4 text-emerald-600" />
              مزایای آژانس تأییدشده
            </h3>
            <ul className="mt-3.5 space-y-3 text-xs leading-6 text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                پروفایل عمومی اختصاصی در صفحه «آژانس‌های املاک»
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                نمایش نشان «پروانه آژانس تأییدشده» روی آگهی‌های آژانس
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                مدیریت همه آگهی‌ها و درخواست‌های دریافت‌شده در یک پنل
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                نمایش تلفن و نشانی دفتر آژانس در پروفایل عمومی
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-cream p-5">
            <h3 className="text-sm font-black text-ink">نکات تأیید پروانه</h3>
            <ul className="mt-3 space-y-2.5 text-xs leading-6 text-slate-600">
              <li>• شماره پروانه باید با تصویر بارگذاری‌شده یکسان باشد.</li>
              <li>• تصویر پروانه باید واضح و بدون بریدگی باشد.</li>
              <li>• نام آژانس باید دقیقاً مطابق پروانه کسب وارد شود.</li>
              <li>• در صورت رد شدن، دلیل آن نمایش داده می‌شود و می‌توانید اصلاح و دوباره ارسال کنید.</li>
            </ul>
          </div>

          {agency && (
            <div className="rounded-2xl border border-line bg-white p-5 text-xs">
              <h3 className="text-sm font-black text-ink">اطلاعات ثبت‌شده</h3>
              <dl className="mt-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">نامک پروفایل</dt>
                  <dd className="font-bold text-ink" dir="ltr">
                    /agencies/{agency.slug}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">آگهی‌های فعال</dt>
                  <dd className="font-bold text-ink">{agency.active_listings_count.toLocaleString("fa-IR")}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">آخرین به‌روزرسانی</dt>
                  <dd className="font-bold text-ink">{formatDateFa(agency.updated_at)}</dd>
                </div>
              </dl>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
