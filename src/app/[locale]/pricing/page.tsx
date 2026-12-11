import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NoticeCard } from "@/components/NoticeCard";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Meta");
  return { title: t("pricing") };
}

/** Where the nav's Pricing leads. Only a notice until the pricing page is built. */
export default async function PricingPage() {
  const t = await getTranslations("Pricing");
  return <NoticeCard title={t("title")}>{t("soon")}</NoticeCard>;
}
