import type { CSSProperties, ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { GalleryEntry } from "@/lib/gallery";
import { PACKAGES } from "@/lib/packages";
import {
  BADGE,
  FRAMED,
  PICTURE,
  PREVIEW_BOX,
  SWATCH_BAND,
  SWATCH_STRIP,
} from "./styles";
import { WhenVisible } from "./WhenVisible";

/**
 * One template in the gallery: its invitation drawn small (once it scrolls
 * near), the price on its corner, its colours along the foot on hover, the
 * name under it. The whole card opens
 * it in the editor.
 */
export function GalleryCard({
  entry,
  preview,
}: {
  entry: GalleryEntry;
  /** The invitation, drawn at the card's size (`ModularCover`, `SimpleCard`). */
  preview: ReactNode;
}) {
  const t = useTranslations("Gallery");
  const tPackages = useTranslations("Packages");

  return (
    <Link
      href={`/templates/${entry.id}`}
      className="group flex flex-col gap-2.5"
    >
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
        <span aria-hidden="true" className={SWATCH_STRIP}>
          {entry.swatches.map((color, index) => (
            <span
              key={index}
              style={{ "--swatch": color } as CSSProperties}
              className={SWATCH_BAND}
            />
          ))}
        </span>
      </span>
      <span className="row-face text-neutral-900 group-hover:text-accent-800">
        {entry.name}
        <span className="muted-text"> · {t(`types.${entry.type}`)}</span>
      </span>
    </Link>
  );
}
