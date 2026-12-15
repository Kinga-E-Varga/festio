"use client";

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
import { cardValues } from "@/lib/invitation";
import type { Language } from "@/lib/language";
import { TemplateCard } from "@/templates/TemplateCard";
import type { StoredQuestion } from "@/db/schemas/event";
import { withAnswered } from "@/lib/questions";
import { resolveQuestions } from "@/lib/suggested";
import type { InvitationSaving } from "@/types/dashboard";
import type { DraftEditing } from "@/types/draft";
import type { InvitationTemplate, TemplateValues } from "@/types/invitation";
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
  /** The invitation's own language — what the card's date is written in. */
  language: Language;
  /**
   * The invitation's catalog, when its language is not the host's. The
   * guest page inside is drawn in it; absent, it shares the host's.
   */
  guestMessages?: AbstractIntlMessages;
  /** Where Quit editor goes: the event's Overview, or a draft's place in `/create`. */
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
  language,
  guestMessages,
  backTo,
  backLabel,
  moreTemplates,
  saving,
  questions: initialQuestions,
  draft,
}: HostInvitationEditorProps) {
  const t = useTranslations("HostEditor");
  const tCreate = useTranslations("Create");
  const hostLocale = useLocale();
  const hostMessages = useMessages();
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [editing, setEditing] = useEditing();
  const [tab, setTab] = useState<PanelTabId>("design");
  /* The reply questions: edited in the Form tab, saved with the invitation. */
  const [questions, setQuestions] = useState(initialQuestions);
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
  const [envelope, setEnvelope] = useState(initialEnvelope);
  const [savedEnvelope, setSavedEnvelope] = useState(initialEnvelope);
  const [opening, setOpening] = useState(initialOpening);
  const [savedOpening, setSavedOpening] = useState(initialOpening);
  const toast = useToast();
  const showToast = toast.show;
  const views = useTabViews();
  const { save, sending, dialog } = useInvitationSave(saving, toast, language);

  function change(id: string, value: string) {
    setValues((current) => ({ ...current, [id]: value }));
  }

  function switchEnvelope(on: boolean) {
    setEnvelope(on);
  }

  const dirty =
    envelope !== savedEnvelope ||
    opening !== savedOpening ||
    JSON.stringify(questions) !== JSON.stringify(savedQuestions) ||
    Object.keys(values).some((id) => values[id] !== saved[id]);

  /* A simple card has no photos of its own. */
  const card = { kind: "simple" as const, values, envelope, opening };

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
      );
  }, [autosave, dirty, values, envelope, opening, questions]);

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
    <>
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
                  draft.autosave(card, questions, NO_PHOTOS);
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
                      setSaved(values);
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
        {guestMessages ? (
          <NextIntlClientProvider locale={language} messages={guestMessages}>
            {invitation}
          </NextIntlClientProvider>
        ) : (
          invitation
        )}
      </EditorFrame>
      {dialog}
    </>
  );
}
