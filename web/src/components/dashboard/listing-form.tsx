"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  ArrowRight,
  Building2,
  Check,
  CircleDollarSign,
  FileText,
  Home,
  ImagePlus,
  Info,
  LandPlot,
  ListChecks,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Send,
  Store,
  Trees,
  TriangleAlert,
  Warehouse,
} from "lucide-react";
import { toast } from "sonner";

import { ButtonSpinner } from "@/components/dashboard/button-spinner";
import { ImageManager } from "@/components/dashboard/image-manager";
import { ListingActions } from "@/components/dashboard/listing-actions";
import { LocationPicker } from "@/components/map/location-picker";
import { EmptyState, Skeleton } from "@/components/ui";
import { ApiError, apiFetch, extractErrorMessages } from "@/lib/api";
import {
  AMENITY_OPTIONS,
  DEAL_TYPES,
  DOCUMENT_OPTIONS,
  PROPERTY_TYPES,
  RENOVATION_OPTIONS,
  STATUS_BADGE_CLASS,
  STATUS_LABEL,
} from "@/lib/constants";
import { formatNumber, formatToman, parseNumberInput } from "@/lib/format";
import { cityCenter, groupCitiesByProvince } from "@/lib/locations";
import type {
  City,
  DealType,
  District,
  ListingDetail,
  LocationsResponse,
  MyAgencyResponse,
  PropertyType,
} from "@/lib/types";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*                                   Schema                                   */
/* -------------------------------------------------------------------------- */

const listingSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, "عنوان آگهی باید حداقل ۵ حرف باشد.")
      .max(160, "عنوان آگهی حداکثر ۱۶۰ حرف است."),
    description: z
      .string()
      .trim()
      .min(20, "توضیحات آگهی باید حداقل ۲۰ حرف باشد.")
      .max(5000, "توضیحات آگهی حداکثر ۵۰۰۰ حرف است."),
    deal_type: z.enum(["sale", "rent", "full_mortgage"]),
    property_type: z.enum(["apartment", "house", "land", "commercial", "office"]),
    agency_id: z.string(),
    city: z.string().min(1, "شهر ملک را انتخاب کنید."),
    district: z.string().min(1, "منطقه ملک را انتخاب کنید."),
    neighborhood: z.string(),
    address: z.string().max(255, "نشانی حداکثر ۲۵۵ حرف است."),
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
    area: z.string(),
    land_area: z.string(),
    bedrooms: z.string(),
    bathrooms: z.string(),
    floor: z.string(),
    total_floors: z.string(),
    units_per_floor: z.string(),
    build_year: z.string(),
    has_parking: z.boolean(),
    has_elevator: z.boolean(),
    has_storage: z.boolean(),
    has_balcony: z.boolean(),
    renovation: z.string(),
    document_type: z.string(),
    amenities: z.array(z.string()).max(25, "حداکثر ۲۵ امکانات قابل انتخاب است."),
    sale_price_m: z.string(),
    deposit_m: z.string(),
    monthly_rent_m: z.string(),
    negotiable: z.boolean(),
  })
  .superRefine((values, ctx) => {
    const add = (path: string, message: string) => {
      ctx.addIssue({ code: "custom", path: [path], message });
    };

    const area = parseNumberInput(values.area);
    if (values.area.trim() === "" || area === null) {
      add("area", "متراژ ملک را وارد کنید.");
    } else if (area < 1) {
      add("area", "متراژ ملک باید حداقل ۱ متر مربع باشد.");
    } else if (area > 100000) {
      add("area", "متراژ واردشده معتبر نیست.");
    }

    if (values.land_area.trim() !== "") {
      const landArea = parseNumberInput(values.land_area);
      if (landArea === null || landArea < 0) add("land_area", "متراژ زمین باید عددی مثبت باشد.");
    }

    if (values.latitude === null || values.longitude === null) {
      add("latitude", "موقعیت تقریبی ملک را روی نقشه مشخص کنید.");
    } else if (
      values.latitude < 24 ||
      values.latitude > 40 ||
      values.longitude < 43 ||
      values.longitude > 64
    ) {
      add("latitude", "موقعیت انتخاب‌شده باید داخل ایران باشد.");
    }

    if (values.property_type === "land" && values.deal_type !== "sale") {
      add("deal_type", "برای زمین فقط نوع معامله «خرید و فروش» مجاز است.");
    }

    const residential = values.property_type === "apartment" || values.property_type === "house";
    const withBuilding =
      values.property_type === "apartment" ||
      values.property_type === "office" ||
      values.property_type === "commercial";

    if (residential) {
      const bedrooms = parseNumberInput(values.bedrooms);
      if (values.bedrooms === "" || bedrooms === null) {
        add("bedrooms", "تعداد خواب را وارد کنید.");
      } else if (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 30) {
        add("bedrooms", "تعداد خواب معتبر نیست.");
      }
      if (values.bathrooms !== "") {
        const bathrooms = parseNumberInput(values.bathrooms);
        if (bathrooms === null || !Number.isInteger(bathrooms) || bathrooms < 0 || bathrooms > 20) {
          add("bathrooms", "تعداد سرویس بهداشتی معتبر نیست.");
        }
      }
    }

    if (withBuilding) {
      const floorRaw = values.floor.trim();
      const totalRaw = values.total_floors.trim();
      const floor = floorRaw === "" ? null : parseNumberInput(floorRaw);
      const total = totalRaw === "" ? null : parseNumberInput(totalRaw);

      if (values.property_type === "apartment" && floor === null) {
        add("floor", "طبقه واحد را وارد کنید.");
      } else if (floorRaw !== "" && (floor === null || !Number.isInteger(floor) || floor < -5 || floor > 200)) {
        add("floor", "شماره طبقه معتبر نیست.");
      }

      if (values.property_type === "apartment" && total === null) {
        add("total_floors", "تعداد کل طبقات ساختمان را وارد کنید.");
      } else if (totalRaw !== "" && (total === null || !Number.isInteger(total) || total < 1 || total > 200)) {
        add("total_floors", "تعداد کل طبقات معتبر نیست.");
      }

      if (floor !== null && total !== null && floor > 0 && floor > total) {
        add("floor", "طبقه نمی‌تواند از تعداد کل طبقات بیشتر باشد.");
      }

      if (values.units_per_floor.trim() !== "") {
        const units = parseNumberInput(values.units_per_floor);
        if (units === null || !Number.isInteger(units) || units < 1 || units > 100) {
          add("units_per_floor", "تعداد واحد در هر طبقه معتبر نیست.");
        }
      }
    }

    if (values.build_year.trim() !== "") {
      const year = parseNumberInput(values.build_year);
      if (year === null || !Number.isInteger(year) || year < 1300 || year > 1420) {
        add("build_year", "سال ساخت باید بین ۱۳۰۰ تا ۱۴۲۰ باشد.");
      }
    }

    if (values.deal_type === "sale") {
      const price = parseNumberInput(values.sale_price_m);
      if (values.sale_price_m.trim() === "" || price === null) {
        add("sale_price_m", "قیمت فروش را وارد کنید.");
      } else if (price <= 0) {
        add("sale_price_m", "قیمت فروش باید بیشتر از صفر باشد.");
      } else if (price > 1_000_000_000) {
        add("sale_price_m", "مبلغ واردشده بیش از حد مجاز است.");
      }
    } else if (values.deal_type === "rent") {
      const deposit = values.deposit_m.trim() === "" ? 0 : parseNumberInput(values.deposit_m);
      if (deposit === null || deposit < 0) {
        add("deposit_m", "مبلغ ودیعه نمی‌تواند منفی باشد.");
      } else if (deposit > 1_000_000_000) {
        add("deposit_m", "مبلغ واردشده بیش از حد مجاز است.");
      }
      const rent = parseNumberInput(values.monthly_rent_m);
      if (values.monthly_rent_m.trim() === "" || rent === null) {
        add("monthly_rent_m", "مبلغ اجاره ماهانه را وارد کنید.");
      } else if (rent <= 0) {
        add("monthly_rent_m", "اجاره ماهانه باید بیشتر از صفر باشد.");
      } else if (rent > 1_000_000_000) {
        add("monthly_rent_m", "مبلغ واردشده بیش از حد مجاز است.");
      }
    } else {
      const deposit = parseNumberInput(values.deposit_m);
      if (values.deposit_m.trim() === "" || deposit === null) {
        add("deposit_m", "مبلغ رهن کامل را وارد کنید.");
      } else if (deposit <= 0) {
        add("deposit_m", "مبلغ رهن کامل باید بیشتر از صفر باشد.");
      } else if (deposit > 1_000_000_000) {
        add("deposit_m", "مبلغ واردشده بیش از حد مجاز است.");
      }
    }
  });

type ListingFormValues = z.infer<typeof listingSchema>;

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

function toMillion(toman: number | null | undefined): string {
  if (toman === null || toman === undefined) return "";
  const million = toman / 1_000_000;
  return Number.isInteger(million) ? String(million) : String(Number(million.toFixed(2)));
}

function millionToToman(value: string): number | null {
  const million = parseNumberInput(value);
  if (million === null) return null;
  return Math.round(million * 1_000_000);
}

function intOrNull(value: string): number | null {
  const parsed = parseNumberInput(value);
  return parsed === null ? null : Math.trunc(parsed);
}

function numberOrNull(value: string): number | null {
  return parseNumberInput(value);
}

function makeEmptyValues(cityId = ""): ListingFormValues {
  return {
    title: "",
    description: "",
    deal_type: "sale",
    property_type: "apartment",
    agency_id: "",
    city: cityId,
    district: "",
    neighborhood: "",
    address: "",
    latitude: null,
    longitude: null,
    area: "",
    land_area: "",
    bedrooms: "",
    bathrooms: "",
    floor: "",
    total_floors: "",
    units_per_floor: "",
    build_year: "",
    has_parking: false,
    has_elevator: false,
    has_storage: false,
    has_balcony: false,
    renovation: "",
    document_type: "",
    amenities: [],
    sale_price_m: "",
    deposit_m: "",
    monthly_rent_m: "",
    negotiable: false,
  };
}

function listingToFormValues(listing: ListingDetail): ListingFormValues {
  return {
    title: listing.title || "",
    description: listing.description || "",
    deal_type: listing.deal_type,
    property_type: listing.property_type,
    agency_id: listing.agency ? String(listing.agency.id) : "",
    city: String(listing.city.id),
    district: String(listing.district.id),
    neighborhood: listing.neighborhood ? String(listing.neighborhood.id) : "",
    address: listing.address || "",
    latitude: listing.latitude !== null ? Number(listing.latitude) : null,
    longitude: listing.longitude !== null ? Number(listing.longitude) : null,
    area: listing.area !== null && listing.area !== undefined ? String(listing.area) : "",
    land_area:
      listing.land_area !== null && listing.land_area !== undefined ? String(listing.land_area) : "",
    bedrooms:
      listing.bedrooms !== null && listing.bedrooms !== undefined ? String(listing.bedrooms) : "",
    bathrooms:
      listing.bathrooms !== null && listing.bathrooms !== undefined ? String(listing.bathrooms) : "",
    floor: listing.floor !== null && listing.floor !== undefined ? String(listing.floor) : "",
    total_floors:
      listing.total_floors !== null && listing.total_floors !== undefined
        ? String(listing.total_floors)
        : "",
    units_per_floor:
      listing.units_per_floor !== null && listing.units_per_floor !== undefined
        ? String(listing.units_per_floor)
        : "",
    build_year:
      listing.build_year !== null && listing.build_year !== undefined ? String(listing.build_year) : "",
    has_parking: Boolean(listing.has_parking),
    has_elevator: Boolean(listing.has_elevator),
    has_storage: Boolean(listing.has_storage),
    has_balcony: Boolean(listing.has_balcony),
    renovation: listing.renovation || "",
    document_type: listing.document_type || "",
    amenities: listing.amenities || [],
    sale_price_m: toMillion(listing.sale_price),
    deposit_m: toMillion(listing.deposit),
    monthly_rent_m: toMillion(listing.monthly_rent),
    negotiable: Boolean(listing.negotiable),
  };
}

function buildPayload(values: ListingFormValues, includeAgency: boolean): Record<string, unknown> {
  const residential = values.property_type === "apartment" || values.property_type === "house";
  const withBuilding =
    values.property_type === "apartment" ||
    values.property_type === "office" ||
    values.property_type === "commercial";

  const payload: Record<string, unknown> = {
    title: values.title.trim(),
    description: values.description.trim(),
    deal_type: values.deal_type,
    property_type: values.property_type,
    city: Number(values.city),
    district: Number(values.district),
    neighborhood: values.neighborhood ? Number(values.neighborhood) : null,
    address: values.address.trim(),
    latitude: values.latitude,
    longitude: values.longitude,
    area: numberOrNull(values.area),
    land_area: values.property_type === "house" || values.property_type === "land" ? numberOrNull(values.land_area) : null,
    bedrooms: residential ? intOrNull(values.bedrooms) : null,
    bathrooms: residential ? intOrNull(values.bathrooms) : null,
    floor: withBuilding ? intOrNull(values.floor) : null,
    total_floors: withBuilding ? intOrNull(values.total_floors) : null,
    units_per_floor: values.property_type === "apartment" ? intOrNull(values.units_per_floor) : null,
    build_year: values.property_type === "land" ? null : intOrNull(values.build_year),
    has_parking: values.has_parking,
    has_elevator: values.has_elevator,
    has_storage: values.has_storage,
    has_balcony: values.has_balcony,
    renovation: residential ? values.renovation : "",
    document_type: values.document_type,
    amenities: values.amenities,
    sale_price: values.deal_type === "sale" ? millionToToman(values.sale_price_m) : null,
    deposit:
      values.deal_type === "rent"
        ? (millionToToman(values.deposit_m) ?? 0)
        : values.deal_type === "full_mortgage"
          ? millionToToman(values.deposit_m)
          : null,
    monthly_rent: values.deal_type === "rent" ? millionToToman(values.monthly_rent_m) : null,
    negotiable: values.negotiable,
  };

  if (includeAgency) {
    payload.agency_id = values.agency_id ? Number(values.agency_id) : null;
  }
  return payload;
}

const SERVER_FIELD_MAP: Record<string, keyof ListingFormValues> = {
  sale_price: "sale_price_m",
  deposit: "deposit_m",
  monthly_rent: "monthly_rent_m",
};

const PROPERTY_ICONS: Record<PropertyType, React.ReactNode> = {
  apartment: <Building2 className="h-5 w-5" />,
  house: <Trees className="h-5 w-5" />,
  land: <LandPlot className="h-5 w-5" />,
  commercial: <Store className="h-5 w-5" />,
  office: <Warehouse className="h-5 w-5" />,
};

const STATUS_HINTS: Record<string, { box: string; text: string }> = {
  draft: {
    box: "border-slate-200 bg-slate-50 text-slate-700",
    text: "این آگهی پیش‌نویس است و برای عموم نمایش داده نمی‌شود. پس از تکمیل اطلاعات، بارگذاری حداقل یک تصویر و ذخیره تغییرات، آن را برای بررسی ارسال کنید.",
  },
  rejected: {
    box: "border-rose-200 bg-rose-50 text-rose-800",
    text: "آگهی شما توسط تیم بررسی رد شده است. دلیل رد را بخوانید، موارد را اصلاح و ذخیره کنید، سپس دوباره برای بررسی ارسال کنید.",
  },
  active: {
    box: "border-sky-200 bg-sky-50 text-sky-900",
    text: "این آگهی در حال حاضر فعال است. با ذخیره تغییرات یا ویرایش تصاویر، آگهی به حالت پیش‌نویس برمی‌گردد و پس از تأیید دوباره منتشر می‌شود.",
  },
  closed: {
    box: "border-slate-200 bg-slate-50 text-slate-700",
    text: "این آگهی بسته شده است. تغییرات ذخیره می‌شود، اما برای نمایش دوباره باید از دکمه «تمدید آگهی» استفاده کنید.",
  },
  pending: {
    box: "border-amber-200 bg-amber-50 text-amber-900",
    text: "آگهی در صف بررسی است و تا پایان بازبینی قابل ویرایش یا حذف نیست. نتیجه بررسی به‌زودی در بخش آگهی‌های من نمایش داده می‌شود.",
  },
  archived: {
    box: "border-slate-200 bg-slate-100 text-slate-600",
    text: "این آگهی بایگانی شده و قابل ویرایش نیست. برای انتشار دوباره باید آگهی جدیدی ثبت کنید.",
  },
};

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export function ListingForm({ slug }: { slug?: string }) {
  const router = useRouter();
  const isEdit = Boolean(slug);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [cities, setCities] = useState<City[]>([]);
  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [verifiedAgency, setVerifiedAgency] = useState<{ id: number; name: string; status: string; status_label: string } | null>(null);
  const [agencyNote, setAgencyNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [customAmenity, setCustomAmenity] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isDirty },
  } = useForm<ListingFormValues>({
    resolver: zodResolver(listingSchema),
    defaultValues: makeEmptyValues(""),
  });

  const values = watch();

  const load = useCallback(async () => {
    if (!isEdit) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [locations, myAgency, detail] = await Promise.all([
        apiFetch<LocationsResponse>("/locations/"),
        apiFetch<MyAgencyResponse>("/my-agency/"),
        apiFetch<ListingDetail>(`/listings/${encodeURIComponent(slug as string)}/`),
      ]);
      setCities(locations.cities);

      const agency = myAgency.agency;
      if (agency && agency.status === "verified") {
        setVerifiedAgency({ id: agency.id, name: agency.name, status: agency.status, status_label: agency.status_label });
        setAgencyNote(null);
      } else {
        setVerifiedAgency(null);
        if (agency) {
          setAgencyNote(
            `آژانس «${agency.name}» در وضعیت «${agency.status_label}» قرار دارد؛ تا زمان تأیید پروانه کسب، امکان ثبت یا انتشار آگهی جدید به نام آژانس وجود ندارد و آگهی به نام خودتان ثبت می‌شود.`,
          );
        } else {
          setAgencyNote(null);
        }
      }
      setListing(detail);
      reset(listingToFormValues(detail));
    } catch (error) {
      setLoadError(extractErrorMessages(error)[0] || "دریافت اطلاعات آگهی ممکن نشد.");
    } finally {
      setLoading(false);
    }
  }, [isEdit, reset, slug]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  // Create mode: load locations & agency info and pick the default city.
  useEffect(() => {
    if (isEdit) return;
    let cancelled = false;
    (async () => {
      try {
        const [locations, myAgency] = await Promise.all([
          apiFetch<LocationsResponse>("/locations/"),
          apiFetch<MyAgencyResponse>("/my-agency/"),
        ]);
        if (cancelled) return;
        setCities(locations.cities);
        reset(makeEmptyValues(""));

        const agency = myAgency.agency;
        if (agency && agency.status === "verified") {
          setVerifiedAgency({ id: agency.id, name: agency.name, status: agency.status, status_label: agency.status_label });
          setAgencyNote(null);
        } else {
          setVerifiedAgency(null);
          if (agency) {
            setAgencyNote(
              `آژانس «${agency.name}» در وضعیت «${agency.status_label}» قرار دارد؛ تا زمان تأیید پروانه کسب، آگهی به نام خودتان (مالک مستقیم) ثبت می‌شود.`,
            );
          } else {
            setAgencyNote(null);
          }
        }
      } catch (error) {
        if (cancelled) return;
        setLoadError(extractErrorMessages(error)[0] || "دریافت اطلاعات شهرها و مناطق ممکن نشد.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, reset]);

  const selectedCity: City | undefined = useMemo(
    () => cities.find((city) => String(city.id) === values.city),
    [cities, values.city],
  );
  const cityGroups = useMemo(() => groupCitiesByProvince(cities), [cities]);
  const districts: District[] = selectedCity?.districts || [];
  const selectedDistrict = districts.find((district) => String(district.id) === values.district);
  const neighborhoods = selectedDistrict?.neighborhoods || [];
  const mapCenter = useMemo<[number, number] | null>(() => {
    if (selectedDistrict?.latitude && selectedDistrict?.longitude) {
      const lat = Number(selectedDistrict.latitude);
      const lng = Number(selectedDistrict.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
    }
    return cityCenter(selectedCity);
  }, [selectedDistrict, selectedCity]);

  const amenityOptions = useMemo(() => {
    const merged = [...AMENITY_OPTIONS];
    for (const item of values.amenities || []) {
      if (!merged.includes(item)) merged.push(item);
    }
    return merged;
  }, [values.amenities]);

  const dealType = values.deal_type;
  const propertyType = values.property_type;
  const isResidential = propertyType === "apartment" || propertyType === "house";
  const withBuilding = propertyType === "apartment" || propertyType === "office" || propertyType === "commercial";
  const locked = listing ? listing.status === "pending" || listing.status === "archived" : false;

  const agencyOptions = useMemo(() => {
    const options: { id: number; name: string }[] = [];
    if (verifiedAgency) options.push({ id: verifiedAgency.id, name: verifiedAgency.name });
    const currentAgency = listing?.agency;
    if (currentAgency && !options.some((option) => option.id === currentAgency.id)) {
      options.push({ id: currentAgency.id, name: currentAgency.name });
    }
    return options;
  }, [verifiedAgency, listing]);

  const keepCurrentAgencyOnly =
    !verifiedAgency && Boolean(listing?.agency) && Boolean(agencyNote);

  const renderAgencyField = () => {
    if (agencyOptions.length === 0) return null;
    if (keepCurrentAgencyOnly) {
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          این آگهی به نام آژانس «{listing?.agency?.name}» ثبت شده است. تا زمان تأیید مجدد پروانه آژانس، وابستگی آگهی
          به آژانس حفظ می‌شود.
        </div>
      );
    }
    return (
      <>
        <select
          id="listing-agency"
          value={values.agency_id}
          onChange={(event) => setValue("agency_id", event.target.value, { shouldDirty: true })}
          className="input-base"
          disabled={locked}
        >
          <option value="">ثبت به نام خودم (مالک مستقیم)</option>
          {agencyOptions.map((option) => (
            <option key={option.id} value={String(option.id)}>
              {option.name} (آژانس دارای پروانه)
            </option>
          ))}
        </select>
        <p className="helper-text">
          اگر این ملک را به نمایندگی از آژانس خود معرفی می‌کنید، نام آژانس را انتخاب کنید تا نشان پروانه تأییدشده
          روی آگهی نمایش داده شود.
        </p>
      </>
    );
  };

  /* ------------------------------- Handlers ------------------------------- */

  const selectDealType = (next: DealType) => {
    if (locked || next === values.deal_type) return;
    if (propertyType === "land" && next !== "sale") {
      toast.info("برای زمین فقط نوع معامله «خرید و فروش» مجاز است.");
      return;
    }
    setValue("deal_type", next, { shouldDirty: true, shouldValidate: true });
    setValue("sale_price_m", "", { shouldDirty: true });
    setValue("deposit_m", "", { shouldDirty: true });
    setValue("monthly_rent_m", "", { shouldDirty: true });
    clearErrors(["sale_price_m", "deposit_m", "monthly_rent_m"]);
  };

  const selectPropertyType = (next: PropertyType) => {
    if (locked || next === values.property_type) return;
    setValue("property_type", next, { shouldDirty: true, shouldValidate: true });
    if (next === "land" && values.deal_type !== "sale") {
      setValue("deal_type", "sale", { shouldDirty: true, shouldValidate: true });
      setValue("sale_price_m", "", { shouldDirty: true });
      setValue("deposit_m", "", { shouldDirty: true });
      setValue("monthly_rent_m", "", { shouldDirty: true });
      clearErrors(["sale_price_m", "deposit_m", "monthly_rent_m"]);
    }
    clearErrors(["bedrooms", "floor", "total_floors", "units_per_floor"]);
  };

  const handleCityChange = (cityId: string) => {
    setValue("city", cityId, { shouldDirty: true, shouldValidate: true });
    setValue("district", "", { shouldDirty: true });
    setValue("neighborhood", "", { shouldDirty: true });
    setValue("latitude", null, { shouldDirty: true });
    setValue("longitude", null, { shouldDirty: true });
    clearErrors(["district", "neighborhood", "latitude"]);
  };

  const handleDistrictChange = (districtId: string) => {
    setValue("district", districtId, { shouldDirty: true, shouldValidate: true });
    setValue("neighborhood", "", { shouldDirty: true });
    if (districtId && (values.latitude === null || values.longitude === null)) {
      const district = districts.find((item) => String(item.id) === districtId);
      if (district?.latitude && district?.longitude) {
        setValue("latitude", Number(Number(district.latitude).toFixed(3)), { shouldDirty: true });
        setValue("longitude", Number(Number(district.longitude).toFixed(3)), { shouldDirty: true });
        clearErrors("latitude");
      }
    }
  };

  const handleMapChange = (lat: number, lng: number) => {
    if (locked) return;
    setValue("latitude", Number(lat.toFixed(3)), { shouldDirty: true, shouldValidate: true });
    setValue("longitude", Number(lng.toFixed(3)), { shouldDirty: true, shouldValidate: true });
    clearErrors("latitude");
  };

  const toggleAmenity = (item: string) => {
    if (locked) return;
    const current = values.amenities || [];
    if (current.includes(item)) {
      setValue(
        "amenities",
        current.filter((entry) => entry !== item),
        { shouldDirty: true },
      );
    } else {
      if (current.length >= 25) {
        toast.info("حداکثر ۲۵ امکانات برای هر آگهی قابل انتخاب است.");
        return;
      }
      setValue("amenities", [...current, item], { shouldDirty: true });
    }
  };

  const addCustomAmenity = () => {
    const item = customAmenity.trim();
    if (!item) return;
    if (item.length > 40) {
      toast.error("عنوان امکان حداکثر ۴۰ حرف است.");
      return;
    }
    if ((values.amenities || []).includes(item)) {
      setCustomAmenity("");
      return;
    }
    if ((values.amenities || []).length >= 25) {
      toast.info("حداکثر ۲۵ امکانات برای هر آگهی قابل انتخاب است.");
      return;
    }
    setValue("amenities", [...(values.amenities || []), item], { shouldDirty: true });
    setCustomAmenity("");
  };

  const applyServerErrors = (error: unknown): boolean => {
    if (!(error instanceof ApiError)) return false;
    const errorsPayload = error.errors;
    if (errorsPayload && typeof errorsPayload === "object" && !Array.isArray(errorsPayload)) {
      let mappedAny = false;
      const general: string[] = [];
      const knownKeys = Object.keys(makeEmptyValues());
      for (const [key, value] of Object.entries(errorsPayload as Record<string, unknown>)) {
        const message = Array.isArray(value) ? value.map(String).join(" ") : String(value);
        const mappedKey = (SERVER_FIELD_MAP[key] || key) as keyof ListingFormValues;
        if (knownKeys.includes(mappedKey)) {
          setError(mappedKey, { type: "server", message });
          mappedAny = true;
        } else {
          general.push(message);
        }
      }
      if (general.length > 0) toast.error(general[0]);
      return mappedAny;
    }
    return false;
  };

  const onInvalid = () => {
    toast.error("لطفاً خطاهای مشخص‌شده در فرم را برطرف کنید.");
    if (typeof document !== "undefined") {
      window.setTimeout(() => {
        const first = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        first?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 60);
    }
  };

  const onSubmit = async (formValues: ListingFormValues) => {
    if (locked) return;
    setSaving(true);
    const previousStatus = listing?.status;
    try {
      const payload = buildPayload(formValues, Boolean(verifiedAgency));
      if (isEdit && slug) {
        const updated = await apiFetch<ListingDetail>(`/listings/${encodeURIComponent(slug)}/`, {
          method: "PATCH",
          body: payload,
        });
        setListing(updated);
        reset(listingToFormValues(updated));

        if (previousStatus === "closed") {
          toast.success("تغییرات ذخیره شد. برای نمایش دوباره، آگهی را از دکمه «تمدید آگهی» فعال کنید.", {
            duration: 6000,
          });
        } else if (
          (previousStatus === "active" || previousStatus === "rejected") &&
          updated.status === "draft"
        ) {
          toast.success("تغییرات ذخیره شد و آگهی به پیش‌نویس رفت. برای انتشار دوباره، آن را برای بررسی ارسال کنید.", {
            duration: 6000,
          });
        } else {
          toast.success("تغییرات آگهی ذخیره شد.");
        }
      } else {
        const created = await apiFetch<ListingDetail>("/listings/", {
          method: "POST",
          body: payload,
        });
        toast.success("آگهی به‌صورت پیش‌نویس ذخیره شد. حالا تصاویر را بارگذاری و برای بررسی ارسال کنید.", {
          duration: 6000,
        });
        router.push(`/dashboard/listings/${encodeURIComponent(created.slug)}/edit`);
      }
    } catch (error) {
      const handled = applyServerErrors(error);
      if (!handled) {
        toast.error(extractErrorMessages(error)[0] || "ذخیره آگهی ممکن نشد.");
      } else {
        toast.error(extractErrorMessages(error)[0] || "برخی از اطلاعات واردشده معتبر نیست.");
      }
    } finally {
      setSaving(false);
    }
  };

  const refreshListingSilently = async () => {
    if (!slug) return;
    try {
      const updated = await apiFetch<ListingDetail>(`/listings/${encodeURIComponent(slug)}/`);
      setListing(updated);
    } catch (error) {
      toast.error(extractErrorMessages(error)[0] || "به‌روزرسانی اطلاعات آگهی ممکن نشد.");
    }
  };

  const handleActionUpdated = (updated: ListingDetail) => {
    setListing(updated);
    reset(listingToFormValues(updated));
    setAgencyNote((prev) => prev);
  };

  /* -------------------------------- Render -------------------------------- */

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Skeleton className="h-[520px] w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <EmptyState
        icon={<TriangleAlert className="h-6 w-6" />}
        title={isEdit ? "دریافت اطلاعات آگهی ممکن نشد" : "بارگذاری فرم ممکن نشد"}
        description={loadError}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => setReloadKey((value) => value + 1)} className="btn-primary">
              <RefreshCw className="h-4 w-4" />
              تلاش دوباره
            </button>
            <Link href="/dashboard/listings" className="btn-secondary">
              بازگشت به آگهی‌های من
            </Link>
          </div>
        }
      />
    );
  }

  const pricePreview = (raw: string) => {
    const toman = millionToToman(raw);
    if (toman === null || toman <= 0) return "";
    return `معادل ${formatToman(toman)}`;
  };

  const statusHint = listing ? STATUS_HINTS[listing.status] : null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-black text-ink">
              {isEdit ? "ویرایش آگهی" : "ثبت آگهی جدید"}
            </h2>
            {listing && (
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-bold",
                  STATUS_BADGE_CLASS[listing.status] || "bg-slate-100 text-slate-600",
                )}
              >
                {STATUS_LABEL[listing.status] || listing.status_label}
              </span>
            )}
          </div>
          <p className="mt-1.5 max-w-2xl text-sm leading-7 text-slate-500">
            {isEdit
              ? "اطلاعات آگهی را کامل و دقیق نگه دارید. تغییرات قیمت و مشخصات پس از تأیید مجدد نمایش داده می‌شود."
              : "فیلدهای ستاره‌دار الزامی هستند. پس از ذخیره پیش‌نویس، تصاویر ملک را بارگذاری و آگهی را برای بررسی ارسال می‌کنید."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/dashboard/listings" className="btn-secondary !py-2.5">
            <ArrowRight className="h-4 w-4" />
            آگهی‌های من
          </Link>
          {listing && (
            <ListingActions
              listing={listing}
              onUpdated={handleActionUpdated}
              onDeleted={() => router.push("/dashboard/listings")}
              hideEdit
            />
          )}
        </div>
      </div>

      {listing && statusHint && (
        <div className={cn("rounded-2xl border px-4 py-3.5 text-xs leading-7 sm:px-5", statusHint.box)}>
          <p className="flex items-start gap-2">
            <Info className="mt-1 h-4 w-4 shrink-0" />
            <span>
              {statusHint.text}
              {listing.status === "active" && listing.expires_at && (
                <> تاریخ انقضای فعلی: {new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long", day: "numeric" }).format(new Date(listing.expires_at))}.</>
              )}
            </span>
          </p>
          {listing.status === "rejected" && listing.rejection_reason && (
            <p className="mt-2.5 rounded-xl bg-white/75 px-3.5 py-2.5 text-xs leading-7 text-rose-800 ring-1 ring-rose-200/70">
              <span className="font-bold">دلیل رد آگهی: </span>
              {listing.rejection_reason}
            </p>
          )}
        </div>
      )}

      {agencyNote && (
        <p className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3.5 text-xs leading-7 text-sky-900">
          <Info className="mt-1 h-4 w-4 shrink-0" />
          <span>
            {agencyNote}{" "}
            <Link href="/dashboard/agency" className="font-bold underline">
              مدیریت آژانس
            </Link>
          </span>
        </p>
      )}

      {/* Images (edit mode) */}
      {isEdit && slug && listing && (
        <ImageManager
          slug={slug}
          images={listing.images || []}
          locked={locked}
          onChanged={refreshListingSilently}
        />
      )}

      {!isEdit && (
        <div className="flex items-start gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-4 text-xs leading-7 text-slate-600 sm:px-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <ImagePlus className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-ink">بارگذاری تصاویر در مرحله بعد</p>
            <p className="mt-0.5">
              ابتدا اطلاعات ملک را ذخیره کنید تا پیش‌نویس آگهی ساخته شود؛ سپس در همین صفحه تصاویر ملک را بارگذاری
              کرده و آگهی را برای بررسی ارسال می‌کنید. حداقل یک تصویر برای ارسال آگهی لازم است.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-5">
        <fieldset disabled={saving || locked} className="min-w-0 space-y-5">
          {/* Section: type */}
          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-6">
            <h3 className="flex items-center gap-2 text-base font-black text-ink">
              <ListChecks className="h-5 w-5 text-brand" />
              نوع معامله و نوع ملک
            </h3>

            <div className="mt-4">
              <p className="label-base">نوع معامله *</p>
              <div className="grid gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="نوع معامله">
                {DEAL_TYPES.map((item) => {
                  const active = dealType === item.value;
                  const disabledOption = propertyType === "land" && item.value !== "sale";
                  return (
                    <button
                      key={item.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={disabledOption}
                      onClick={() => selectDealType(item.value)}
                      className={cn(
                        "rounded-2xl border px-4 py-3.5 text-right transition disabled:cursor-not-allowed disabled:opacity-40",
                        active
                          ? "border-brand bg-brand-soft ring-2 ring-brand/15"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50",
                      )}
                    >
                      <span className={cn("block text-sm font-black", active ? "text-brand" : "text-ink")}>
                        {item.label}
                      </span>
                      <span className="mt-1 block text-[11px] leading-5 text-slate-500">{item.description}</span>
                    </button>
                  );
                })}
              </div>
              {errors.deal_type && <p className="field-error">{errors.deal_type.message}</p>}
            </div>

            <div className="mt-5">
              <p className="label-base">نوع ملک *</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5" role="radiogroup" aria-label="نوع ملک">
                {PROPERTY_TYPES.map((item) => {
                  const active = propertyType === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => selectPropertyType(item.value)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3.5 text-xs font-bold transition sm:text-[13px]",
                        active
                          ? "border-brand bg-brand-soft text-brand ring-2 ring-brand/15"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-ink",
                      )}
                    >
                      {PROPERTY_ICONS[item.value]}
                      {item.label}
                    </button>
                  );
                })}
              </div>
              {propertyType === "land" && (
                <p className="helper-text">برای زمین فقط نوع معامله «خرید و فروش» قابل انتخاب است.</p>
              )}
            </div>

            {agencyOptions.length > 0 && (
              <div className="mt-5">
                <label htmlFor="listing-agency" className="label-base">
                  انتشار به نام
                </label>
                {renderAgencyField()}
                {errors.agency_id && <p className="field-error">{errors.agency_id.message}</p>}
              </div>
            )}
          </section>

          {/* Section: basic info */}
          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-6">
            <h3 className="flex items-center gap-2 text-base font-black text-ink">
              <FileText className="h-5 w-5 text-brand" />
              اطلاعات اصلی آگهی
            </h3>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="listing-title" className="label-base">
                  عنوان آگهی <span className="text-brand">*</span>
                </label>
                <input
                  id="listing-title"
                  {...register("title")}
                  className="input-base"
                  placeholder="مثلاً: آپارتمان ۱۲۰ متری دوخوابه، سعادت‌آباد، فاز ۲"
                  maxLength={160}
                  aria-invalid={Boolean(errors.title)}
                />
                {errors.title ? (
                  <p className="field-error">{errors.title.message}</p>
                ) : (
                  <p className="helper-text">
                    عنوان دقیق و بدون اطلاعات تماس بنویسید؛ حداکثر ۱۶۰ حرف. ({formatNumber((values.title || "").length)} از ۱۶۰)
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="listing-description" className="label-base">
                  توضیحات آگهی <span className="text-brand">*</span>
                </label>
                <textarea
                  id="listing-description"
                  {...register("description")}
                  className="input-base min-h-36 resize-y leading-8"
                  placeholder="مشخصات کامل ملک، موقعیت و دسترسی‌ها، وضعیت سند، امکانات، شرایط معامله و هر نکته مهم دیگر را بنویسید. از درج شماره تماس یا آدرس دقیق خودداری کنید."
                  maxLength={5000}
                  rows={6}
                  aria-invalid={Boolean(errors.description)}
                />
                {errors.description ? (
                  <p className="field-error">{errors.description.message}</p>
                ) : (
                  <p className="helper-text">
                    حداقل ۲۰ حرف. شماره تماس و نشانی دقیق به‌صورت عمومی نمایش داده نمی‌شود و نباید در متن آگهی نوشته شود.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Section: price */}
          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-6">
            <h3 className="flex items-center gap-2 text-base font-black text-ink">
              <CircleDollarSign className="h-5 w-5 text-brand" />
              قیمت و شرایط مالی
            </h3>
            <p className="mt-1.5 text-xs leading-6 text-slate-500">
              مبالغ را به <span className="font-bold text-slate-700">میلیون تومان</span> وارد کنید. مثلاً برای ۱۲
              میلیارد تومان عدد ۱۲۰۰۰ را بنویسید.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {dealType === "sale" && (
                <div className="sm:col-span-2">
                  <label htmlFor="listing-sale-price" className="label-base">
                    قیمت فروش (میلیون تومان) <span className="text-brand">*</span>
                  </label>
                  <input
                    id="listing-sale-price"
                    {...register("sale_price_m")}
                    className="input-base"
                    placeholder="مثلاً: ۱۲۰۰۰"
                    inputMode="decimal"
                    dir="ltr"
                    style={{ textAlign: "right" }}
                    aria-invalid={Boolean(errors.sale_price_m)}
                  />
                  {errors.sale_price_m ? (
                    <p className="field-error">{errors.sale_price_m.message}</p>
                  ) : pricePreview(values.sale_price_m) ? (
                    <p className="helper-text font-bold text-emerald-700">{pricePreview(values.sale_price_m)}</p>
                  ) : (
                    <p className="helper-text">قیمت کل فروش ملک به تومان.</p>
                  )}
                </div>
              )}

              {dealType === "rent" && (
                <>
                  <div>
                    <label htmlFor="listing-deposit" className="label-base">
                      مبلغ ودیعه (میلیون تومان)
                    </label>
                    <input
                      id="listing-deposit"
                      {...register("deposit_m")}
                      className="input-base"
                      placeholder="مثلاً: ۵۰۰"
                      inputMode="decimal"
                      dir="ltr"
                      style={{ textAlign: "right" }}
                      aria-invalid={Boolean(errors.deposit_m)}
                    />
                    {errors.deposit_m ? (
                      <p className="field-error">{errors.deposit_m.message}</p>
                    ) : pricePreview(values.deposit_m) ? (
                      <p className="helper-text font-bold text-emerald-700">{pricePreview(values.deposit_m)}</p>
                    ) : (
                      <p className="helper-text">اگر ودیعه‌ای ندارد، خالی بگذارید یا صفر وارد کنید.</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="listing-monthly-rent" className="label-base">
                      اجاره ماهانه (میلیون تومان) <span className="text-brand">*</span>
                    </label>
                    <input
                      id="listing-monthly-rent"
                      {...register("monthly_rent_m")}
                      className="input-base"
                      placeholder="مثلاً: ۳۵"
                      inputMode="decimal"
                      dir="ltr"
                      style={{ textAlign: "right" }}
                      aria-invalid={Boolean(errors.monthly_rent_m)}
                    />
                    {errors.monthly_rent_m ? (
                      <p className="field-error">{errors.monthly_rent_m.message}</p>
                    ) : pricePreview(values.monthly_rent_m) ? (
                      <p className="helper-text font-bold text-emerald-700">{pricePreview(values.monthly_rent_m)}</p>
                    ) : (
                      <p className="helper-text">مبلغ اجاره ماهانه دریافتی از مستأجر.</p>
                    )}
                  </div>
                </>
              )}

              {dealType === "full_mortgage" && (
                <div className="sm:col-span-2">
                  <label htmlFor="listing-full-mortgage" className="label-base">
                    مبلغ رهن کامل (میلیون تومان) <span className="text-brand">*</span>
                  </label>
                  <input
                    id="listing-full-mortgage"
                    {...register("deposit_m")}
                    className="input-base"
                    placeholder="مثلاً: ۱۵۰۰"
                    inputMode="decimal"
                    dir="ltr"
                    style={{ textAlign: "right" }}
                    aria-invalid={Boolean(errors.deposit_m)}
                  />
                  {errors.deposit_m ? (
                    <p className="field-error">{errors.deposit_m.message}</p>
                  ) : pricePreview(values.deposit_m) ? (
                    <p className="helper-text font-bold text-emerald-700">{pricePreview(values.deposit_m)}</p>
                  ) : (
                    <p className="helper-text">ودیعه‌ای که در ازای آن ملک بدون اجاره ماهانه در اختیار مستأجر قرار می‌گیرد.</p>
                  )}
                </div>
              )}
            </div>

            <label className="mt-4 flex w-fit cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">
              <input type="checkbox" {...register("negotiable")} className="h-4 w-4 accent-[#e11d2e]" />
              قیمت قابل مذاکره است
            </label>
          </section>

          {/* Section: location */}
          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-6">
            <h3 className="flex items-center gap-2 text-base font-black text-ink">
              <MapPin className="h-5 w-5 text-brand" />
              موقعیت ملک
            </h3>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="listing-city" className="label-base">
                  شهر <span className="text-brand">*</span>
                </label>
                <select
                  id="listing-city"
                  value={values.city}
                  onChange={(event) => handleCityChange(event.target.value)}
                  className="input-base"
                  aria-invalid={Boolean(errors.city)}
                >
                  <option value="">انتخاب شهر…</option>
                  {cityGroups.map((group) => (
                    <optgroup key={group.province} label={group.province}>
                      {group.cities.map((city) => (
                        <option key={city.id} value={String(city.id)}>
                          {city.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                {errors.city && <p className="field-error">{errors.city.message}</p>}
              </div>

              <div>
                <label htmlFor="listing-district" className="label-base">
                  منطقه <span className="text-brand">*</span>
                </label>
                <select
                  id="listing-district"
                  value={values.district}
                  onChange={(event) => handleDistrictChange(event.target.value)}
                  className="input-base"
                  disabled={!values.city}
                  aria-invalid={Boolean(errors.district)}
                >
                  <option value="">انتخاب منطقه…</option>
                  {districts.map((district) => (
                    <option key={district.id} value={String(district.id)}>
                      {district.label || district.name}
                    </option>
                  ))}
                </select>
                {errors.district && <p className="field-error">{errors.district.message}</p>}
              </div>

              <div>
                <label htmlFor="listing-neighborhood" className="label-base">
                  محله <span className="text-xs font-normal text-slate-400">(اختیاری)</span>
                </label>
                <select
                  id="listing-neighborhood"
                  value={values.neighborhood}
                  onChange={(event) =>
                    setValue("neighborhood", event.target.value, { shouldDirty: true, shouldValidate: true })
                  }
                  className="input-base"
                  disabled={!values.district || neighborhoods.length === 0}
                >
                  <option value="">{neighborhoods.length === 0 ? "محله‌ای ثبت نشده" : "انتخاب محله…"}</option>
                  {neighborhoods.map((neighborhood) => (
                    <option key={neighborhood.id} value={String(neighborhood.id)}>
                      {neighborhood.name}
                    </option>
                  ))}
                </select>
                {errors.neighborhood && <p className="field-error">{errors.neighborhood.message}</p>}
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="listing-address" className="label-base">
                نشانی دقیق <span className="text-xs font-normal text-slate-400">(اختیاری — محرمانه)</span>
              </label>
              <input
                id="listing-address"
                {...register("address")}
                className="input-base"
                placeholder="مثلاً: خیابان اصلی، کوچه سوم، پلاک ۱۲، واحد ۴"
                maxLength={255}
                aria-invalid={Boolean(errors.address)}
              />
              {errors.address ? (
                <p className="field-error">{errors.address.message}</p>
              ) : (
                <p className="helper-text">
                  نشانی دقیق هرگز به‌صورت عمومی نمایش داده نمی‌شود و فقط برای هماهنگی بازدید در اختیار خودتان و تیم
                  بررسی قرار می‌گیرد.
                </p>
              )}
            </div>

            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="label-base !mb-0">
                  موقعیت تقریبی روی نقشه <span className="text-brand">*</span>
                </p>
                {values.latitude !== null && values.longitude !== null ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                    موقعیت ثبت شد ({formatNumber(Number(values.latitude.toFixed(3)))}،{" "}
                    {formatNumber(Number(values.longitude.toFixed(3)))})
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200">
                    روی نقشه کلیک کنید
                  </span>
                )}
              </div>
              <p className="helper-text mb-3">
                روی نقشه کلیک کنید تا موقعیت تقریبی ملک مشخص شود. موقعیت ذخیره‌شده روی نقشه عمومی فقط به‌صورت تقریبی
                (حدود ۲۵۰ متر شعاع) نمایش داده می‌شود. با انتخاب منطقه، نقشه به مرکز آن منطقه می‌رود و می‌توانید
                موقعیت را دقیق‌تر کنید.
              </p>
              <LocationPicker
                latitude={values.latitude}
                longitude={values.longitude}
                center={mapCenter}
                onChange={handleMapChange}
                height={320}
              />
              {locked && (
                <p className="helper-text">برای جابه‌جایی موقعیت، ابتدا آگهی باید قابل ویرایش باشد.</p>
              )}
              {(errors.latitude || errors.longitude) && (
                <p className="field-error">{errors.latitude?.message || errors.longitude?.message}</p>
              )}
            </div>
          </section>

          {/* Section: specs */}
          <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-6">
            <h3 className="flex items-center gap-2 text-base font-black text-ink">
              <Home className="h-5 w-5 text-brand" />
              مشخصات ملک
            </h3>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="listing-area" className="label-base">
                  متراژ <span className="text-brand">*</span>
                </label>
                <div className="relative">
                  <input
                    id="listing-area"
                    {...register("area")}
                    className="input-base !pl-14"
                    placeholder="مثلاً: ۱۲۰"
                    inputMode="decimal"
                    dir="ltr"
                    style={{ textAlign: "right" }}
                    aria-invalid={Boolean(errors.area)}
                  />
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                    متر مربع
                  </span>
                </div>
                {errors.area && <p className="field-error">{errors.area.message}</p>}
              </div>

              {(propertyType === "house" || propertyType === "land") && (
                <div>
                  <label htmlFor="listing-land-area" className="label-base">
                    متراژ زمین <span className="text-xs font-normal text-slate-400">(اختیاری)</span>
                  </label>
                  <div className="relative">
                    <input
                      id="listing-land-area"
                      {...register("land_area")}
                      className="input-base !pl-14"
                      placeholder="مثلاً: ۳۰۰"
                      inputMode="decimal"
                      dir="ltr"
                      style={{ textAlign: "right" }}
                      aria-invalid={Boolean(errors.land_area)}
                    />
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      متر مربع
                    </span>
                  </div>
                  {errors.land_area && <p className="field-error">{errors.land_area.message}</p>}
                </div>
              )}

              {isResidential && (
                <div>
                  <label htmlFor="listing-bedrooms" className="label-base">
                    تعداد خواب <span className="text-brand">*</span>
                  </label>
                  <select
                    id="listing-bedrooms"
                    {...register("bedrooms")}
                    className="input-base"
                    aria-invalid={Boolean(errors.bedrooms)}
                  >
                    <option value="">انتخاب کنید…</option>
                    <option value="0">بدون خواب</option>
                    {Array.from({ length: 6 }).map((_, index) => (
                      <option key={index + 1} value={String(index + 1)}>
                        {formatNumber(index + 1)} خواب
                      </option>
                    ))}
                    {values.bedrooms !== "" && Number(values.bedrooms) > 6 && (
                      <option value={values.bedrooms}>{formatNumber(Number(values.bedrooms))} خواب</option>
                    )}
                  </select>
                  {errors.bedrooms && <p className="field-error">{errors.bedrooms.message}</p>}
                </div>
              )}

              {isResidential && (
                <div>
                  <label htmlFor="listing-bathrooms" className="label-base">
                    تعداد سرویس بهداشتی{" "}
                    <span className="text-xs font-normal text-slate-400">(اختیاری)</span>
                  </label>
                  <select id="listing-bathrooms" {...register("bathrooms")} className="input-base">
                    <option value="">انتخاب کنید…</option>
                    {Array.from({ length: 5 }).map((_, index) => (
                      <option key={index} value={String(index)}>
                        {index === 0 ? "ندارد" : formatNumber(index)}
                      </option>
                    ))}
                  </select>
                  {errors.bathrooms && <p className="field-error">{errors.bathrooms.message}</p>}
                </div>
              )}

              {withBuilding && (
                <>
                  <div>
                    <label htmlFor="listing-floor" className="label-base">
                      طبقه واحد {propertyType === "apartment" && <span className="text-brand">*</span>}
                    </label>
                    <input
                      id="listing-floor"
                      {...register("floor")}
                      className="input-base"
                      placeholder="مثلاً: ۳ (همکف: ۰، زیرزمین: ۱-)"
                      inputMode="numeric"
                      dir="ltr"
                      style={{ textAlign: "right" }}
                      aria-invalid={Boolean(errors.floor)}
                    />
                    {errors.floor && <p className="field-error">{errors.floor.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="listing-total-floors" className="label-base">
                      تعداد کل طبقات ساختمان {propertyType === "apartment" && <span className="text-brand">*</span>}
                    </label>
                    <input
                      id="listing-total-floors"
                      {...register("total_floors")}
                      className="input-base"
                      placeholder="مثلاً: ۵"
                      inputMode="numeric"
                      dir="ltr"
                      style={{ textAlign: "right" }}
                      aria-invalid={Boolean(errors.total_floors)}
                    />
                    {errors.total_floors && <p className="field-error">{errors.total_floors.message}</p>}
                  </div>
                </>
              )}

              {propertyType === "apartment" && (
                <div>
                  <label htmlFor="listing-units" className="label-base">
                    تعداد واحد در هر طبقه{" "}
                    <span className="text-xs font-normal text-slate-400">(اختیاری)</span>
                  </label>
                  <input
                    id="listing-units"
                    {...register("units_per_floor")}
                    className="input-base"
                    placeholder="مثلاً: ۲"
                    inputMode="numeric"
                    dir="ltr"
                    style={{ textAlign: "right" }}
                    aria-invalid={Boolean(errors.units_per_floor)}
                  />
                  {errors.units_per_floor && <p className="field-error">{errors.units_per_floor.message}</p>}
                </div>
              )}

              {propertyType !== "land" && (
                <div>
                  <label htmlFor="listing-build-year" className="label-base">
                    سال ساخت <span className="text-xs font-normal text-slate-400">(شمسی — اختیاری)</span>
                  </label>
                  <input
                    id="listing-build-year"
                    {...register("build_year")}
                    className="input-base"
                    placeholder="مثلاً: ۱۴۰۰"
                    inputMode="numeric"
                    dir="ltr"
                    style={{ textAlign: "right" }}
                    aria-invalid={Boolean(errors.build_year)}
                  />
                  {errors.build_year && <p className="field-error">{errors.build_year.message}</p>}
                </div>
              )}

              {isResidential && (
                <div>
                  <label htmlFor="listing-renovation" className="label-base">
                    وضعیت بازسازی{" "}
                    <span className="text-xs font-normal text-slate-400">(اختیاری)</span>
                  </label>
                  <select id="listing-renovation" {...register("renovation")} className="input-base">
                    <option value="">انتخاب کنید…</option>
                    {RENOVATION_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="listing-document" className="label-base">
                  نوع سند <span className="text-xs font-normal text-slate-400">(اختیاری)</span>
                </label>
                <select id="listing-document" {...register("document_type")} className="input-base">
                  <option value="">انتخاب کنید…</option>
                  {DOCUMENT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-5">
              <p className="label-base">امکانات ملک</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(
                  [
                    { key: "has_parking", label: "پارکینگ" },
                    { key: "has_elevator", label: "آسانسور" },
                    { key: "has_storage", label: "انباری" },
                    { key: "has_balcony", label: "بالکن" },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition",
                      values[item.key]
                        ? "border-brand/40 bg-brand-soft text-brand"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
                    )}
                  >
                    <input
                      type="checkbox"
                      {...register(item.key)}
                      className="h-4 w-4 accent-[#e11d2e]"
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <p className="label-base">
                امکانات و ویژگی‌های تکمیلی{" "}
                <span className="text-xs font-normal text-slate-400">
                  ({(values.amenities || []).length.toLocaleString("fa-IR")} از ۲۵ مورد انتخاب شده)
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {amenityOptions.map((item) => {
                  const active = (values.amenities || []).includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleAmenity(item)}
                      aria-pressed={active}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition",
                        active
                          ? "border-brand bg-brand text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-brand/40 hover:text-brand",
                      )}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                      {item}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex max-w-md gap-2">
                <input
                  value={customAmenity}
                  onChange={(event) => setCustomAmenity(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addCustomAmenity();
                    }
                  }}
                  className="input-base !py-2 text-xs"
                  placeholder="افزودن امکان دیگر (مثلاً: روف گاردن اختصاصی)"
                  maxLength={40}
                  aria-label="افزودن امکان جدید"
                />
                <button
                  type="button"
                  onClick={addCustomAmenity}
                  disabled={!customAmenity.trim()}
                  className="btn-secondary shrink-0 !px-3.5 !py-2 !text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  افزودن
                </button>
              </div>
              {errors.amenities && <p className="field-error">{errors.amenities.message}</p>}
            </div>
          </section>
        </fieldset>

        {/* Sticky action bar */}
        <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-3.5 shadow-float backdrop-blur sm:px-5">
          <div className="text-xs leading-6 text-slate-500">
            {locked ? (
              <span className="font-bold text-amber-700">این آگهی در وضعیت فعلی قابل ویرایش نیست.</span>
            ) : isEdit ? (
              isDirty ? (
                <span className="font-bold text-brand">تغییرات ذخیره‌نشده دارید.</span>
              ) : (
                <span>همه تغییرات ذخیره شده است.</span>
              )
            ) : (
              <span>پس از ذخیره، می‌توانید تصاویر ملک را بارگذاری کنید.</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/dashboard/listings" className="btn-secondary !py-2.5">
              انصراف
            </Link>
            {!locked && (
              <button type="submit" disabled={saving} className="btn-primary !py-2.5">
                {saving ? (
                  <ButtonSpinner />
                ) : isEdit ? (
                  <Save className="h-4 w-4" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {isEdit ? "ذخیره تغییرات" : "ذخیره پیش‌نویس و ادامه"}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
