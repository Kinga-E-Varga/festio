import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { DraftEditor } from "@/components/create/DraftEditor";
import { templateFacts } from "@/components/create/template-facts";
import { HostInvitationEditor } from "@/components/invitation/HostInvitationEditor";
import { ModularEditor } from "@/components/modular/ModularEditor";
import { loadGuestCatalogs } from "@/i18n/messages";
import { redirect } from "@/i18n/navigation";
import { fallbackValues } from "@/lib/invitation";
import { LANGUAGES } from "@/lib/language";
import { DEFAULT_QUESTIONS } from "@/lib/suggested";
import { loadLibrary } from "@/modular";
import { DEFAULT_BASICS } from "@/modular/defaults";
import { initialState, resolveDesign } from "@/modular/state";
import { loadTemplate, simpleTemplates } from "@/templates";

type Props = PageProps<"/[locale]/templates/[id]/edit">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const loaded = await loadTemplate(id);
  const t = await getTranslations("Meta");
  return {
    title: loaded
      ? t("template", { name: loaded.template.name })
      : t("templateFallback"),
    robots: { index: false, follow: false },
  };
}

/**
 * A template in the editor. With `?draft=` it edits that draft, kept in the
 * host's browser until Checkout; the draft is read there, so the server
 * sends only the template. Without one, a live site starts a draft at
 * `/create`; the dev server keeps the editor in memory, with the template
 * tools (Finalize, sample photos) the `template` skill needs.
 */
export default async function TemplateEditPage({
  params,
  searchParams,
}: Props) {
  const [{ id }, query, language] = await Promise.all([
    params,
    searchParams,
    getLocale(),
  ]);

  const loaded = await loadTemplate(id);
  if (!loaded) notFound();
  const { template } = loaded;

  const draftId = typeof query.draft === "string" ? query.draft : null;
  if (!draftId && process.env.NODE_ENV !== "development") {
    redirect({ href: `/create?template=${id}`, locale: language });
  }

  if (template.kind === "modular") {
    const library = loadLibrary();
    const initial = initialState(template, library, language);
    /* A palette or pair id that names nothing is a typo in the template file. */
    if (!resolveDesign(initial, library)) notFound();
    if (draftId) {
      return (
        <DraftEditor
          kind="modular"
          draftId={draftId}
          {...templateFacts(language)}
          templateId={template.id}
          library={library}
          guestCatalogs={await loadGuestCatalogs()}
        />
      );
    }
    return (
      <ModularEditor
        library={library}
        initial={initial}
        templateId={template.id}
        basics={DEFAULT_BASICS}
        language={language}
        guestCatalogs={await loadGuestCatalogs()}
        /* A preview starts with what a new event asks; what the host adds stays in memory. */
        questions={DEFAULT_QUESTIONS}
      />
    );
  }

  if (draftId) {
    return (
      <DraftEditor
        kind="simple"
        draftId={draftId}
        {...templateFacts(language)}
        template={template}
        /* The draft's language is read in the browser: its reply panel may need any of them. */
        guestCatalogs={await loadGuestCatalogs()}
        samples={cardSamples()}
      />
    );
  }
  return (
    <HostInvitationEditor
      template={template}
      initial={fallbackValues(template, language)}
      language={language}
      questions={DEFAULT_QUESTIONS}
    />
  );
}

/** Every simple template's sample words in each language: a draft moving from one keeps only what its host changed. */
function cardSamples() {
  return Object.fromEntries(
    simpleTemplates().map(({ template }) => [
      template.id,
      Object.fromEntries(
        LANGUAGES.map((language) => [
          language,
          fallbackValues(template, language),
        ]),
      ),
    ]),
  );
}
