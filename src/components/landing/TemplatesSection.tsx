import { useLocale, useTranslations } from "next-intl";
import { galleryPicture } from "@/components/gallery/galleryPicture";
import { TemplatePicture } from "@/components/gallery/TemplatePicture";
import { Link } from "@/i18n/navigation";
import type { Language } from "@/lib/language";
import { loadLibrary } from "@/modular";
import { galleryItems } from "@/templates/gallery";
import { HERO_BUTTON, SECTION_TITLE, TEMPLATE_WIDTH } from "./styles";
import { TemplateCarousel } from "./TemplateCarousel";

/**
 * Templates, after About Festio: every template in a carousel that loops
 * and turns by itself (`TemplateCarousel`), drawn as the gallery draws
 * them; the link to the gallery just over the carousel.
 */
export function TemplatesSection() {
  const t = useTranslations("Landing.templates");
  const language = useLocale() as Language;

  const slides = galleryItems(loadLibrary(), language).map(
    ({ entry, picture }) => ({
      id: entry.id,
      name: entry.name,
      picture: (
        <TemplatePicture width={TEMPLATE_WIDTH}>
          {galleryPicture(picture, language)}
        </TemplatePicture>
      ),
    }),
  );

  return (
    <section
      aria-labelledby="templates-title"
      className="overflow-hidden pb-section"
    >
      <h2 id="templates-title" className={`px-6 ${SECTION_TITLE}`}>
        <span className="block">{t("titleStart")}</span>{" "}
        <span className="block">{t("titleEnd")}</span>
      </h2>
      {/* Over the carousel, after the title's room: the way to every template. */}
      <div className="mt-under-title flex justify-center px-6">
        <Link href="/templates" className={HERO_BUTTON}>
          {t("all")}
        </Link>
      </div>
      <TemplateCarousel
        slides={slides}
        labels={{
          region: t("region"),
          previous: t("previous"),
          next: t("next"),
          show: slides.map(({ name }) => t("show", { name })),
        }}
      />
    </section>
  );
}
