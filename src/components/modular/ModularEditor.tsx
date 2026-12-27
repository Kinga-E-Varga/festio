"use client";

import { useGuestMessages } from "@/components/invitation/useGuestMessages";
import {
  type AbstractIntlMessages,
  NextIntlClientProvider,
  useTranslations,
} from "next-intl";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { useToast } from "@/components/dashboard/Toast";
import type { StoredQuestion } from "@/db/schemas/event";
import { envelopeGround } from "@/components/envelope/colors";
import { DraftDateContext } from "@/components/invitation/DraftDate";
import { EditorFrame } from "@/components/invitation/EditorFrame";
import {
  useTabViews,
  type PanelTabId,
} from "@/components/invitation/PanelTabs";
import { PANEL_BESIDE, useEditing } from "@/components/invitation/useEditing";
import { useInvitationSave } from "@/components/invitation/useInvitationSave";
import { useRouter } from "@/i18n/navigation";
import { eventPath } from "@/lib/event";
import { replacePhotos } from "@/lib/photos";
import type { Language } from "@/lib/language";
import { useLeaveWarning } from "@/lib/leave-warning";
import { firstMissing } from "@/modular/fields";
import { RSVP_ID } from "@/modular/nav";
import { withAnswered } from "@/lib/questions";
import { resolveQuestions } from "@/lib/suggested";
import {
  applyTemplate,
  lookChanged,
  resolveDesign,
  sameState,
  switchModularLanguage,
} from "@/modular/state";
import { modularVars } from "@/modular/vars";
import type { InvitationSaving } from "@/types/dashboard";
import type { DraftEditing, TypeChoice } from "@/types/draft";
import { TypePicker, useTemplateLeave } from "@/components/editor/TypePicker";
import {
  type CarriedCard,
  restoreCard,
  useCarried,
} from "@/components/editor/carry";
import type {
  InvitationBasics,
  ModularLibrary,
  ModularState,
} from "@/types/modular";
import { contentCardId } from "./content/ContentTab";
import { designCardId } from "./design/SectionsList";
import { FinalizeButton } from "./finalize/FinalizeButton";
import { uploadSamplePhoto } from "./finalize/sample-photo";
import { PhotosContext, type Photos } from "./content/photos";
import { StartAgainDialog } from "./design/StartAgainDialog";
import { ModularEditPanel } from "./ModularEditPanel";
import { ModularInvitation } from "./ModularInvitation";
import { SignedOut } from "./upload-photos";
import { usePhotoTries } from "./usePhotoTries";

/**
 * A section into view, in the middle of the page — or from its top when it
 * is taller than the page, so its start is never cut off. The header has no
 * anchor of its own — it is the top of the page.
 */
function scrollToSection(id: string) {
  const section = document.getElementById(id);
  const page = document.querySelector(".invite-scroll");
  if (!section) {
    page?.scrollTo({ top: 0 });
    return;
  }
  const tall = page ? section.offsetHeight > page.clientHeight : false;
  section.scrollIntoView({ block: tall ? "start" : "center" });
}

/*
 * A section's card (by its element id) to the top of the open tab, just
 * under the panel's sticky tabs. The panel scrolls on its own, apart from
 * the page.
 */
function scrollToCard(id: string) {
  const card = document.getElementById(id);
  const panel = card?.closest<HTMLElement>("[data-panel-scroll]");
  if (!card || !panel) return;
  const sticky = panel.firstElementChild?.clientHeight ?? 0;
  const top =
    card.getBoundingClientRect().top -
    panel.getBoundingClientRect().top +
    panel.scrollTop -
    sticky;
  panel.scrollTo({ top, behavior: "smooth" });
}

interface ModularEditorProps {
  library: ModularLibrary;
  /** Where the editor starts — and what Save last kept. */
  initial: ModularState;
  /** The template the page opened with; the Design tab shows it as current. */
  templateId: string;
  basics: InvitationBasics;
  /** The invitation's language as saved; the strip's Language button changes it. */
  language: Language;
  /** The event Save writes to. Absent (a template's preview), Save keeps it in memory. */
  saving?: InvitationSaving;
  /** The host's reply questions as stored, archived ones too. */
  questions: StoredQuestion[];
  /** A draft in the browser holds the changes: kept as the host goes, Save goes on to `/create`. */
  draft?: DraftEditing;
  /** Where Quit goes when there is no event to go to: a draft's place in `/create`. */
  backTo?: string;
  /** What Quit says, with `backTo`. */
  backLabel?: string;
  /** On an event being made: the gallery, for every template. */
  moreTemplates?: string;
  /** On a draft: a template picked in the Design tab, so the draft moves to it too. */
  onTemplate?: (id: string) => void;
  /** The Design tab's Type, and the way to a simple invitation. */
  typeChoice?: TypeChoice;
  /** Each language's guest namespaces: the preview speaks the invitation's. */
  guestCatalogs?: Partial<Record<Language, AbstractIntlMessages>>;
}

/**
 * The modular editor, for an event's invitation or a template's preview:
 * the invitation as its shadowed column on its own ground, with the edit
 * panel beside it (the strip while it is closed). Same frame, same panel
 * shell, same toasts as the simple editor. The Design tab edits `state` and
 * the invitation follows it live; Save writes it to the event (in memory on
 * a preview), and leaving with unsaved changes asks first. The RSVP form
 * works; a reply only ever shows the test toast.
 */
export function ModularEditor({
  library,
  initial,
  templateId,
  basics: initialBasics,
  language: initialLanguage,
  guestCatalogs,
  saving,
  questions: initialQuestions,
  draft,
  backTo,
  backLabel,
  moreTemplates,
  onTemplate,
  typeChoice,
}: ModularEditorProps) {
  const t = useTranslations("HostEditor");
  const tCreate = useTranslations("Create");
  const router = useRouter();
  const [editing, setEditing] = useEditing();
  /* A switch of type brings this modular invitation's unsaved work back (photos too), and the language and questions as they were. */
  const { carry, mine, otherUnsaved, onSaved } = useCarried(
    saving?.eventId,
    "modular",
  );
  /* Back to this type without a pick: on the template it was left on. */
  const [startTemplate] = useState(
    () => (carry && !carry.picked && mine?.templateId) || templateId,
  );
  const [start] = useState(() =>
    carriedState(
      mine,
      startTemplate,
      initial,
      library,
      initialLanguage,
      carry?.language ?? initialLanguage,
    ),
  );
  const [state, setState] = useState(start.state);
  const [saved, setSaved] = useState(initial);
  const [language, setLanguage] = useState(carry?.language ?? initialLanguage);
  /* The event's date: changed in the Content tab only on a draft. */
  const [date, setDate] = useState(initialBasics.date);
  const basics = useMemo(
    () => ({ ...initialBasics, date }),
    [initialBasics, date],
  );
  const [savedLanguage, setSavedLanguage] = useState(initialLanguage);
  /* The reply questions: edited in the Replies tab, saved with the invitation. */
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
  /* The template it started from, saved with the invitation. */
  const [template, setTemplate] = useState(startTemplate);
  /* A template picked over a look the host changed: asked about first. */
  const [askedTemplate, setAskedTemplate] = useState<string | null>(null);
  /* The guest page's catalog, in the invitation's language. */
  const guestMessages = useGuestMessages(language, guestCatalogs);
  const views = useTabViews(language);
  const [tab, setTab] = useState<PanelTabId>("design");
  /* The Content tab's one open section. */
  const [openSection, setOpenSection] = useState<string | null>(null);
  /* The Design tab's one section with its styles out. */
  const [openStyles, setOpenStyles] = useState<string | null>(null);
  /* Save was tried with an empty required field: every such field says so. */
  const [showErrors, setShowErrors] = useState(false);
  const toast = useToast();
  const showToast = toast.show;
  /*
   * The preview draws a deferred copy of the state: typing in the panel
   * stays quick, and the invitation catches up as soon as React is free.
   */
  const preview = useDeferredValue(state);
  /* Photos picked and not saved yet: uploaded at Save. */
  const tries = usePhotoTries(
    state,
    saved,
    preview,
    draft?.photos ?? start.photos,
  );
  /* The state as last drawn, for a save that comes back after the host edited on. */
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  });
  /* A template's preview, in development: the photo fields take new sample photos. */
  const photos: Photos =
    !saving && !draft && process.env.NODE_ENV === "development"
      ? {
          add: uploadSamplePhoto,
          mine: [],
          remove: () => {},
          onDevice: false,
        }
      : {
          add: tries.add,
          mine: tries.mine,
          remove: tries.remove,
          onDevice: !saving,
        };
  const {
    save: send,
    sending,
    dialog,
  } = useInvitationSave(saving, toast, language, template);
  const design = useMemo(
    () => resolveDesign(preview, library),
    [preview, library],
  );

  const dirty = useMemo(
    () =>
      /* Another template than the event's: the move is a change to save. */
      (saving !== undefined && template !== saving.templateId) ||
      /* A simple invitation a switch left unsaved: saved with this one. */
      otherUnsaved ||
      language !== savedLanguage ||
      date !== initialBasics.date ||
      !sameState(state, saved) ||
      JSON.stringify(questions) !== JSON.stringify(savedQuestions),
    [
      saving,
      template,
      otherUnsaved,
      language,
      savedLanguage,
      date,
      initialBasics.date,
      state,
      saved,
      questions,
      savedQuestions,
    ],
  );
  /* On a draft the changes are already kept: leaving loses nothing. */
  useLeaveWarning(dirty && !draft, t("leaveUnsaved"));
  /* A simple template picked in the Design tab: its editor, this modular invitation's work kept for Save when the host changed it. */
  const leaveTo = useTemplateLeave(typeChoice, saving, () => ({
    kind: "modular",
    language,
    questions,
    card: sameState(state, saved)
      ? null
      : {
          templateId: template,
          language,
          card: { kind: "modular", ...state },
          photos: tries.tries,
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
        { kind: "modular", ...state },
        questions,
        tries.tries,
        language,
        date,
      );
  }, [autosave, dirty, state, questions, tries.tries, language, date]);

  /*
   * Steps that can only run once the next render is drawn: scrolling to a
   * section, focusing a field, scrolling to a card. Each runs once, then
   * is dropped; one that needs the preview waits until it has caught up.
   */
  const afterDraw = useRef<{ run: () => void; preview?: boolean }[]>([]);
  /*
   * A render with nothing changed, so `afterDraw` still runs: the preview's
   * Design or Content button on a section whose card is already out.
   */
  const [, redraw] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    const caughtUp = preview === state;
    afterDraw.current = afterDraw.current.filter((step) => {
      if (step.preview && !caughtUp) return true;
      step.run();
      return false;
    });
  });

  function change(next: ModularState, show?: string) {
    /* A section the change turned off has nothing to go to. */
    if (
      show &&
      next.sections.some(({ section, on }) => section === show && on)
    ) {
      /*
       * The section turned on, restyled or asked for comes into view, so
       * the host sees what they changed. The panel stays open: they are
       * still choosing.
       */
      afterDraw.current.push({
        run: () => scrollToSection(show),
        preview: true,
      });
    }
    setState(next);
  }

  /*
   * To the event's invitation card; on a draft, kept in the browser and on
   * to `/create`; on a template's preview in development, in memory only.
   * An empty required field stops it: the host is taken
   * there, and every such field says so.
   */
  function save() {
    const missing = firstMissing(state, library);
    if (missing) {
      setEditing(true);
      setTab("content");
      setShowErrors(true);
      openFields(missing.section);
      afterDraw.current.push({
        run: () => document.getElementById(missing.id)?.focus(),
      });
      return;
    }
    setShowErrors(false);
    if (draft) {
      draft.autosave(
        { kind: "modular", ...state },
        questions,
        tries.tries,
        language,
        date,
      );
      draft.continueTo();
      return;
    }
    /* Each picked photo's stored path, once `prepare` has uploaded it. */
    let swap: ReadonlyMap<string, string> = new Map();
    send(
      { kind: "modular" as const, ...state },
      (stored, sent) => {
        onSaved();
        setSaved({ ...state, values: sent.values });
        setSavedLanguage(language);
        setState(tries.settle(swap, latest.current));
        setSavedQuestions(stored?.questions ?? questions);
        if (!stored) return;
        /*
         * A question kept against the host's change: the list as saved.
         * Otherwise edits made while the save was out stay, taking only
         * which questions are now answered.
         */
        setQuestions((current) =>
          stored.kept.length > 0
            ? stored.questions
            : withAnswered(current, stored.questions),
        );
      },
      questions,
      saving
        ? async (card) => {
            try {
              swap = await tries.prepare(saving.eventId, card.values);
            } catch (failure) {
              if (!(failure instanceof SignedOut)) throw failure;
              /* Signed out, to sign-in, as a Server Action does. Never settles: the page is leaving. */
              router.push("/sign-in");
              return new Promise<never>(() => {});
            }
            return { ...card, values: replacePhotos(card.values, swap) };
          }
        : undefined,
    );
  }

  /* A question added comes into view in the reply form, once the preview draws it. */
  function changeQuestions(next: StoredQuestion[]) {
    if (next.length > questions.length) {
      afterDraw.current.push({
        run: () => scrollToSection(RSVP_ID),
        preview: true,
      });
    }
    setQuestions(next);
  }

  /** A new language: the template's untouched samples follow it, the host's own words stay. */
  function switchLanguage(next: Language) {
    const current = library.templates.find(({ id }) => id === template);
    if (current) {
      change(switchModularLanguage(state, current, library, language, next));
    }
    setLanguage(next);
  }

  /** A template picked, the one it started from too: starts again from its look; asks first when the host changed theirs. */
  function pickTemplate(id: string) {
    const from = library.templates.find((each) => each.id === template);
    if (lookChanged(state, from, library)) setAskedTemplate(id);
    else startFrom(id);
  }

  function startFrom(id: string) {
    setAskedTemplate(null);
    const picked = library.templates.find((candidate) => candidate.id === id);
    if (!picked) return;
    // The template it came from tells the host's own text from its samples.
    const from = library.templates.find(
      (candidate) => candidate.id === template,
    );
    setTemplate(id);
    change(applyTemplate(state, from, picked, library, language));
    onTemplate?.(id);
  }

  /*
   * A section's styles out in the Design tab. Its section comes into view
   * only beside the panel: where the panel covers the screen, nothing moves
   * and it stays open on the styles just opened, as with the Content tab.
   */
  function openStylesOf(id: string | null) {
    setOpenStyles(id);
    if (id && window.matchMedia(PANEL_BESIDE).matches) scrollToSection(id);
  }

  /*
   * A style picked: where the panel covers the screen it closes, so the
   * host sees it; the change itself scrolls to the section once drawn
   * (`afterDraw`).
   */
  function stylePicked() {
    if (!window.matchMedia(PANEL_BESIDE).matches) setEditing(false);
  }

  /*
   * A section's fields out in the Content tab. Its section comes into view
   * only beside the panel: where the panel covers the screen, closing it
   * would hide the fields just opened.
   */
  const openFields = useCallback((id: string | null) => {
    setOpenSection(id);
    if (id && window.matchMedia(PANEL_BESIDE).matches) scrollToSection(id);
  }, []);

  /* The preview's Content button: the panel on Content, that section's fields out. */
  const editContent = useCallback(
    (id: string) => {
      setEditing(true);
      setTab("content");
      openFields(id);
      afterDraw.current.push({ run: () => scrollToCard(contentCardId(id)) });
      redraw();
    },
    [openFields, setEditing],
  );

  /* The preview's Design button: the panel on Design, that section's styles out. */
  const editDesign = useCallback(
    (id: string) => {
      setEditing(true);
      setTab("design");
      setOpenStyles(id);
      afterDraw.current.push({ run: () => scrollToCard(designCardId(id)) });
      redraw();
    },
    [setEditing],
  );

  /* Kept the same between renders, so the preview skips the ones that change nothing it draws. */
  const edit = useMemo(
    () =>
      editing
        ? {
            design: { label: t("editDesign"), onEdit: editDesign },
            content: { label: t("editContent"), onEdit: editContent },
          }
        : undefined,
    [editing, t, editDesign, editContent],
  );
  const testReply = useCallback(
    () => showToast(t("testReply")),
    [showToast, t],
  );

  return (
    <DraftDateContext value={draft ? setDate : null}>
      <PhotosContext value={photos}>
        <EditorFrame
          backTo={saving ? eventPath(saving.eventId) : backTo}
          backLabel={saving ? undefined : backLabel}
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
                  onSave: save,
                  label: tCreate("continue"),
                }
              : { kind: "save", dirty: dirty && !sending, onSave: save }
          }
          toast={toast}
        >
          {/*
           * The envelope's ground (the palette's `ground`), the same as under
           * the guest page's envelope. It spans the whole area, under the panel too, so a
           * closing panel never drags the page behind it into view.
           */}
          <div
            style={
              design
                ? {
                    ...modularVars(design.palette, design.fontPair),
                    ...envelopeGround(design.palette),
                  }
                : undefined
            }
            className={`relative h-full ${design ? "bg-(--env-ground)" : ""}`}
          >
            {/*
             * With the panel open above the breakpoint, the invitation gives up
             * the panel's width, so the panel opens beside it rather than over
             * it — same duration and easing as the panel.
             */}
            <div
              data-panel={editing ? "true" : undefined}
              className="relative h-full transition-[margin] duration-[620ms] ease-[cubic-bezier(0.22,1,0.36,1)] invite:data-[panel=true]:mr-invite-panel"
            >
              {/* A state id that names nothing leaves the ground empty rather than failing the page. */}
              {design ? (
                /* The guest page's words in the invitation's language, not the host's. */
                <NextIntlClientProvider
                  locale={language}
                  messages={guestMessages}
                >
                  <ModularInvitation
                    design={design}
                    basics={basics}
                    language={language}
                    framed
                    edit={edit}
                    onRsvp={testReply}
                    questions={asked}
                  />
                </NextIntlClientProvider>
              ) : null}
            </div>
            <ModularEditPanel
              open={editing}
              onClose={() => setEditing(false)}
              tab={tab}
              library={library}
              state={state}
              basics={basics}
              openSection={openSection}
              onOpenSection={openFields}
              showErrors={showErrors}
              templateId={template}
              language={language}
              onLanguage={switchLanguage}
              onChange={change}
              onTemplate={pickTemplate}
              moreTemplates={moreTemplates}
              top={
                typeChoice
                  ? {
                      node: (
                        <TypePicker
                          choice={typeChoice}
                          current={template}
                          moreTemplates={moreTemplates}
                          onPick={(id, kind) =>
                            kind === "modular" ? pickTemplate(id) : leaveTo(id)
                          }
                        />
                      ),
                      templates: true,
                    }
                  : undefined
              }
              openStyles={openStyles}
              onOpenStyles={openStylesOf}
              onStylePicked={stylePicked}
              questions={questions}
              onQuestions={changeQuestions}
            />
          </div>
        </EditorFrame>
        {dialog}
        {askedTemplate ? (
          <StartAgainDialog
            name={
              library.templates.find(({ id }) => id === askedTemplate)?.name ??
              ""
            }
            onKeep={() => setAskedTemplate(null)}
            onStart={() => startFrom(askedTemplate)}
          />
        ) : null}
        {/* A template's preview, in development: save it as a draft for the `template` skill. */}
        {saving || draft ? null : (
          <FinalizeButton
            state={state}
            from={template}
            language={language}
            onDone={showToast}
          />
        )}
      </PhotosContext>
    </DraftDateContext>
  );
}

/**
 * Where a modular invitation starts after a switch: its own unsaved work (photos as
 * fresh URLs), moved to this template if another was picked; else the
 * start as given.
 */
function carriedState(
  mine: CarriedCard | undefined,
  templateId: string,
  initial: ModularState,
  library: ModularLibrary,
  /** The language `initial` is in. */
  from: Language,
  /** The invitation's language as the other editor left it. */
  language: Language,
): { state: ModularState; photos?: Map<string, Blob> } {
  const find = (id: string) =>
    library.templates.find((candidate) => candidate.id === id);
  const to = find(templateId);
  const fresh = to
    ? switchModularLanguage(initial, to, library, from, language)
    : initial;
  if (mine?.card.kind !== "modular") return { state: fresh };
  const { card, photos } = restoreCard(mine);
  if (card.kind !== "modular") return { state: fresh };
  const { palette, fontPair, pattern, corners, envelope, sections, values } =
    card;
  let state: ModularState = {
    palette,
    fontPair,
    pattern,
    corners,
    envelope,
    sections,
    values,
  };
  const own = find(mine.templateId);
  if (own) {
    state = switchModularLanguage(state, own, library, mine.language, language);
  }
  if (mine.templateId !== templateId) {
    if (to) {
      state = applyTemplate(state, own, to, library, language);
    }
  }
  return { state, photos };
}
