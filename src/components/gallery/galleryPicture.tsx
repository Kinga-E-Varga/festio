import type { ReactNode } from "react";
import { fallbackValues, cardValues } from "@/lib/invitation";
import type { Language } from "@/lib/language";
import { DEFAULT_BASICS } from "@/modular/defaults";
import type { GalleryPicture } from "@/templates/gallery";
import { ModularCover, SimpleCard } from "./GalleryPreview";

/**
 * A template's picture, drawn on the server: a simple one's card with its
 * sample words, a modular one's cover. The gallery's cards and Create's
 * invitation step.
 */
export function galleryPicture(
  picture: GalleryPicture,
  language: Language,
): ReactNode {
  if (picture.kind === "modular") {
    return (
      <ModularCover
        design={picture.design}
        basics={DEFAULT_BASICS}
        language={language}
      />
    );
  }
  const { template, Card } = picture.module;
  return (
    <SimpleCard template={template}>
      <Card values={cardValues(fallbackValues(template, language), language)} />
    </SimpleCard>
  );
}
