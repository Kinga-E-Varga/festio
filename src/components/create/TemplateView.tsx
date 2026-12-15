"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Toast, useToast } from "@/components/dashboard/Toast";
import { Invitation } from "@/components/invitation/Invitation";
import { ModularInvitation } from "@/components/modular/ModularInvitation";
import type { Language } from "@/lib/language";
import type { Question } from "@/db/schemas/event";
import type { InvitationTemplate, TemplateValues } from "@/types/invitation";
import type { InvitationBasics, ModularDesign } from "@/types/modular";

type TemplateViewProps = { questions: Question[] } & (
  | {
      kind: "simple";
      template: InvitationTemplate;
      values: TemplateValues;
      /** The card, drawn on the server. */
      children: ReactNode;
    }
  | {
      kind: "modular";
      design: ModularDesign;
      basics: InvitationBasics;
      language: Language;
    }
);

/**
 * A template as a guest would see it, envelope and all, with its sample
 * words. The reply form works, but a reply only shows the editor's test
 * toast: there is no event to send it to.
 */
export function TemplateView(props: TemplateViewProps) {
  const t = useTranslations("HostEditor");
  const toast = useToast();
  const testReply = () => toast.show(t("testReply"));

  return (
    <>
      {props.kind === "simple" ? (
        <Invitation
          template={props.template}
          values={props.values}
          questions={props.questions}
          onSubmit={async () => {
            testReply();
            return { success: true, data: undefined };
          }}
        >
          {props.children}
        </Invitation>
      ) : (
        <main className="h-dvh">
          <ModularInvitation
            design={props.design}
            basics={props.basics}
            language={props.language}
            questions={props.questions}
            onRsvp={testReply}
          />
        </main>
      )}
      <Toast message={toast.message} tone={toast.tone} />
    </>
  );
}
