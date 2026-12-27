import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Features } from "@/components/landing/Features";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { loadHostSummary } from "@/db/reads/dashboard";
import { loadHostOrNull } from "@/db/reads/host";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Meta");
  return { title: t("features") };
}

/**
 * Features: what Festio does in detail, for those who want more than the
 * home page's steps (their Learn more links lead here). No sign-in; the bar
 * on top is the landing page's.
 */
export default async function FeaturesPage() {
  /* Signed out, the bar offers sign-in instead of the host's counts. */
  const summary = (await loadHostOrNull()) ? await loadHostSummary() : null;

  return (
    <>
      <LandingHeader bar={summary?.bar ?? null} />
      <main className="flex-1">
        <Features />
      </main>
      <SiteFooter />
    </>
  );
}
