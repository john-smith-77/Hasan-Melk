import type { Metadata, Viewport } from "next";

import "./globals.css";
import { Providers } from "@/components/providers";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "حسن ملک | خرید، فروش، رهن و اجاره ملک در سراسر ایران",
    template: "%s | حسن ملک",
  },
  description:
    "حسن ملک؛ پلتفرم خرید، فروش، رهن و اجاره مسکن در سراسر ایران. آگهی‌های تأییدشده، مشاوران املاک دارای پروانه و قیمت‌های شفاف.",
  applicationName: "حسن ملک",
  keywords: [
    "خرید خانه در ایران",
    "اجاره آپارتمان",
    "رهن کامل",
    "املاک ایران",
    "آگهی ملک در شهرهای ایران",
    "مشاور املاک",
  ],
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "حسن ملک",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "حسن ملک",
    title: "حسن ملک | خرید، فروش، رهن و اجاره ملک در سراسر ایران",
    description:
      "آگهی‌های مسکن تأییدشده در شهرهای ایران؛ خرید، فروش، رهن و اجاره با مشاوران معتبر و قیمت‌های شفاف.",
  },
  twitter: {
    card: "summary_large_image",
    title: "حسن ملک | پلتفرم املاک سراسر ایران",
    description: "خرید، فروش، رهن و اجاره ملک در سراسر ایران با آگهی‌های تأییدشده.",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#e11d2e",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="flex min-h-screen flex-col bg-white text-ink antialiased">
        <Providers>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
