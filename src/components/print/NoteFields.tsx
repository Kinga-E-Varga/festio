import { useTranslations } from "next-intl";
import { PanelSwitch, Switch } from "@/components/invitation/PanelSwitch";
import { FieldInput } from "@/components/modular/content/FieldInput";
import { AddButton, ItemHead } from "@/components/modular/content/ListFields";
import {
  CONCERTINA_NOTE_BODY_MAX,
  CONCERTINA_NOTE_TITLE_MAX,
  CONCERTINA_NOTES_MAX,
} from "@/db/limits";
import { noteTexts, type PaperContent, type PaperNote } from "@/lib/concertina";
import { removeAt, replaceAt } from "@/modular/fields";
import { LABELS } from "@/modular/labels";
import type { ItemField } from "@/types/modular";
import type { ConcertinaSettings } from "@/types/print";

/** A note's fields, named as the online ones. */
const FIELDS: (ItemField & { id: "title" | "body" })[] = [
  {
    id: "title",
    label: LABELS.title,
    type: "text",
    maxLength: CONCERTINA_NOTE_TITLE_MAX,
  },
  {
    id: "body",
    label: LABELS.text,
    type: "longText",
    maxLength: CONCERTINA_NOTE_BODY_MAX,
  },
];

/** The first notes, the dress code's and the gifts' to start with, can only be switched off. */
const NOTES_KEPT = 2;

/**
 * The card's own helpful notes, opening on the invitation's, drawn as the
 * Content tab's items: the host can rewrite each, switch it off (its words
 * kept), or add up to three; one past `NOTES_KEPT` can be removed. The
 * first can have the dress code's colours.
 */
export function NoteFields({
  settings,
  content,
  onTexts,
  onColors,
}: {
  settings: ConcertinaSettings;
  content: PaperContent;
  onTexts: (notes: PaperNote[]) => void;
  onColors: (on: boolean) => void;
}) {
  const t = useTranslations("ConcertinaPanel");
  const tContent = useTranslations("ContentTab");
  const notes = noteTexts(settings, content);
  const change = (index: number, part: Partial<PaperNote>) =>
    onTexts(replaceAt(notes, index, { ...notes[index], ...part }));
  return (
    <>
      {notes.map((note, index) => {
        const title = tContent("customNote", { n: index + 1 });
        const onOff = (
          <Switch
            size="sm"
            label={title}
            checked={!note.off}
            onChange={(on) => change(index, { off: !on })}
          />
        );
        return (
          <div key={index} className="flex flex-col gap-3">
            <ItemHead
              title={title}
              canRemove
              onRemove={() => onTexts(removeAt(notes, index))}
              toggle={onOff}
              end={index < NOTES_KEPT ? onOff : undefined}
            />
            {note.off ? null : (
              <div className="flex flex-col gap-3 px-3">
                {FIELDS.map((field) => (
                  <FieldInput
                    key={field.id}
                    id={`concertina-note-${index}-${field.id}`}
                    field={field}
                    value={note[field.id]}
                    showErrors={false}
                    onChange={(value) =>
                      change(index, { [field.id]: String(value) })
                    }
                  />
                ))}
                {index === 0 && content.swatches ? (
                  <PanelSwitch
                    id="concertina-note-colors"
                    label={t("noteColors")}
                    checked={settings.noteColors}
                    onChange={onColors}
                  />
                ) : null}
              </div>
            )}
          </div>
        );
      })}
      <AddButton
        label={tContent("addNote")}
        text={tContent("addNote")}
        disabled={notes.length >= CONCERTINA_NOTES_MAX}
        onAdd={() => onTexts([...notes, addedNote(notes, content)])}
      />
    </>
  );
}

/** What an added note starts as: the host's own from the invitation, once; else empty. */
function addedNote(notes: PaperNote[], { nextNote }: PaperContent): PaperNote {
  return nextNote && !notes.some(({ title }) => title === nextNote.title)
    ? nextNote
    : { title: "", body: "" };
}
