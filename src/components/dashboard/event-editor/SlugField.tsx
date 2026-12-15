"use client";

import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { CopyButton } from "@/components/dashboard/CopyButton";
import { INSET_INPUT } from "@/components/dashboard/event-editor/styles";
import { Icon } from "@/components/icons";
import { BASE_DOMAIN } from "@/lib/domain";
import { SLUG_MAX } from "@/lib/slug";

/**
 * The invitation's address: the typed part with the domain after it, free
 * links to pick while the typed one can't be had, and the whole address it
 * makes, live. Event settings and Create's details step.
 */
export function SlugField({
  input,
  options,
  onPick,
  link,
  copyLabel,
}: {
  /** The text input's own props: id, value and change, or a form's `register`. */
  input: ComponentProps<"input">;
  /** Free links to offer instead (`useSlugCheck`). */
  options: string[];
  onPick: (slug: string) => void;
  /** The whole address, without `https://`. */
  link: string;
  /** Given, the address gets a copy button: an event that exists. */
  copyLabel?: string;
}) {
  const t = useTranslations("EventEditor");

  return (
    <>
      <div className="flex h-input items-stretch rounded-ui border border-neutral-400 bg-neutral-50 transition-colors hover:border-neutral-600 has-[:focus]:border-neutral-500">
        <input
          type="text"
          maxLength={SLUG_MAX}
          {...input}
          className={INSET_INPUT}
        />
        <span className="grid place-items-center bg-neutral-200 px-3 row-text whitespace-nowrap">
          .{BASE_DOMAIN}
        </span>
      </div>
      {options.length > 0 ? (
        <p className="flex flex-wrap items-center gap-1.5 hint-text">
          {t("slugFree")}
          {options.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onPick(option)}
              className="rounded-ui border border-accent-700 bg-neutral-50 px-2 py-0.5 font-medium text-accent-700 transition-colors hover:bg-accent-200"
            >
              {option}
            </button>
          ))}
        </p>
      ) : null}
      <span className="flex h-input items-center gap-[9px] rounded-ui border border-neutral-400 bg-neutral-50 px-3 field-text">
        <Icon name="link" className="size-4 shrink-0 text-neutral-700" />
        <span className="flex-1 truncate">{link}</span>
        {copyLabel ? (
          <CopyButton value={`https://${link}`} label={copyLabel} />
        ) : null}
      </span>
    </>
  );
}
