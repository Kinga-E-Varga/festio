import type { ReactNode } from "react";

/** Some of a page's settings that go together, under their title and an optional hint. */
export function FieldGroup({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="flex flex-col">
      <legend className="mb-1.5 editor-heading">{title}</legend>
      {hint ? <p className="hint-text">{hint}</p> : null}
      {children}
    </fieldset>
  );
}
