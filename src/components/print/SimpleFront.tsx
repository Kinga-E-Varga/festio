import type { ReactNode } from "react";
import { inviteTheme } from "@/lib/invitation";
import type { InvitationTemplate } from "@/types/invitation";

/** A simple printable's front: the invitation's own card, in its colours and faces. `children` is the template's `Card`, sized by the caller. */
export function SimpleFront({
  template,
  className,
  children,
}: {
  template: InvitationTemplate;
  className: string;
  children: ReactNode;
}) {
  const theme = inviteTheme(template, { ground: false });
  return (
    <div
      inert
      style={theme.style}
      className={`${theme.className} ${className}`}
    >
      {children}
    </div>
  );
}
