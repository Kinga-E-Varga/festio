import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { TemplateScreen } from "@/components/create/TemplateScreen";
import { TemplateView } from "@/components/create/TemplateView";
import { UseTemplate } from "@/components/create/UseTemplate";
import { getPathname } from "@/i18n/navigation";
import { GALLERY_KINDS } from "@/lib/gallery";
import { EVENT_DATE, cardValues, fallbackValues } from "@/lib/invitation";
import { DEFAULT_QUESTIONS, resolveQuestions } from "@/lib/suggested";
import { loadLibrary } from "@/modular";
import { DEFAULT_BASICS } from "@/modular/defaults";
import { guestDesign, initialState, resolveDesign } from "@/modular/state";
import { loadTemplate } from "@/templates";

type Props = PageProps<"/[locale]/templates/[id]">;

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
 * A template on its own, before any host has picked it: the invitation as
 * a guest sees it, envelope and all, with the template's sample words and
 * date, under a bar with Use this template (`TemplateScreen`). The
 * invitation is drawn in an iframe of this page with `?frame`, the
 * invitation alone. `?draft=` (the host came from a draft's step 1) and
 * `?kind=` (the gallery's Event filter) go back with the back arrow. The editor is
 * `/templates/<id>/edit`.
 */
export default async function TemplatePage({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);

  const loaded = await loadTemplate(id);
  if (!loaded) notFound();

  const { template } = loaded;
  /* No invitation yet to hold a language: the host's, the only one here. */
  const language = await getLocale();
  const questions = resolveQuestions(DEFAULT_QUESTIONS, language);
  const draftId = typeof query.draft === "string" ? query.draft : undefined;
  const kind = GALLERY_KINDS.find((each) => each === query.kind);

  let view;
  if ("Card" in loaded) {
    /* The same sample date as a modular template's. */
    const values = {
      ...fallbackValues(loaded.template, language),
      [EVENT_DATE]: DEFAULT_BASICS.date,
    };
    const { Card } = loaded;
    view = (
      <TemplateView
        kind="simple"
        template={loaded.template}
        values={values}
        questions={questions}
      >
        <Card values={cardValues(values, language)} />
      </TemplateView>
    );
  } else {
    const library = loadLibrary();
    const design = resolveDesign(
      initialState(loaded.template, library, language),
      library,
    );
    /* A palette or pair id that names nothing is a typo in the template file. */
    if (!design) notFound();
    view = (
      <TemplateView
        kind="modular"
        design={guestDesign(design)}
        basics={DEFAULT_BASICS}
        language={language}
        questions={questions}
      />
    );
  }

  if ("frame" in query) return view;

  const back = new URLSearchParams();
  if (kind) back.set("kind", kind);
  if (draftId) back.set("draft", draftId);

  return (
    <TemplateScreen
      name={template.name}
      back={back.size ? `/templates?${back}` : "/templates"}
      frame={`${getPathname({ href: `/templates/${template.id}`, locale: language })}?frame`}
      action={<UseTemplate templateId={template.id} draftId={draftId} />}
    />
  );
}
