import type { ReactNode } from "react";
import { galleryPicture } from "@/components/gallery/galleryPicture";
import type { Language } from "@/lib/language";
import { loadLibrary } from "@/modular";
import { galleryItems } from "@/templates/gallery";
import type { CreateTemplate } from "@/types/draft";

/**
 * What Create and Checkout may need of any template, as drafts are read
 * only in the browser: its facts and its small picture, drawn here on the
 * server.
 */
export function templateFacts(language: Language): {
  templates: Record<string, CreateTemplate>;
  pictures: Record<string, ReactNode>;
} {
  const templates: Record<string, CreateTemplate> = {};
  const pictures: Record<string, ReactNode> = {};
  for (const { entry, picture } of galleryItems(loadLibrary(), language)) {
    const { id, name, type, eventTypes } = entry;
    templates[id] = { id, name, type, eventTypes, package: entry.package };
    pictures[id] = galleryPicture(picture, language);
  }
  return { templates, pictures };
}
