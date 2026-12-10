"use client";

import { Select } from "@/components/dashboard/event-editor/Select";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { ERROR, SOFT_ACTION, INPUT } from "@/components/dashboard/styles";
import { PanelSwitch } from "@/components/invitation/PanelSwitch";
import { localized, type Language } from "@/lib/language";
import { imageSrc } from "@/modular/content";
import type { ChoiceField, ItemField, ToggleField } from "@/types/modular";
import { Icon } from "@/components/icons";
import { PhotoError } from "@/lib/shrink-photo";
import { SampleUploadError } from "../finalize/sample-photo";
import { usePhotos, type Photos } from "./photos";
import { PHOTO_CHOICE, REMOVE_CORNER } from "./styles";
import { ColorWell } from "./ColorWell";
import { DrawingPicker } from "./DrawingPicker";
import { IconPicker } from "./IconPicker";

export interface FieldInputProps {
  /** The element id: what Save focuses. */
  id: string;
  field: ItemField | ToggleField | ChoiceField;
  value: string | boolean;
  /** Save was tried: an empty required field shows its error without a blur. */
  showErrors: boolean;
  /**
   * A phone field's warning drawn elsewhere, once for a whole list: the
   * field points to it instead of drawing its own.
   */
  hintId?: string;
  onChange: (value: string | boolean) => void;
}

/**
 * One field in the Content tab, labelled in the host's language. A required
 * field left empty says so under it once the host has left it — or once
 * Save was tried — and stops as soon as it has a value.
 */
export function FieldInput({
  id,
  field,
  value,
  showErrors,
  hintId,
  onChange,
}: FieldInputProps) {
  const t = useTranslations("ContentTab");
  const host = useLocale() as Language;
  const [left, setLeft] = useState(false);
  const label = localized(field.label, host);

  if (field.type === "toggle") {
    return (
      <PanelSwitch
        id={id}
        label={label}
        checked={value !== false}
        onChange={onChange}
      />
    );
  }

  const full = typeof value === "string" ? value : "";
  /* `lines` reaching here edits its first line alone; the rest are kept. */
  const rest = field.type === "lines" ? full.split("\n").slice(1) : [];
  const current = field.type === "lines" ? full.split("\n")[0] : full;

  if (field.type === "choice") {
    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="label-caps">
          {label}
        </label>
        <Select
          id={id}
          value={current}
          onChange={(event) => onChange(event.target.value)}
        >
          {field.options.map((option) => (
            <option key={option.id} value={option.id}>
              {localized(option.label, host)}
            </option>
          ))}
        </Select>
      </div>
    );
  }
  const required = field.required === true;
  const invalid = required && !current.trim() && (left || showErrors);
  const errorId = `${id}-error`;
  const publicHint =
    field.type === "phone" || field.type === "email"
      ? (hintId ?? `${id}-hint`)
      : null;
  const describedBy =
    [invalid ? errorId : null, publicHint].filter(Boolean).join(" ") ||
    undefined;
  const shared = {
    id,
    value: current,
    maxLength: field.maxLength,
    "aria-required": required || undefined,
    "aria-invalid": invalid || undefined,
    "aria-describedby": describedBy,
    /* Back in the field, the host is typing again: no error until they leave. */
    onFocus: () => setLeft(false),
    onBlur: () => setLeft(true),
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} id={`${id}-label`} className="label-caps">
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {field.type === "longText" ? (
        <textarea
          {...shared}
          /* A long text (Story's, 1200 characters) gets room to read back; a note, three lines. */
          rows={field.maxLength > 600 ? 10 : 3}
          onChange={(event) => onChange(event.target.value)}
          className={`${INPUT} resize-none`}
        />
      ) : field.type === "image" ? (
        <ImageField id={id} value={current} onChange={onChange} />
      ) : field.type === "icon" ? (
        <IconPicker
          labelId={`${id}-label`}
          value={current}
          none={!field.always}
          onPick={onChange}
        />
      ) : field.type === "drawing" ? (
        <DrawingPicker
          labelId={`${id}-label`}
          value={current}
          onPick={onChange}
        />
      ) : field.type === "color" ? (
        <ColorWell id={id} value={current} withHex onChange={onChange} />
      ) : (
        <input
          {...shared}
          type={
            field.type === "time" || field.type === "date"
              ? field.type
              : field.type === "phone"
                ? "tel"
                : field.type === "email"
                  ? "email"
                  : "text"
          }
          autoComplete={
            field.type === "phone" || field.type === "email" ? "off" : undefined
          }
          onChange={(event) =>
            onChange([event.target.value, ...rest].join("\n"))
          }
          className={INPUT}
        />
      )}
      {invalid ? (
        <p id={errorId} className={ERROR}>
          {t("required")}
        </p>
      ) : null}
      {publicHint && !hintId ? (
        <p id={publicHint} className="hint-text">
          {t("phoneHint")}
        </p>
      ) : null}
    </div>
  );
}

/* What went wrong with a pick, in words. */
function pickError(
  failure: unknown,
  t: ReturnType<typeof useTranslations<"ContentTab">>,
): string {
  if (failure instanceof PhotoError && failure.problem === "tooLarge") {
    return t("photoTooLarge");
  }
  /* The dev preview's sample upload says what went wrong in its own words. */
  if (failure instanceof SampleUploadError) return failure.message;
  return t("photoUnreadable");
}

/**
 * The current photo and Upload photo, on whenever the editor gives
 * `usePhotos`: a picked file becomes the field's value (a host's stays in
 * the browser until Save). Under it the error of a pick, if any, then
 * "Photos to choose from" to switch between them.
 */
function ImageField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useTranslations("ContentTab");
  const photos = usePhotos();
  const picker = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /* The field's photo when it opened (a sample, say), so it can come back after a try. */
  const [first] = useState(value);
  const src = imageSrc(value);
  const choices = photoChoices(value, first, photos);

  async function pick(photo: File | undefined) {
    if (!photo || !photos) return;
    setSending(true);
    setError(null);
    try {
      onChange(await photos.add(photo));
    } catch (failure) {
      setError(pickError(failure, t));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <div className="relative h-16 w-24 shrink-0 overflow-hidden border border-neutral-400 bg-neutral-300">
          {src ? (
            <Image
              src={src}
              alt=""
              fill
              sizes="96px"
              className="object-cover"
            />
          ) : null}
        </div>
        <div className="flex flex-col gap-1">
          <button
            id={id}
            type="button"
            disabled={!photos || sending}
            aria-describedby={error ? `${id}-photo-error` : undefined}
            onClick={() => picker.current?.click()}
            className={`${SOFT_ACTION} self-start`}
          >
            {t("uploadPhoto")}
          </button>
          <input
            ref={picker}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              void pick(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>
      </div>
      {error ? (
        <p id={`${id}-photo-error`} role="alert" className={ERROR}>
          {error}
        </p>
      ) : null}
      {photos && choices.length > 1 ? (
        <PhotoRow
          id={id}
          value={value}
          photos={photos}
          choices={choices}
          onPick={(picked) => {
            setError(null);
            onChange(picked);
          }}
        />
      ) : null}
    </div>
  );
}

/**
 * What the field's row offers: its own photo now and when it opened, then
 * every photo the host uploaded (saved or tried). Other fields' samples stay out.
 */
function photoChoices(
  value: string,
  first: string,
  photos: Photos | null,
): Photos["mine"] {
  const own = [...new Set([value, first])]
    .filter((photo) => imageSrc(photo))
    .filter((photo) => !photos?.mine.some((mine) => mine.value === photo))
    .map((photo) => ({ value: photo, removable: false }));
  return [...own, ...(photos?.mine ?? [])];
}

/** The photo row: one button per photo, the field's own pressed; × on those nothing uses. */
function PhotoRow({
  id,
  value,
  photos,
  onPick,
  choices,
}: {
  id: string;
  value: string;
  photos: Photos;
  onPick: (value: string) => void;
  choices: Photos["mine"];
}) {
  const t = useTranslations("ContentTab");
  const labelId = `${id}-mine`;
  return (
    <div className="flex flex-col gap-1.5">
      <p id={labelId} className="label-caps">
        {t("photoChoices")}
      </p>
      <div
        role="group"
        aria-labelledby={labelId}
        className="flex flex-wrap gap-2.5 pt-1.5 pr-1.5"
      >
        {choices.map((photo, index) => (
          <span key={photo.value} className="relative">
            <button
              type="button"
              aria-pressed={photo.value === value}
              aria-label={t("photoN", { n: index + 1 })}
              onClick={() => onPick(photo.value)}
              className={PHOTO_CHOICE}
            >
              <Image
                src={imageSrc(photo.value) ?? ""}
                alt=""
                fill
                sizes="60px"
                className="object-cover"
              />
            </button>
            {photo.removable ? (
              <button
                type="button"
                aria-label={`${t("removePhoto")}: ${t("photoN", { n: index + 1 })}`}
                onClick={() => photos.remove(photo.value)}
                className={REMOVE_CORNER}
              >
                <Icon name="close" className="size-3" strokeWidth={2} />
              </button>
            ) : null}
          </span>
        ))}
      </div>
      {photos.onDevice ? (
        <p className="hint-text">{t("photoOnDevice")}</p>
      ) : null}
    </div>
  );
}
