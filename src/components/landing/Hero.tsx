import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { HeroWolves } from "./HeroWolves";
import { Icon } from "@/components/icons";
import { ACTION_PAIR, HERO_BUTTON, HERO_LINK } from "./styles";

/** The id of what follows the hero, where Learn more goes. */
export const HERO_NEXT = "more";

/** Festio's tagline: English in every language, a brand line like the name. */
const TAGLINE = "Plan · Invite · Celebrate";

/**
 * The landing page's first screen, on the app's ground with fine lines (`ground-lines`). Its top
 * room clears the big logo hanging from the bar (`.home-logo`), so the
 * tagline sits under the logo; then Create event and Learn more (down to
 * the page's next part), and the two wolves in pinks in the room left.
 */
export function Hero() {
  const t = useTranslations("Landing");
  const tMeta = useTranslations("Meta");

  return (
    /*
     * Measured in the big logo's height (`--hero-logo`, `globals.css`): its room on top (half a logo over it, more on a
     * tall screen (`--hero-lift`), the logo, two fifths of one under it), the tagline as wide as it. The drawing fills
     * the room left under the buttons.
     */
    <section className="flex min-h-[calc(100svh-var(--spacing-topbar))] flex-col items-center px-6 pt-[calc(var(--hero-logo)*1.9+var(--hero-lift))] pb-14 text-center">
      {/* The page's main heading, for search and screen readers, in the page's language: the tagline is English. */}
      <h1 className="sr-only">Festio: {tMeta("description")}</h1>
      {/*
       * Exactly as wide as the big logo: the line is about 15.9 letter sizes wide (measured: 13.4 of letters,
       * 25 × 0.1 of spacing), the logo 4.7423 of its heights (`festio-lockup.svg`), so 0.2983 of a logo. The spacing trails each letter; the negative margin
       * centres the line.
       */}
      <p
        lang="en"
        className="-mr-[0.1em] text-[calc(var(--hero-logo)*0.2983)] text-primary-800 tagline-caps"
      >
        {TAGLINE}
      </p>
      <div className={`mt-(--hero-art-gap) ${ACTION_PAIR}`}>
        <Link href="/create" className={HERO_BUTTON}>
          {t("start")}
        </Link>
        {/* Down to what follows the hero (`HERO_NEXT`, on the home page). */}
        <a href={`#${HERO_NEXT}`} className={HERO_LINK}>
          {t("more")}
          <Icon
            name="arrowRight"
            strokeWidth={1.75}
            className="size-4 rotate-90 transition-transform group-hover:translate-y-0.5"
          />
        </a>
      </div>
      <HeroWolves />
    </section>
  );
}
