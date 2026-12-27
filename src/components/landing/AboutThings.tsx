import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { TemplatePicture } from "@/components/gallery/TemplatePicture";
import { ABOUT_PAPER } from "./styles";

/*
 * The pictures of About Festio's steps and the Features page's lines: each a small,
 * real-looking piece of Festio on the page's ground, not an icon. Server-drawn.
 */

/** The templates the pictures show: a modular one on the phone, a simple one printed. */
export const SHOWN_MODULAR = "olive-garden";
export const SHOWN_SIMPLE = "wolf-dance";

/** A modular invitation's cover on a phone, and a simple one printed, lying behind it. */
export function InviteThing({
  modular,
  simple,
}: {
  modular: ReactNode;
  simple: ReactNode;
}) {
  return (
    <div className="relative h-[256px] w-[330px] max-w-full">
      <div className="absolute top-[18px] right-0 rotate-[5deg] shadow-lift">
        <TemplatePicture width={170}>{simple}</TemplatePicture>
      </div>
      <div className="absolute top-0 left-[20px] rounded-[20px] bg-neutral-950 p-1.5 shadow-lift">
        <TemplatePicture width={124}>{modular}</TemplatePicture>
      </div>
    </div>
  );
}

/** The reply form's dietary question, as a guest answers it for one person. */
export function QuestionThing() {
  const t = useTranslations("Landing.features.questions");
  const g = useTranslations("GuestList");
  const options = [
    g("dietVegetarian"),
    g("dietVegan"),
    g("dietGlutenFree"),
    g("dietOther"),
  ];

  return (
    <div className={`w-[330px] max-w-full px-6 py-5 ${ABOUT_PAPER}`}>
      <p className="card-title">{g("dietLabel")}</p>
      <p className="mt-1 muted-text">{t("for", { name: "Ana" })}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {options.map((option, i) => (
          <span
            key={option}
            className={`rounded-full border px-3 py-1.5 row-face ${i === 0 ? "border-accent-700 bg-accent-700 text-neutral-50" : "border-neutral-400 text-neutral-950"}`}
          >
            {option}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Sample replies: who, how many with them, coming or not. */
const REPLIES = [
  { name: "Ana", others: 2, going: true },
  { name: "Bence", others: 0, going: false },
  { name: "Ioana", others: 1, going: true },
  { name: "Mihai", others: 3, going: true },
];

/** The guest list as replies come in, the newest dropping in on top as the line opens. */
export function RepliesThing() {
  const g = useTranslations("GuestList");

  return (
    <ul className="w-[360px] max-w-full row-face text-neutral-800">
      {REPLIES.map(({ name, others, going }, i) => (
        <li
          key={name}
          className={`flex justify-between border-t border-neutral-300 py-2.5 last:border-b ${i === 0 ? "group-data-open:animate-arrive motion-reduce:animate-none" : ""}`}
        >
          <span>{others ? `${name} + ${others}` : name}</span>
          <span
            className={
              going ? "font-medium text-accent-700" : "text-neutral-600"
            }
          >
            {g(going ? "statusGoing" : "statusNotGoing")}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The summary told as one sentence, its numbers in the pink. */
export function SummaryThing() {
  const t = useTranslations("Landing.features.summary");

  return (
    <p className="max-w-[15em] landing-sum">
      {t.rich("sentence", {
        coming: 34,
        children: 6,
        meatless: 4,
        n: (chunks) => <span className="text-accent-700">{chunks}</span>,
      })}
    </p>
  );
}

/** Round tables seen from above, their chairs as dots; the third table in the pink. */
const TABLES = [
  { x: 72, y: 82, seats: 6, pink: false },
  { x: 228, y: 82, seats: 5, pink: false },
  { x: 150, y: 154, seats: 4, pink: true },
];

/** The seating plan printed on paper, a little askew. */
export function SeatingThing() {
  const t = useTranslations("Landing.features.seating");

  return (
    <div
      className={`h-[236px] w-[330px] max-w-full -rotate-2 p-4.5 ${ABOUT_PAPER}`}
    >
      <svg viewBox="0 0 300 200" className="size-full">
        <text
          x="150"
          y="16"
          textAnchor="middle"
          className="fill-neutral-950 font-serif text-[12px] tracking-[0.12em] uppercase"
        >
          {t("plan")}
        </text>
        {TABLES.map(({ x, y, seats, pink }, i) => (
          <g
            key={i}
            className={
              pink
                ? "fill-accent-700 stroke-accent-700"
                : "fill-primary-800 stroke-primary-800"
            }
          >
            <circle cx={x} cy={y} r="30" fill="none" strokeWidth="1.2" />
            <text
              x={x}
              y={y + 4}
              textAnchor="middle"
              stroke="none"
              className="font-serif text-[11px]"
            >
              {i + 1}
            </text>
            {Array.from({ length: seats }, (_, s) => {
              const angle = (s / seats) * 2 * Math.PI - Math.PI / 2;
              return (
                <circle
                  key={s}
                  cx={x + Math.cos(angle) * 40}
                  cy={y + Math.sin(angle) * 40}
                  r="5"
                  stroke="none"
                />
              );
            })}
          </g>
        ))}
      </svg>
    </div>
  );
}

/** The rest of what Festio does, plainly, each after a small pink dot. */
export function SmallThings() {
  const t = useTranslations("Landing.features.more");
  const keys = ["hidden", "deleted", "matched", "freeze", "languages"] as const;

  return (
    <ul className="w-[520px] max-w-full columns-[14rem] gap-x-12">
      {keys.map((key) => (
        <li
          key={key}
          className="relative break-inside-avoid py-1.5 pl-[18px] landing-text before:absolute before:top-[16px] before:left-0 before:size-1.5 before:rounded-full before:bg-accent-700"
        >
          {t(key)}
        </li>
      ))}
    </ul>
  );
}

/** Three templates fanned out, the middle one in front: picking an invitation. */
export function ChooseThing({ pictures }: { pictures: ReactNode[] }) {
  const [left, middle, right] = pictures;

  return (
    <div className="relative h-[250px] w-[340px] max-w-full">
      <div className="absolute top-[30px] left-0 -rotate-[6deg] shadow-lift">
        <TemplatePicture width={130}>{left}</TemplatePicture>
      </div>
      <div className="absolute top-[30px] right-0 rotate-[6deg] shadow-lift">
        <TemplatePicture width={130}>{right}</TemplatePicture>
      </div>
      <div className="absolute top-0 left-1/2 -translate-x-1/2 shadow-lift">
        <TemplatePicture width={170}>{middle}</TemplatePicture>
      </div>
    </div>
  );
}

/** A modular invitation on a phone: making it yours. */
export function MakeThing({ modular }: { modular: ReactNode }) {
  return (
    <div className="rounded-[20px] bg-neutral-950 p-1.5 shadow-lift">
      <TemplatePicture width={150}>{modular}</TemplatePicture>
    </div>
  );
}

/** The summary's sentence over the replies as they arrive. */
export function TrackThing() {
  return (
    <div className="flex w-[360px] max-w-full flex-col gap-6">
      <SummaryThing />
      <RepliesThing />
    </div>
  );
}

/** Who sits where, by table, on the printed plan. */
const SEATS = [
  ["Ioana Pop", "Andrei Pop", "Mihai Rusu", "Elena Rusu"],
  ["Eszter Kovács", "Péter Nagy", "Maria Ilie", "Dan Ilie"],
  ["Ana Moldovan", "Radu Moldovan", "Sára Tóth"],
  ["Rosa Varga", "Vasile Pop", "Lia Rusu"],
];

/** The seating plan printed for the entrance: every table and who sits at it. */
export function PrintedPlanThing() {
  const t = useTranslations("Landing.about.printed");

  return (
    <div className={`w-[300px] max-w-full rotate-2 px-7 py-6 ${ABOUT_PAPER}`}>
      <p className="text-center font-serif text-[15px] tracking-[0.12em] text-neutral-950 uppercase">
        {t("title")}
      </p>
      <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
        {SEATS.map((names, i) => (
          <div key={i}>
            <p className="font-serif text-[13px] text-accent-700">
              {t("table", { n: i + 1 })}
            </p>
            <ul className="mt-1 meta-face text-neutral-800">
              {names.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
