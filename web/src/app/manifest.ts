import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ایران ملک | خرید، فروش، رهن و اجاره ملک در سراسر ایران",
    short_name: "ایران ملک",
    description:
      "پلتفرم خرید، فروش، رهن و اجاره مسکن در سراسر ایران؛ آگهی‌های تأییدشده، مشاوران املاک دارای پروانه و قیمت‌های شفاف.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    dir: "rtl",
    lang: "fa-IR",
    background_color: "#ffffff",
    theme_color: "#e11d2e",
    categories: ["business", "lifestyle", "shopping"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "جستجوی آگهی‌ها",
        short_name: "جستجو",
        description: "جستجوی آگهی‌های خرید، فروش، رهن و اجاره در سراسر ایران",
        url: "/search",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "پنل کاربری",
        short_name: "پنل من",
        description: "مدیریت آگهی‌ها، درخواست‌ها و علاقه‌مندی‌ها",
        url: "/dashboard",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
