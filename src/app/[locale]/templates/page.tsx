import type { Metadata } from "next";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { GalleryCard } from "@/components/gallery/GalleryCard";
import { GalleryGrid } from "@/components/gallery/GalleryGrid";
import { galleryPicture } from "@/components/gallery/galleryPicture";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { PAGE_GUTTER } from "@/components/dashboard/styles";
import { loadHostSummary } from "@/db/reads/dashboard";
import { loadHostOrNull } from "@/db/reads/host";
import type { Language } from "@/lib/language";
import { loadLibrary } from "@/modular";
import { galleryItems } from "@/templates/gallery";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Meta");
  return { title: t("gallery") };
}

/**
 * The template gallery: every template, simple and modular, as a card to
 * open in the editor, with filters in the address. No sign-in. The bar on
 * top is the landing page's.
 */
export default async function GalleryPage() {
  const [t, language, host] = await Promise.all([
    getTranslations("Gallery"),
    getLocale() as Promise<Language>,
    loadHostOrNull(),
  ]);
  /* Signed out, the bar offers sign-in instead of the host's counts. */
  const summary = host ? await loadHostSummary() : null;
  const cards = galleryItems(loadLibrary(), language).map(
    ({ entry, picture }) => ({
      entry,
      card: (
        <GalleryCard
          entry={entry}
          preview={galleryPicture(picture, language)}
        />
      ),
    }),
  );

  return (
    <>
      <LandingHeader
        bar={summary?.bar ?? null}
        notices={summary?.notices ?? []}
      />
      <main className={`flex-1 py-10 ${PAGE_GUTTER}`}>
        <div className="flex w-full flex-col gap-6">
          <div className="flex flex-col items-center gap-2 text-center">
            <h1 className="page-title">{t("title")}</h1>
            <p className="body-text">{t("intro")}</p>
          </div>
          <Suspense>
            <GalleryGrid cards={cards} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
