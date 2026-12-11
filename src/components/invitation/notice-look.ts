import type { CSSProperties } from "react";
import { inviteTheme } from "@/lib/invitation";
import type { InvitationTemplate } from "@/types/invitation";
import {
  BOXED_INPUT,
  REPLY_LABEL,
  REPLY_LINE,
  REPLY_NOTE,
  REPLY_TITLE,
  SOLID,
  WARNING,
} from "./styles";

/** The classes of a notice's words and its password form. */
export interface NoticeSkin {
  title: string;
  note: string;
  line: string;
  label: string;
  input: string;
  submit: string;
  warning: string;
}

/**
 * How a page standing in for the invitation (the password, a cancelled
 * event) looks: the page's vars, faces and ground, the box's fill and
 * corners, and the skin. Plain strings and a style only, so a server page
 * can build it and hand it over; none of the invitation's words.
 */
export interface NoticeLook {
  page: { className: string; style: CSSProperties };
  box: string;
  skin: NoticeSkin;
}

/** A simple template's: its own ground, the box in `--c1`, the reply panel's text styles. */
export function simpleNoticeLook(template: InvitationTemplate): NoticeLook {
  return {
    page: inviteTheme(template),
    box: "bg-[var(--c1)] shadow-sm",
    skin: {
      title: REPLY_TITLE,
      note: REPLY_NOTE,
      line: REPLY_LINE,
      label: REPLY_LABEL,
      input: BOXED_INPUT,
      submit: SOLID,
      warning: WARNING,
    },
  };
}
