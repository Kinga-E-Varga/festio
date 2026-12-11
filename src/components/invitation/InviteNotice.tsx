import type { ReactNode } from "react";
import type { NoticeLook } from "./notice-look";

/**
 * A guest page that stands in for the invitation (the password, a cancelled
 * event): one box on the invitation's own ground, in its palette, fonts and
 * corners (`NoticeLook`). Nothing of the invitation's text is drawn.
 */
export function InviteNotice({
  look,
  children,
}: {
  look: NoticeLook;
  children: ReactNode;
}) {
  return (
    <main
      style={look.page.style}
      className={`${look.page.className} flex min-h-dvh items-center justify-center p-4`}
    >
      <div
        className={`${look.box} flex w-full max-w-[420px] flex-col gap-6 px-6 py-10 invite:px-10`}
      >
        {children}
      </div>
    </main>
  );
}
