import Image from "next/image";
import { DEFAULT_DATE_FORMAT } from "@/lib/invitation";
import { fonts } from "@/lib/fonts";
import type { LocalizedText } from "@/lib/language";
import type { InvitationTemplate, TemplateValues } from "@/types/invitation";
import pattern from "./pattern.svg";
import animalCoupleDance from "./animal-couple-dance.svg";

/*
 * What the host's edit form calls each slot, in the host's language. Several
 * slots share a label, so each is declared once here.
 */
const LABELS = {
  message: { en: "message", ro: "mesaj", hu: "üzenet" },
  openingLine: {
    en: "opening line",
    ro: "rândul de deschidere",
    hu: "nyitó sor",
  },
  name: { en: "name", ro: "nume", hu: "név" },
  date: { en: "date", ro: "dată", hu: "dátum" },
  boldText: { en: "bold text", ro: "text îngroșat", hu: "félkövér szöveg" },
  text: { en: "text", ro: "text", hu: "szöveg" },
} satisfies Record<string, LocalizedText>;

export const template: InvitationTemplate = {
  kind: "simple",
  id: "wolf-dance",
  name: "Wolf Dance",
  package: "free",
  eventTypes: ["wedding", "engagement"],
  styles: ["playful", "rustic"],
  colorFamilies: ["green", "brown"],
  scheme: "light",
  design: {
    width: 1080,
    height: 1532,
    minScale: 0.18,
    maxScale: 0.65,
    shadow: "light",
  },
  printSize: "A6 portrait — 105 × 148 mm, up to A5",

  /* The tinted face and the host's lines on it. See `TemplatePrint`. */
  print: {
    background: "color3",
    ink: "color1",
    edge: "color3",
  },

  /*
   * Roles are positional: 1 surface, 2 ink, 3 action, 4 on-action, 5 the
   * line under an input. The guest form reads these by number.
   */
  palette: {
    color1: "#473130",
    color2: "#adbd8f",
    color3: "#fefce5",
    color4: "#b5a58e",
    color5: "#788a5c",
    color6: "#d88e5f",
    color7: "#9cb17d",
    color8: null,
    color9: null,
    color10: null,
  },

  /* The prototype's Wolf Dance envelope; the seal is color5. */
  envelope: {
    paper: "#c7b59b",
    liner: "#715855",
    string: "liner",
    seal: "#788a5c",
    tag: "#fef4e5",
    shadow: "#676444",
  },

  fonts: {
    primary: fonts.notoSerif,
    secondary: fonts.kapakana,
  },

  edge: "wavy",

  background: {
    kind: "image",
    src: pattern.src,
    size: "400px",
    under: "color3",
  },

  /*
   * A fallback that is a phrase is declared in every language Festio speaks;
   * the ones that stay plain strings — the names, the two addresses, the date
   * format — are sample content standing in for the host's own, and read the
   * same whichever language the invitation is in.
   */
  fields: [
    /* Read by the RSVP panel, not by the card — the line above the reply. */
    {
      id: "rsvpMessage",
      label: LABELS.message,
      type: "longText",
      maxLength: 120,
      fallback: {
        en: "We would love to know if you can join us.",
        ro: "Ne-ar face mare plăcere să știm dacă poți veni.",
        hu: "Nagyon örülnénk, ha tudnánk, hogy tudsz-e jönni.",
      },
      scope: "rsvp",
    },
    {
      id: "title1",
      label: LABELS.openingLine,
      type: "text",
      maxLength: 40,
      fallback: {
        en: "We invite you to",
        ro: "Vă invităm să",
        hu: "Szeretettel meghívunk",
      },
    },
    {
      id: "title2",
      label: LABELS.openingLine,
      type: "text",
      maxLength: 60,
      fallback: {
        en: "celebrate our wedding",
        ro: "sărbătoriți nunta noastră",
        hu: "esküvőnk megünneplésére",
      },
    },
    {
      id: "name1",
      label: LABELS.name,
      type: "text",
      maxLength: 10,
      fallback: "Jacob",
    },
    {
      id: "name2",
      label: LABELS.name,
      type: "text",
      maxLength: 10,
      fallback: "Bella",
    },
    {
      id: "dateFormat",
      label: LABELS.date,
      type: "dateFormat",
      fallback: DEFAULT_DATE_FORMAT,
    },
    {
      id: "text1",
      label: LABELS.boldText,
      type: "text",
      maxLength: 90,
      fallback: {
        en: "Ceremony | 1 PM",
        ro: "Cununia | 13:00",
        hu: "Szertartás | 13:00",
      },
    },
    {
      id: "text2",
      label: LABELS.text,
      type: "text",
      maxLength: 90,
      fallback: "Quileute Reservation, La Push, Washington",
    },
    {
      id: "text3",
      label: LABELS.boldText,
      type: "text",
      maxLength: 90,
      fallback: {
        en: "Reception | 4 PM",
        ro: "Petrecerea | 16:00",
        hu: "Fogadás | 16:00",
      },
    },
    {
      id: "text4",
      label: LABELS.text,
      type: "text",
      maxLength: 90,
      fallback: "La Bella Italia, Forks, Washington",
    },
  ],
};

/*
 * Authored once at 1080 × 1532 and never reflowed — every length below is a
 * plain px, and there is not a single breakpoint inside the card. A blank
 * field drops out and the column closes the gap, which happens at the design
 * size, before the stage's transform.
 */
export function Card({ values }: { values: TemplateValues }) {
  return (
    <div className="absolute inset-0 text-[var(--c1)] font-[family-name:var(--font-primary)] bg-[var(--c3)] p-3">
      <div
        className="h-full flex flex-col justify-evenly items-center px-12 py-16  bg-[var(--c7)] bg-size-[550px] bg-repeat bg-center"
        style={{ backgroundImage: `url(${pattern.src})` }}
      >
        {/* Header */}
        <div className="text-center leading-[1.25] pb-5 italic">
          <p className=" text-[35px]">{values.title1}</p>
          <p className="text-[35px]">{values.title2}</p>
        </div>

        {/* Names */}
        <div className="w-full leading-[0.7] flex items-center text-[var(--c3)] text-[160px] font-[family-name:var(--font-secondary)]">
          <p className="flex-1 text-right ">{values.name1}</p>
          <p className="text-[240px] text-[var(--c1)] text-center pl-6 pr-3 ">
            &
          </p>
          <p className="flex-1 text-left">{values.name2}</p>
        </div>

        {/* Image */}
        <Image
          src={animalCoupleDance}
          alt=""
          className="h-[550px] w-auto py-4 pb-10"
        />

        {/* Date */}
        <p className="leading-[1] flex items-center gap-2 text-center text-[100px] text-[var(--c3)] font-[family-name:var(--font-secondary)]">
          {values.date}
        </p>

        {/* Bottom text */}
        <div className="text-[35px] italic text-center">
          <TextPair bold={values.text1} text={values.text2} />
          <TextPair bold={values.text3} text={values.text4} />
        </div>
      </div>
    </div>
  );
}

/* A bold line over a plain one; the pair drops out when both are blank. */
function TextPair({ bold, text }: { bold: string; text: string }) {
  if (bold === "" && text === "") return null;
  return (
    <div className="pt-8">
      <p className="font-semibold">{bold}</p>
      <p>{text}</p>
    </div>
  );
}
