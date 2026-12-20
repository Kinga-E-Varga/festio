import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { CreateFlow } from "@/components/create/CreateFlow";
import { REOPENS } from "@/components/create/links";
import { templateFacts } from "@/components/create/template-facts";
import { CONTENT_WIDTH, PAGE_GUTTER } from "@/components/dashboard/styles";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { loadHostSummary } from "@/db/reads/dashboard";
import { loadHostOrNull } from "@/db/reads/host";
import type { Language } from "@/lib/language";
import type { SaveError } from "@/db/writes/save";

type Props = PageProps<"/[locale]/create">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Meta");
  return { title: t("create"), robots: { index: false, follow: false } };
}

/** One value of the address's query, or none. */
function one(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/**
 * Create your event: a draft's steps, from the occasion to the cart. No
 * sign-in to open it. Drafts live in the browser, so the server sends what
 * the steps may need of any template (its facts and small picture) and of
 * the host; the draft itself is read there. The bar on top is the landing
 * page's, as on the gallery.
 */
export default async function CreatePage({ searchParams }: Props) {
  const [query, t, tError, language, host] = await Promise.all([
    searchParams,
    getTranslations("Create"),
    getTranslations("SaveErrors"),
    getLocale() as Promise<Language>,
    loadHostOrNull(),
  ]);
  const summary = host ? await loadHostSummary() : null;

  const { templates, pictures } = templateFacts(language);
  const draftId = one(query.draft);
  /* A refusal at Checkout (`fixFor`): the step that fixes it, with its words. */
  const reason = one(query.fix) as SaveError | undefined;
  const fixStep = reason ? REOPENS[reason] : undefined;

  return (
    <>
      <LandingHeader
        bar={summary?.bar ?? null}
        notices={summary?.notices ?? []}
      />
      <main className={`flex-1 py-10 ${PAGE_GUTTER}`}>
        <div className={`flex flex-col gap-6 ${CONTENT_WIDTH.form}`}>
          <h1 className="text-center page-title">{t("title")}</h1>
          <CreateFlow
            /* Another draft (the cart) starts the steps afresh. */
            key={draftId ?? "new"}
            start={{
              draftId,
              templateId: one(query.template),
              fix:
                reason && fixStep
                  ? { step: fixStep, message: tError(reason), reason }
                  : undefined,
            }}
            signedIn={host !== null}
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
