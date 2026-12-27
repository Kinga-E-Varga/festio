import type { CSSProperties, ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { GalleryEntry } from "@/lib/gallery";
import { PACKAGES } from "@/lib/packages";
import { CardLink } from "./CardLink";
import {
  BADGE,
  FRAMED,
  PICTURE,
  PREVIEW_BOX,
  SWATCH_OVER,
  SWATCH_UNDER,
} from "./styles";
import { WhenVisible } from "./WhenVisible";

/**
 * One template in the gallery: its invitation drawn small (once it scrolls
 * near), the price on its corner, its colours along the foot on hover, the
 * name under it. The whole card opens its template page (`CardLink`).
 */
export function GalleryCard({
  entry,
  preview,
}: {
  entry: GalleryEntry;
  /** The invitation, drawn at the card's size (`ModularCover`, `SimpleCard`). */
  preview: ReactNode;
}) {
  const tPackages = useTranslations("Packages");
  const swatches = {
    "--swatches": swatchBands(entry.swatches),
  } as CSSProperties;

  return (
    <CardLink id={entry.id} className="group flex flex-col gap-2.5">
      <span className={`${PICTURE} ${FRAMED}`}>
        <span className={PREVIEW_BOX}>
          <WhenVisible
            placeholder={
              <span
                aria-hidden="true"
                className="block size-full animate-pulse bg-neutral-200"
              />
            }
          >
            {preview}
          </WhenVisible>
        </span>
        <span className={BADGE}>
          {tPackages("price", { amount: PACKAGES[entry.package].price })}
        </span>
        <span aria-hidden="true" style={swatches} className={SWATCH_OVER} />
      </span>
      <span aria-hidden="true" style={swatches} className={SWATCH_UNDER} />
      <span className="row-face text-neutral-900 group-hover:text-accent-800">
        {entry.name}
        <span className="muted-text">
          {" "}
          · {tPackages(`${entry.package}.name`)}
        </span>
      </span>
    </CardLink>
  );
}

/**
 * The colours as equal bands of one gradient with hard stops. One element,
 * so no seams: six side by side, each a fraction of a pixel wide, showed hairlines.
 */
function swatchBands(colors: readonly string[]) {
  const width = 100 / colors.length;
  const stops = colors.map(
    (color, index) => `${color} ${index * width}% ${(index + 1) * width}%`,
  );
  return `linear-gradient(to right, ${stops.join(", ")})`;
}
