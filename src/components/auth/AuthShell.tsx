import type { ReactNode } from "react";
import { CARD_FRAME, ERROR, LOCKUP } from "@/components/dashboard/styles";
import { Link } from "@/i18n/navigation";

/** The sign-in pages' frame: the logo over one card on the page's ground. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-12">
      <Link href="/" aria-label="Festio">
        <span aria-hidden="true" className={`h-btn bg-primary-800 ${LOCKUP}`} />
      </Link>
      <div className={`w-full max-w-[400px] p-6 sm:p-8 ${CARD_FRAME}`}>
        {children}
      </div>
    </main>
  );
}

/** The card's title; below it the card's padding, or less when `compact` (a line follows, not a form). */
export function AuthTitle({
  children,
  compact = false,
}: {
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <h1
      className={`${compact ? "mb-3 sm:mb-5" : "mb-6 sm:mb-8"} text-center page-title`}
    >
      {children}
    </h1>
  );
}

/** A field of the cards' forms: its label, the input, then its error. */
export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="label-caps">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className={ERROR}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
