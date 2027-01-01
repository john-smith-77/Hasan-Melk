import type { BlogCategory, BlogStatus, DealType, ListingStatus, PropertyType } from "./types";

export const SITE_NAME = "ایران ملک";
export const SITE_DESCRIPTION =
  "پلتفرم خرید، فروش، رهن و اجاره مسکن در سراسر ایران؛ آگهی‌های تأییدشده، مشاوران معتبر و قیمت شفاف.";

export const DEAL_TYPES: { value: DealType; label: string; tab: string; badge: string; description: string }[] = [
  {
    value: "sale",
    label: "خرید و فروش",
    tab: "خرید",
    badge: "فروش",
    description: "آپارتمان، ویلا، زمین و ملک تجاری برای خرید",
  },
  {
    value: "rent",
    label: "رهن و اجاره",
    tab: "رهن و اجاره",
    badge: "رهن و اجاره",
    description: "واحدهای مسکونی و تجاری با ودیعه و اجاره ماهانه",
  },
  {
    value: "full_mortgage",
    label: "رهن کامل",
    tab: "رهن کامل",
    badge: "رهن کامل",
    description: "واحدهای بدون اجاره ماهانه، فقط با پرداخت ودیعه",
  },
];

export const DEAL_LABEL: Record<DealType, string> = {
  sale: "خرید و فروش",
  rent: "رهن و اجاره",
  full_mortgage: "رهن کامل",
};

export const DEAL_TAB_LABEL: Record<DealType, string> = {
  sale: "خرید",
  rent: "رهن و اجاره",
  full_mortgage: "رهن کامل",
};

export const DEAL_BADGE_LABEL: Record<DealType, string> = {
  sale: "فروش",
  rent: "رهن و اجاره",
  full_mortgage: "رهن کامل",
};

export const DEAL_BADGE_CLASS: Record<DealType, string> = {
  sale: "bg-sky-600 text-white",
  rent: "bg-amber-500 text-white",
  full_mortgage: "bg-emerald-600 text-white",
};

export const PROPERTY_TYPES: { value: PropertyType; label: string; plural: string }[] = [
  { value: "apartment", label: "آپارتمان", plural: "آپارتمان" },
  { value: "house", label: "ویلا و خانه", plural: "ویلا و خانه" },
  { value: "land", label: "زمین", plural: "زمین" },
  { value: "commercial", label: "مغازه و تجاری", plural: "مغازه و تجاری" },
  { value: "office", label: "اداری", plural: "اداری" },
];

export const PROPERTY_LABEL: Record<PropertyType, string> = {
  apartment: "آپارتمان",
  house: "ویلا و خانه",
  land: "زمین",
  commercial: "مغازه و تجاری",
  office: "اداری",
};

export const STATUS_LABEL: Record<ListingStatus, string> = {
  draft: "پیش‌نویس",
  pending: "در انتظار تأیید",
  active: "فعال",
  rejected: "ردشده",
  closed: "بسته‌شده",
  archived: "بایگانی",
};

export const STATUS_BADGE_CLASS: Record<ListingStatus, string> = {
  draft: "bg-slate-100 text-slate-700",
  pending: "bg-amber-100 text-amber-800",
  active: "bg-emerald-100 text-emerald-800",
  rejected: "bg-rose-100 text-rose-700",
  closed: "bg-slate-200 text-slate-600",
  archived: "bg-slate-100 text-slate-500",
};

export const LEAD_STATUS_LABEL: Record<string, string> = {
  new: "جدید",
  contacted: "تماس گرفته شد",
  closed: "بسته‌شده",
};

export const LEAD_STATUS_CLASS: Record<string, string> = {
  new: "bg-brand-soft text-brand",
  contacted: "bg-amber-100 text-amber-800",
  closed: "bg-slate-100 text-slate-600",
};

export const RENOVATION_OPTIONS = [
  { value: "new", label: "نوساز" },
  { value: "renovated", label: "بازسازی‌شده" },
  { value: "normal", label: "معمولی" },
  { value: "needs_work", label: "نیاز به بازسازی" },
];

export const DOCUMENT_OPTIONS = [
  { value: "single_page", label: "سند تک‌برگ" },
  { value: "old_deed", label: "سند منگوله‌دار" },
  { value: "contract", label: "قولنامه‌ای" },
  { value: "leasehold", label: "اوقافی / اجاره‌ای" },
  { value: "unknown", label: "نامشخص" },
];

export const AMENITY_OPTIONS = [
  "لابی",
  "روفت گاردن",
  "استخر",
  "سونا",
  "جکوزی",
  "سالن ورزش",
  "درب ضد سرقت",
  "کمد دیواری",
  "دوربین مداربسته",
  "پکیج",
  "چیلر",
  "تأسیسات مستقل",
  "حیاط اختصاصی",
  "آلاچیق",
  "روف‌گاردن",
  "بر اصلی",
  "ویترین شیشه‌ای",
  "سرویس بهداشتی",
  "لابی اداری",
  "سند تک‌برگ",
  "مجوز ساخت",
  "فضای سبز",
];

export const ORDERING_OPTIONS = [
  { value: "newest", label: "جدیدترین" },
  { value: "price_asc", label: "ارزان‌ترین" },
  { value: "price_desc", label: "گران‌ترین" },
  { value: "area_desc", label: "بزرگ‌ترین متراژ" },
  { value: "most_viewed", label: "پربازدیدترین" },
];

export const BEDROOM_OPTIONS = [
  { value: "", label: "هر تعداد" },
  { value: "1", label: "۱ خواب و بیشتر" },
  { value: "2", label: "۲ خواب و بیشتر" },
  { value: "3", label: "۳ خواب و بیشتر" },
  { value: "4", label: "۴ خواب و بیشتر" },
];

export const PREFERRED_TIMES = ["صبح (۹ تا ۱۲)", "عصر (۱۶ تا ۱۹)", "هر زمان"];

export const REPORT_REASONS = [
  { value: "fake", label: "آگهی غیرواقعی یا تکراری" },
  { value: "sold", label: "ملک دیگر موجود نیست" },
  { value: "wrong_info", label: "اطلاعات یا قیمت نادرست" },
  { value: "offensive", label: "محتوای نامناسب" },
  { value: "other", label: "سایر موارد" },
];

export type InvestmentTag = "price" | "growth";

export const INVESTMENT_TAG_OPTIONS: { value: "" | InvestmentTag; label: string }[] = [
  { value: "", label: "همه فرصت‌ها" },
  { value: "price", label: "قیمت مناسب" },
  { value: "growth", label: "پتانسیل رشد قیمت" },
];

export const INVESTMENT_TAG_LABEL: Record<InvestmentTag, string> = {
  price: "قیمت مناسب",
  growth: "پتانسیل رشد قیمت",
};

export const ASSISTANT_KIND_LABEL: Record<string, string> = {
  school: "مدرسه",
  university: "دانشگاه",
  hospital: "بیمارستان",
  metro: "مترو",
  park: "پارک",
  supermarket: "سوپرمارکت",
  pharmacy: "داروخانه",
  mosque: "مسجد",
  gym: "باشگاه ورزشی",
  bank: "بانک",
  mall: "مرکز خرید",
};

export const ASSISTANT_FALLBACK_EXAMPLES = [
  "یک خانه می‌خواهم که در نزدیکی یک مدرسه باشد",
  "آپارتمان سه‌خوابه اجاره‌ای در تهران نزدیک مترو تا ۳۰ میلیون",
  "خانه ۱۵۰ متری نوساز برای خرید در سعادت‌آباد با پارکینگ",
  "آپارتمان سرمایه‌گذاری با پتانسیل رشد قیمت زیر ۱۰ میلیارد",
];

export const VERIFICATION_LEVELS = [
  { value: "phone", label: "شماره تأییدشده" },
  { value: "license", label: "پروانه آژانس تأییدشده" },
  { value: "document", label: "مدرک مالکیت بررسی‌شده" },
  { value: "none", label: "بدون نشان تأیید" },
];

export const TEHRAN_CENTER: [number, number] = [35.7219, 51.3347];
export const DEFAULT_MAP_CENTER: [number, number] = [32.4279, 53.688];
export const LISTING_MAX_IMAGES = 15;
export const MAX_IMAGE_MB = 8;

export const CONSULTATION_TOPIC_LABEL: Record<string, string> = {
  buy: "خرید ملک",
  sell: "فروش ملک",
  rent: "رهن و اجاره",
  investment: "سرمایه‌گذاری ملک",
  legal: "حقوقی و اسناد",
  valuation: "ارزیابی قیمت ملک",
};

export const CONSULTATION_CHANNEL_LABEL: Record<string, string> = {
  phone: "تماس تلفنی",
  in_person: "حضوری در شعبه",
  online: "آنلاین / ویدئویی",
};

export const CONSULTATION_TIME_LABEL: Record<string, string> = {
  any: "فرقی ندارد",
  morning: "صبح (۹ تا ۱۲)",
  afternoon: "بعدازظهر (۱۲ تا ۱۶)",
  evening: "عصر (۱۶ تا ۱۹)",
};

export const CONSULTATION_STATUS_LABEL: Record<string, string> = {
  new: "جدید",
  contacted: "تماس گرفته شد",
  scheduled: "زمان‌بندی شد",
  completed: "انجام شد",
  cancelled: "لغو شد",
};

export const CONSULTATION_STATUS_BADGE: Record<string, string> = {
  new: "bg-amber-100 text-amber-800",
  contacted: "bg-sky-100 text-sky-800",
  scheduled: "bg-violet-100 text-violet-800",
  completed: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-slate-100 text-slate-600",
};

export const SUPPORT_CATEGORY_LABEL: Record<string, string> = {
  account: "حساب کاربری و ورود",
  listing: "ثبت و مدیریت آگهی",
  agency: "آژانس و پروانه کسب",
  consultation: "مشاوره و درخواست‌ها",
  report: "گزارش تخلف یا آگهی نامناسب",
  technical: "مشکل فنی و نمایش سایت",
  suggestion: "پیشنهاد و انتقاد",
  other: "سایر موضوع‌ها",
};

export const SUPPORT_STATUS_LABEL: Record<string, string> = {
  new: "جدید",
  in_progress: "در حال بررسی",
  resolved: "پاسخ داده شد",
  closed: "بسته‌شده",
};

export const SUPPORT_STATUS_BADGE: Record<string, string> = {
  new: "bg-amber-100 text-amber-800",
  in_progress: "bg-sky-100 text-sky-800",
  resolved: "bg-emerald-100 text-emerald-800",
  closed: "bg-slate-100 text-slate-600",
};

export const BLOG_CATEGORIES: { value: BlogCategory; label: string }[] = [
  { value: "market", label: "تحلیل بازار مسکن" },
  { value: "buying", label: "راهنمای خرید" },
  { value: "renting", label: "رهن و اجاره" },
  { value: "investment", label: "سرمایه‌گذاری" },
  { value: "legal", label: "حقوقی و اسناد" },
  { value: "home", label: "خانه و زندگی" },
  { value: "news", label: "اخبار ایران ملک" },
];

export const BLOG_CATEGORY_LABEL: Record<BlogCategory, string> = {
  market: "تحلیل بازار مسکن",
  buying: "راهنمای خرید",
  renting: "رهن و اجاره",
  investment: "سرمایه‌گذاری",
  legal: "حقوقی و اسناد",
  home: "خانه و زندگی",
  news: "اخبار ایران ملک",
};

export const BLOG_CATEGORY_BADGE: Record<BlogCategory, string> = {
  market: "bg-brand-soft text-brand",
  buying: "bg-emerald-50 text-emerald-700",
  renting: "bg-sky-50 text-sky-700",
  investment: "bg-amber-50 text-amber-800",
  legal: "bg-violet-50 text-violet-700",
  home: "bg-teal-50 text-teal-700",
  news: "bg-slate-100 text-slate-700",
};

export const BLOG_STATUS_LABEL: Record<BlogStatus, string> = {
  draft: "پیش‌نویس",
  published: "منتشرشده",
};

export const BLOG_STATUS_BADGE: Record<BlogStatus, string> = {
  draft: "bg-slate-100 text-slate-600",
  published: "bg-emerald-100 text-emerald-800",
};

export const DEAL_PRICE_PARAMS: Record<DealType, { minKey: string; maxKey: string; label: string }> = {
  sale: { minKey: "min_sale_price", maxKey: "max_sale_price", label: "قیمت فروش" },
  rent: { minKey: "min_monthly_rent", maxKey: "max_monthly_rent", label: "اجاره ماهانه" },
  full_mortgage: { minKey: "min_deposit", maxKey: "max_deposit", label: "مبلغ رهن" },
};
