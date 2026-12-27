"use client";

import { useGuestMessages } from "@/components/invitation/useGuestMessages";
import {
  type AbstractIntlMessages,
  NextIntlClientProvider,
  useLocale,
  useMessages,
  useTranslations,
} from "next-intl";
import {
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useToast } from "@/components/dashboard/Toast";
import { DEFAULT_OPENING, type CardOpening } from "@/components/envelope/card";
import {
  cardValues,
  EVENT_DATE,
  fallbackValues,
  switchCardLanguage,
} from "@/lib/invitation";
import type { Language } from "@/lib/language";
import { TemplateCard } from "@/templates/TemplateCard";
import type { StoredQuestion } from "@/db/schemas/event";
import { withAnswered } from "@/lib/questions";
import { resolveQuestions } from "@/lib/suggested";
import type { InvitationSaving } from "@/types/dashboard";
import type { DraftEditing, TypeChoice } from "@/types/draft";
import { useLeaveWarning } from "@/lib/leave-warning";
import { TypePicker, useTemplateLeave } from "@/components/editor/TypePicker";
import { type CarriedCard, useCarried } from "@/components/editor/carry";
import { ownValues } from "@/lib/draft";
import type { InvitationTemplate, TemplateValues } from "@/types/invitation";
import { DraftDateContext } from "./DraftDate";
import { EditPanel } from "./EditPanel";
import { EditorFrame } from "./EditorFrame";
import { useTabViews, type PanelTabId } from "./PanelTabs";
import { Invitation } from "./Invitation";
import { useEditing } from "./useEditing";
import { useInvitationSave } from "./useInvitationSave";

const NO_PHOTOS: ReadonlyMap<string, Blob> = new Map();

interface HostInvitationEditorProps {
  template: InvitationTemplate;
  initial: TemplateValues;
  /** The saved envelope switch; on for a card never saved. */
  initialEnvelope?: boolean;
  /** The saved way the card comes out; slides out for a card never saved. */
  initialOpening?: CardOpening;
  /** The invitation's own language as saved — what the card's date is written in. The strip's Language button changes it. */
  language: Language;
  /**
   * Each language's guest namespaces: the guest page inside is drawn in the
   * invitation's, when it is not the host's. Absent, it shares the host's.
   */
  guestCatalogs?: Partial<Record<Language, AbstractIntlMessages>>;
  /** Where Quit goes: the event's Overview, or a draft's place in `/create`. */
  backTo?: string;
  /** What Quit says, with `backTo`. */
  backLabel?: string;
  /** On an event being made: the gallery, for every template. */
  moreTemplates?: string;
  /** The event Save writes to. Absent (a template's preview), Save keeps it in memory. */
  saving?: InvitationSaving;
  /** The form's questions as stored, archived ones too. */
  questions: StoredQuestion[];
  /** A draft in the browser holds the changes: kept as the host goes, Save goes on to `/create`. */
  draft?: DraftEditing;
  /** The Design tab's Type, and the way to another template. */
  typeChoice?: TypeChoice;
}

/**
 * The host sees exactly what a guest sees, plus a layer of their own that the
 * invitation draws inside itself. The state stays here: the invitation is
 * handed the values and the rendered host surfaces, and hands nothing back.
 */
export function HostInvitationEditor({
  template,
  initial,
  initialEnvelope = true,
  initialOpening = DEFAULT_OPENING,
  language: initialLanguage,
  guestCatalogs,
  backTo,
  backLabel,
  moreTemplates,
  saving,
  questions: initialQuestions,
  draft,
  typeChoice,
}: HostInvitationEditorProps) {
  const t = useTranslations("HostEditor");
  const tCreate = useTranslations("Create");
  const hostLocale = useLocale();
  const hostMessages = useMessages();
  /* A switch of type brings this simple invitation's unsaved work back, and the language and questions as they were. */
  const { carry, mine, otherUnsaved, onSaved } = useCarried(
    saving?.eventId,
    "simple",
  );
  const [values, setValues] = useState(() =>
    carriedValues(
      mine,
      template,
      initial,
      initialLanguage,
      carry?.language ?? initialLanguage,
    ),
  );
  const [language, setLanguage] = useState(carry?.language ?? initialLanguage);
  const [savedLanguage, setSavedLanguage] = useState(initialLanguage);
  const [saved, setSaved] = useState(initial);
  const [editing, setEditing] = useEditing();
  const [tab, setTab] = useState<PanelTabId>("design");
  /* The reply questions: edited in Content's Reply form card, saved with the invitation. */
  const [questions, setQuestions] = useState(
    carry?.questions ?? initialQuestions,
  );
  const [savedQuestions, setSavedQuestions] = useState(initialQuestions);
  /* The form asks the active ones; the same array while they don't change, so the preview isn't redrawn. */
  const asked = useMemo(
    () =>
      resolveQuestions(
        questions.filter(({ archived }) => !archived),
        language,
      ),
    [questions, language],
  );
  const [envelope, setEnvelope] = useState(
    mine?.card.envelope ?? initialEnvelope,
  );
  const [savedEnvelope, setSavedEnvelope] = useState(initialEnvelope);
  const [opening, setOpening] = useState(
    mine?.card.kind === "simple" ? mine.card.opening : initialOpening,
  );
  const [savedOpening, setSavedOpening] = useState(initialOpening);
  const toast = useToast();
  const showToast = toast.show;
  const views = useTabViews(language);
  /* The guest page's catalog, in the invitation's language. */
  const guestMessages = useGuestMessages(language, guestCatalogs);
  const { save, sending, dialog } = useInvitationSave(
    saving,
    toast,
    language,
    template.id,
  );

  function change(id: string, value: string) {
    setValues((current) => ({ ...current, [id]: value }));
  }

  /** A new language: the template's untouched samples follow it, the host's own words stay. */
  function switchLanguage(next: Language) {
    setValues((current) =>
      switchCardLanguage(template.fields, current, language, next),
    );
    setLanguage(next);
  }

  function switchEnvelope(on: boolean) {
    setEnvelope(on);
  }

  const dirty =
    /* Opened on another template than the event's: the move is a change to save. */
    (saving !== undefined && template.id !== saving.templateId) ||
    /* A modular invitation a switch left unsaved: saved with this one. */
    otherUnsaved ||
    language !== savedLanguage ||
    envelope !== savedEnvelope ||
    opening !== savedOpening ||
    JSON.stringify(questions) !== JSON.stringify(savedQuestions) ||
    Object.keys(values).some((id) => values[id] !== saved[id]);
  /* On a draft the changes are already kept: leaving loses nothing. */
  useLeaveWarning(dirty && !draft, t("leaveUnsaved"));
  /* A simple card has no photos of its own. */
  const card = { kind: "simple" as const, values, envelope, opening };
  /* Another template picked in the Design tab: its editor, this simple invitation's work kept for Save when the host changed it. */
  const leaveTo = useTemplateLeave(typeChoice, saving, () => ({
    kind: "simple",
    language,
    questions,
    card:
      JSON.stringify(card) ===
      JSON.stringify({
        kind: "simple",
        values: saved,
        envelope: savedEnvelope,
        opening: savedOpening,
      })
        ? null
        : {
            templateId: template.id,
            language,
            card,
            photos: new Map(),
            own: ownValues(values, fallbackValues(template, language)),
          },
  }));

  /*
   * A draft keeps every change once the host has made one, even one undone
   * again; opening it alone writes nothing.
   */
  const autosave = draft?.autosave;
  /* A draft's write that failed: the host is told, each time. */
  const draftFailure = draft?.failure;
  useEffect(() => {
    if (draftFailure) showToast(tCreate(draftFailure.reason), "error");
  }, [draftFailure, showToast, tCreate]);
  const touched = useRef(false);
  useEffect(() => {
    if (!autosave) return;
    if (dirty) touched.current = true;
    if (touched.current)
      autosave(
        { kind: "simple", values, envelope, opening },
        questions,
        NO_PHOTOS,
        language,
        values[EVENT_DATE],
      );
  }, [autosave, dirty, values, envelope, opening, questions, language]);

  /*
   * The edit panel is drawn inside the invitation, so under its language.
   * It is the host's, so it gets the host's catalog back.
   */
  function asHost(node: ReactNode) {
    return (
      <NextIntlClientProvider locale={hostLocale} messages={hostMessages}>
        {node}
      </NextIntlClientProvider>
    );
  }

  const invitation = (
    <Invitation
      template={template}
      values={values}
      fill
      replyInert={editing}
      envelope={envelope}
      opening={opening}
      questions={asked}
      /*
       * The host can try the form out, every check included, but the editor
       * never saves a reply — only the guest page will.
       */
      onSubmit={async () => {
        toast.show(t("testReply"));
        return { success: true, data: undefined };
      }}
      host={asHost(
        <EditPanel
          template={template}
          values={values}
          language={language}
          onLanguage={switchLanguage}
          open={editing}
          tab={tab}
          onChange={change}
          envelope={envelope}
          onEnvelope={switchEnvelope}
          opening={opening}
          onOpening={setOpening}
          onClose={() => setEditing(false)}
          questions={questions}
          onQuestions={setQuestions}
          moreTemplates={moreTemplates}
          top={
            typeChoice ? (
              <TypePicker
                choice={typeChoice}
                current={template.id}
                moreTemplates={moreTemplates}
                onPick={(id) => leaveTo(id)}
              />
            ) : undefined
          }
        />,
      )}
    >
      <Suspense fallback={null}>
        {/* The date is written out here, not in the template — see `cardValues`. */}
        <TemplateCard id={template.id} values={cardValues(values, language)} />
      </Suspense>
    </Invitation>
  );

  return (
    /* An event still being made: its date changes in the Content tab. */
    <DraftDateContext value={draft ? (date) => change(EVENT_DATE, date) : null}>
      <EditorFrame
        backTo={backTo}
        backLabel={backLabel}
        views={views}
        view={tab}
        open={editing}
        onView={(id) => {
          setTab(id);
          setEditing(true);
        }}
        onClose={() => setEditing(false)}
        action={
          draft
            ? {
                kind: "save",
                dirty: true,
                label: tCreate("continue"),
                onSave: () => {
                  draft.autosave(
                    card,
                    questions,
                    NO_PHOTOS,
                    language,
                    values[EVENT_DATE],
                  );
                  draft.continueTo();
                },
              }
            : {
                kind: "save",
                dirty: dirty && !sending,
                onSave: () =>
                  save(
                    card,
                    (stored) => {
                      onSaved();
                      setSaved(values);
                      setSavedLanguage(language);
                      setSavedEnvelope(envelope);
                      setSavedOpening(opening);
                      setSavedQuestions(stored?.questions ?? questions);
                      if (!stored) return;
                      /*
                       * A question kept against the host's change: the list as
                       * saved. Otherwise edits made while the save was out stay,
                       * taking only which questions are now answered.
                       */
                      setQuestions((current) =>
                        stored.kept.length > 0
                          ? stored.questions
                          : withAnswered(current, stored.questions),
                      );
                    },
                    questions,
                  ),
              }
        }
        toast={toast}
      >
        {/* Always there, so a change of language never restarts the preview. */}
        <NextIntlClientProvider locale={language} messages={guestMessages}>
          {invitation}
        </NextIntlClientProvider>
      </EditorFrame>
      {dialog}
    </DraftDateContext>
  );
}

/**
 * Where a simple invitation starts after a switch: its own unsaved words on the same
 * template; on another simple template, the words its host changed, over this one's
 * start; else the start as given.
 */
function carriedValues(
  mine: CarriedCard | undefined,
  template: InvitationTemplate,
  initial: TemplateValues,
  /** The language `initial` is in. */
  from: Language,
  /** The invitation's language as the other editor left it. */
  to: Language,
): TemplateValues {
  const { fields } = template;
  if (mine?.card.kind === "simple" && mine.templateId === template.id) {
    return switchCardLanguage(fields, mine.card.values, mine.language, to);
  }
  return { ...switchCardLanguage(fields, initial, from, to), ...mine?.own };
}
