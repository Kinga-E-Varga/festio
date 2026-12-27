import { useLocale, useTranslations } from "next-intl";
import { templateFacts } from "@/components/create/template-facts";
import type { Language } from "@/lib/language";
import {
  ChooseThing,
  InviteThing,
  MakeThing,
  PrintedPlanThing,
  QuestionThing,
  SeatingThing,
  SHOWN_MODULAR,
  SHOWN_SIMPLE,
  TrackThing,
} from "./AboutThings";
import { HERO_NEXT } from "./Hero";
import { MoreLink } from "./MoreLink";
import { StepPicture } from "./StepPicture";
import { StepSwipe } from "./StepSwipe";
import {
  FIRST_TITLE,
  STEP_HEAD,
  STEP_NUMBER,
  STEP,
  STEP_ROW,
  STEP_TRAIL,
  STEP_TRAIL_LINE,
  STEP_WORDS,
} from "./styles";

/** The templates the steps show: fanned out to choose from. */
const SHOWN = ["coastal-fun", "olive-garden", "wolf-dance"];

/**
 * About Festio, the first part after the hero, where Learn more lands: its
 * title on two lines, centred ("From first idea" / "to final guest list"),
 * then the host's way through Festio as numbered steps, one row each, a
 * name and one line beside a picture (`AboutThings`), the picture swapping
 * sides row by row on a wide screen, a dashed trail leading from each
 * picture to the next (`StepTrail`); on a narrow one a step at a time,
 * swiped sideways, the picture on top, the Templates carousel's arrows and
 * dots under it (`StepSwipe`). Each step's Learn more leads to the
 * Features page, for the details. Nothing moves by itself.
 */
export function AboutFestio() {
  const t = useTranslations("Landing.about");
  const tLanding = useTranslations("Landing");
  const language = useLocale() as Language;

  const { pictures } = templateFacts(language);

  const steps = [
    {
      key: "choose",
      thing: <ChooseThing pictures={SHOWN.map((id) => pictures[id])} />,
    },
    {
      key: "customise",
      thing: <MakeThing modular={pictures[SHOWN_MODULAR]} />,
    },
    { key: "form", thing: <QuestionThing /> },
    {
      key: "send",
      thing: (
        <InviteThing
          modular={pictures[SHOWN_MODULAR]}
          simple={pictures[SHOWN_SIMPLE]}
        />
      ),
    },
    { key: "replies", thing: <TrackThing /> },
    { key: "seat", thing: <SeatingThing /> },
    { key: "print", thing: <PrintedPlanThing /> },
  ] as const;

  return (
    <section
      id={HERO_NEXT}
      aria-labelledby="about-title"
      className="scroll-mt-topbar px-6 pb-section"
    >
      <div className="mx-auto max-w-[1100px]">
        <h2 id="about-title" className={FIRST_TITLE}>
          <span className="block">{t("titleStart")}</span>{" "}
          <span className="block">{t("titleEnd")}</span>
        </h2>
        <StepSwipe
          labels={{
            previous: t("previous"),
            next: t("next"),
            show: steps.map((_, i) => t("show", { n: i + 1 })),
          }}
        >
          {steps.map(({ key, thing }, i) => (
            <li key={key} className={STEP}>
              <div className={STEP_ROW}>
                <div className={`${STEP_WORDS} ${i % 2 ? "" : "lg:order-2"}`}>
                  <div className={STEP_HEAD}>
                    <span aria-hidden="true" className={STEP_NUMBER}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="text-primary-800 landing-item">
                      {t(`${key}.name`)}
                    </h3>
                  </div>
                  <p className="mt-2 landing-text">{t(`${key}.text`)}</p>
                  <MoreLink href="/features" className="mt-4">
                    {tLanding("more")}
                  </MoreLink>
                </div>
                <StepPicture>{thing}</StepPicture>
              </div>
              {i < steps.length - 1 ? (
                <StepTrail fromLeft={i % 2 === 0} />
              ) : null}
            </li>
          ))}
        </StepSwipe>
      </div>
    </section>
  );
}

/**
 * The dashed trail from one step's picture to the next, in the gap between
 * them. From `lg` an S-curve from the centre of one half to the centre of the
 * other (`fromLeft`: the picture it leaves is on the left), stretched to the
 * box with its stroke kept at one width. None below `lg`, where the steps
 * are slides.
 */
function StepTrail({ fromLeft }: { fromLeft: boolean }) {
  const [start, end] = fromLeft ? [0, 1000] : [1000, 0];

  return (
    <div aria-hidden="true">
      <div className={STEP_TRAIL}>
        <svg
          viewBox="0 0 1000 100"
          preserveAspectRatio="none"
          className="block size-full overflow-visible"
        >
          <path
            d={`M${start} 0 C${start} 66, ${end} 34, ${end} 100`}
            vectorEffect="non-scaling-stroke"
            className={STEP_TRAIL_LINE}
          />
        </svg>
      </div>
    </div>
  );
}
