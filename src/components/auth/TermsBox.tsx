import type { ComponentProps, ReactNode } from "react";
import { Checkbox } from "@/components/dashboard/event-editor/Checkbox";

/** A Terms tick and its words: sign-up, a new Google account's step, Create's Checkout. */
export function TermsBox({
  children,
  ...input
}: ComponentProps<"input"> & { children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-[9px] meta-text">
      <Checkbox
        {...input}
        look={{
          box: "border-neutral-600 bg-neutral-50 checked:border-accent-800 checked:bg-accent-800",
          tick: "text-neutral-50",
        }}
      />
      <span>{children}</span>
    </label>
  );
}
