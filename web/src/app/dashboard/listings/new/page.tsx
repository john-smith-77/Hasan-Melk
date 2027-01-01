import type { Metadata } from "next";

import { ListingForm } from "@/components/dashboard/listing-form";

export const metadata: Metadata = {
  title: "ثبت آگهی ملک",
  description: "ثبت رایگان آگهی خرید، فروش، رهن و اجاره ملک در تهران.",
  robots: { index: false, follow: false },
};

export default function NewListingPage() {
  return <ListingForm />;
}
