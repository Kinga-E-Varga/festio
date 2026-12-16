"use client";

import { Invitation } from "@/components/invitation/Invitation";
import type { KeepsakeShown } from "@/components/invitation/KeepsakeView";
import { ModularInvitation } from "@/components/modular/ModularInvitation";
import { DirectPhotos } from "@/modular/Photo";
import type { Question } from "@/db/schemas/event";
import type { Language } from "@/lib/language";

/** Never called: the form is shown closed. */
async function noReply() {
  return { success: false as const, error: "closed" as const };
}

/** The kept invitation itself, its reply form closed: nothing can be sent. */
export function KeepsakeInvitation({
  language,
  questions,
  shown,
}: {
  language: Language;
  questions: Question[];
  shown: KeepsakeShown;
}) {
  if (shown.kind === "simple") {
    return (
      <Invitation
        template={shown.template}
        values={shown.values}
        questions={questions}
        repliesPaused
        onSubmit={noReply}
        envelope={shown.envelope}
        opening={shown.opening}
      >
        {shown.card}
      </Invitation>
    );
  }
  return (
    <main className="h-full">
      <DirectPhotos>
        <ModularInvitation
          design={shown.design}
          basics={shown.basics}
          language={language}
          questions={questions}
          repliesPaused
          onRsvp={noReply}
        />
      </DirectPhotos>
    </main>
  );
}
