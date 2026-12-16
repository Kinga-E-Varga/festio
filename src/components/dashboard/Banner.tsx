import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import {
  BANNER_TITLE,
  INFO_SOFT,
  WARNING_SOFT,
} from "@/components/dashboard/styles";
import type { IconName } from "@/types/dashboard";

/**
 * A banner's colours: a warning, a plain fact (info), or a fact standing on
 * the page itself, outside the boxes, with an edge (as the print panel's).
 */
const TONES = {
  warning: WARNING_SOFT,
  info: INFO_SOFT,
  infoEdged: `border border-info-600 ${INFO_SOFT}`,
};

interface BannerProps {
  icon: IconName;
  /** In the title style; alone, it is the whole banner. */
  title?: ReactNode;
  /** The lighter text under the title. */
  children?: ReactNode;
  tone?: keyof typeof TONES;
  /** Sits under the text, below the icon's row. */
  footer?: ReactNode;
  /** Its place: the space around it. */
  className?: string;
}

/**
 * A banner's inside: the icon, then a title, lighter text under it, or both.
 * In its own box (`Banner`), or inside another frame (a to-do's link).
 * Spans only, so it may sit inside a line of text or a link.
 */
export function BannerText({
  icon,
  title,
  children,
  iconClassName = "",
  className = "",
}: {
  icon: IconName;
  /** In the title style; alone, it is the whole text. */
  title?: ReactNode;
  /** The lighter text under the title. */
  children?: ReactNode;
  /** The icon's own colour, where it isn't the words'. */
  iconClassName?: string;
  /** The words' frame: their width, their colour. */
  className?: string;
}) {
  return (
    <>
      <Icon
        name={icon}
        strokeWidth={2}
        className={`size-[18px] shrink-0 self-start ${iconClassName}`}
      />
      <span className={`block meta-face leading-[1.5] ${className}`}>
        {title ? (
          <span
            className={
              /* Over text, semibold; alone, medium. */
              children ? BANNER_TITLE : "block font-medium"
            }
          >
            {title}
          </span>
        ) : null}
        {children}
      </span>
    </>
  );
}

/** A message in its own box: `BannerText` in its tone's colours, an optional footer under the text. */
export function Banner({
  icon,
  title,
  children,
  tone = "warning",
  footer,
  className = "",
}: BannerProps) {
  return (
    <span
      className={`${className} grid grid-cols-[auto_1fr] items-start gap-x-3 rounded-ui px-[15px] py-2.5 ${TONES[tone]}`}
    >
      <BannerText icon={icon} title={title}>
        {children}
      </BannerText>
      {footer ? (
        <span className="col-start-2 block meta-face leading-[1.5]">
          {footer}
        </span>
      ) : null}
    </span>
  );
}
