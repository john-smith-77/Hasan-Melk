import type { Metadata } from "next";

import { ListingForm } from "@/components/dashboard/listing-form";

export const metadata: Metadata = {
  title: "ویرایش آگهی",
  robots: { index: false, follow: false },
};

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ListingForm slug={decodeURIComponent(slug)} />;
}
