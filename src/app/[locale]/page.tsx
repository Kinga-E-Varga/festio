import { AccountDeletedToast } from "@/components/landing/AccountDeletedToast";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { loadHostSummary } from "@/db/reads/dashboard";
import { loadHostOrNull } from "@/db/reads/host";

export default async function Home() {
  /* Signed out, the bar offers sign-in instead of the host's counts. */
  const summary = (await loadHostOrNull()) ? await loadHostSummary() : null;

  return (
    <>
      <LandingHeader
        bar={summary?.bar ?? null}
        notices={summary?.notices ?? []}
      />
      <main className="flex-1">
        <h1>FESTIO</h1>
      </main>
      <SiteFooter />
      <AccountDeletedToast />
    </>
  );
}
