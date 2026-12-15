"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { BOX_PAD, LINK_TEXT, PAGE_BOX } from "@/components/dashboard/styles";
import { RollPanel } from "@/components/editor/RollPanel";
import { Icon } from "@/components/icons";
import { STEP_FADE, STEP_LATER, STEP_MARK, STEP_MARK_TONE } from "./styles";

export type StepState = "done" | "open" | "later";

/**
 * One step of Create: done, its answer in a line and Change; open, its
 * fields; still to come, greyed with a line on what comes there. The fields
 * and the answer roll out and back (`RollPanel`), the box's colours fade.
 * Whatever is under the title starts `--box-gap` below it, in every state;
 * a done step's Change sits under its answer, at the left.
 */
export function StepRow({
  number,
  title,
  state,
  summary,
  onChange,
  later,
  children,
}: {
  number: number;
  title: string;
  state: StepState;
  /** Done: the answer. */
  summary?: ReactNode;
  /** Done: reopens the step. Left out where the answer brings its own buttons. */
  onChange?: () => void;
  /** Still to come: what comes there. Step 1 is never still to come. */
  later?: string;
  /** Open: the step's fields and Continue. */
  children?: ReactNode;
}) {
  const t = useTranslations("Create");

  return (
    <li
      aria-current={state === "open" ? "step" : undefined}
      className={`${STEP_FADE} ${state === "later" ? `${STEP_LATER} ${BOX_PAD}` : PAGE_BOX}`}
    >
      <div className="flex items-start">
        <span className={`${STEP_MARK} ${STEP_MARK_TONE[state]}`}>
          {state === "done" ? (
            <Icon name="check" className="size-[1.15em]" strokeWidth={2.5} />
          ) : (
            `${number}.`
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <h2
            className={
              state === "later" ? "card-face text-neutral-700" : "card-title"
            }
          >
            {title}
          </h2>
          <RollPanel id={`step-${number}-answer`} open={state === "done"} lazy>
            <div className="overflow-hidden">
              <div className="flex flex-col items-start gap-(--box-gap) pt-(--box-gap) body-text">
                {summary}
                {onChange ? (
                  <button
                    type="button"
                    onClick={onChange}
                    className={LINK_TEXT}
                  >
                    {t("change")}
                  </button>
                ) : null}
              </div>
            </div>
          </RollPanel>
          {state === "later" && later ? (
            <p className="pt-(--box-gap) muted-text">{later}</p>
          ) : null}
        </div>
      </div>
      <RollPanel id={`step-${number}-fields`} open={state === "open"} lazy>
        <div className="overflow-hidden">
          <div className="px-7 pt-(--box-gap)">{children}</div>
        </div>
      </RollPanel>
    </li>
  );
}
