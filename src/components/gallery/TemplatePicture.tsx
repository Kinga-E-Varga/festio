import type { CSSProperties, ReactNode } from "react";
import { cardVars, FRAMED, PICTURE, PREVIEW_BOX } from "./styles";

/**
 * A template's picture (`galleryPicture`) in a frame `width` wide, at the
 * gallery card's shape: Create's invitation step and draft rows.
 */
export function TemplatePicture({
  width,
  children,
}: {
  width: number;
  children: ReactNode;
}) {
  return (
    <span
      style={cardVars(width) as CSSProperties}
      className={`${PICTURE} ${FRAMED} shrink-0`}
    >
      <span className={PREVIEW_BOX}>{children}</span>
    </span>
  );
}
