import { AccountDeletedToast } from "@/components/landing/AccountDeletedToast";
import { AboutFestio } from "@/components/landing/AboutFestio";
import { GetStarted } from "@/components/landing/GetStarted";
import { Hero } from "@/components/landing/Hero";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { PackagesSection } from "@/components/landing/PackagesSection";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { TemplatesSection } from "@/components/landing/TemplatesSection";
import { loadHostSummary } from "@/db/reads/dashboard";
import { loadHostOrNull } from "@/db/reads/host";

export default async function Home() {
  /* Signed out, the bar offers sign-in instead of the host's counts. */
  const summary = (await loadHostOrNull()) ? await loadHostSummary() : null;

  return (
    <>
      <LandingHeader bar={summary?.bar ?? null} deep />
      <main className="flex-1">
        <Hero />
        <AboutFestio />
        <TemplatesSection />
        <PackagesSection />
        <GetStarted />
      </main>
      <SiteFooter />
      <AccountDeletedToast />
    </>
  );
}
