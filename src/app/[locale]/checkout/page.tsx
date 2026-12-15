import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Checkout } from "@/components/create/Checkout";
import { templateFacts } from "@/components/create/template-facts";
import { CONTENT_WIDTH, PAGE_GUTTER } from "@/components/dashboard/styles";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { loadHostSummary } from "@/db/reads/dashboard";
import { loadHostOrNull } from "@/db/reads/host";
import type { Language } from "@/lib/language";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Meta");
  return { title: t("checkout"), robots: { index: false, follow: false } };
}

/**
 * The cart's checkout. The cart lives in the browser, so the server sends
 * what its rows may need of any template (its facts and small picture) and
 * of the host; the events themselves are read there. Opens signed out: the
 * page asks for a sign-in. The bar on top is the landing page's.
 */
export default async function CheckoutPage() {
  const [t, language, host] = await Promise.all([
    getTranslations("Create"),
    getLocale() as Promise<Language>,
    loadHostOrNull(),
  ]);
  const summary = host ? await loadHostSummary() : null;

  const { templates, pictures } = templateFacts(language);

  return (
    <>
      <LandingHeader
        bar={summary?.bar ?? null}
        notices={summary?.notices ?? []}
      />
      <main className={`flex-1 py-10 ${PAGE_GUTTER}`}>
        <div className={`flex flex-col gap-6 ${CONTENT_WIDTH.form}`}>
          <h1 className="text-center page-title">{t("checkoutTitle")}</h1>
          <Checkout
            signedIn={host !== null}
            emailVerified={host?.emailVerified ?? false}
            freeEventAt={host?.freeEventAt?.getTime() ?? null}
            templates={templates}
            pictures={pictures}
          />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
