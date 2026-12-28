import type { CSSProperties, ReactNode, Ref } from "react";
import type {
  PaperContent,
  PaperDay,
  PaperNote,
  PaperPageId,
  PlaceTime,
  PaperSwatches,
  printedNotes,
} from "@/lib/concertina";
import { HostWords } from "./HostWords";
import { QrStandIn } from "./QrStandIn";
import {
  PAPER_BODY,
  PAPER_HEADING,
  PAPER_HEADING_HALF,
  PAPER_LABEL,
  PAPER_NAME,
  PAPER_TITLE,
} from "./paper";
import { useTitleFit } from "./useTitleFit";

/** What a page may print: the invitation's words, the card's own text, the way to the invitation. */
export interface PaperPageProps {
  content: PaperContent;
  text: string;
  /** When each location starts, in their order; none with the schedule on the card. */
  times: PlaceTime[];
  scheduleTitle: string;
  replyTitle: string;
  locationTitle: string;
  contactTitle: string;
  /** The helpful notes, up to three. */
  notes: ReturnType<typeof printedNotes>;
  link: string;
  /** On a Protected invitation, in its language. */
  passwordLine?: string;
}

/**
 * One page of the concertina card, after the cover, by what the host picked.
 * It is as tall as its words need, the page at least: taller than the page,
 * it doesn't fit, which is what `usePaperFits` measures.
 */
export function PaperPage({
  id,
  ...props
}: PaperPageProps & { id: PaperPageId }) {
  const { content } = props;
  switch (id) {
    case "text":
      return (
        <Whole>
          <HostWords
            text={props.text}
            alone
            size="text-[1.7em] leading-[1.42]"
          />
        </Whole>
      );
    case "textLocation":
      return (
        <Whole className="gap-[0.8em]!">
          {/* Two thirds of the height and one; locations that need more take it from the text's. */}
          <div className="flex w-full flex-[2_1_0px] flex-col justify-center">
            <HostWords text={props.text} size="text-[1.7em] leading-[1.32]" />
          </div>
          <div className="flex w-full flex-[1_1_0px] flex-col justify-center">
            <Places places={content.location.places} times={props.times} />
          </div>
        </Whole>
      );
    case "location":
      return (
        <Whole>
          <Heading>{props.locationTitle}</Heading>
          <Places places={content.location.places} times={props.times} />
        </Whole>
      );
    case "schedule":
      return (
        <Schedule schedule={content.schedule} title={props.scheduleTitle} />
      );
    case "notes":
      return <Notes notes={props.notes} />;
    case "reply":
      return (
        <div className={`${FULL} ${BAND}`}>
          <Reply {...props} />
        </div>
      );
    case "replyContact":
      return (
        <div className="flex min-h-full flex-col">
          <div className={`${PART} grow`}>
            <Contact contact={content.contact} title={props.contactTitle} />
          </div>
          <div className={`${PART} ${BAND} grow`}>
            <Reply {...props} beside />
          </div>
        </div>
      );
  }
}

/* Words in the middle of a page, or of its part. The padding is every page's: change it here only. */
const PART = "flex flex-col items-center justify-center p-[2.4em] text-center";
const FULL = `${PART} min-h-full`;

/* The reply's ground, its inks on it. */
const BAND =
  "bg-(--paper-band) text-(--paper-band-ink) [--paper-muted:var(--paper-band-muted)]";

function Whole({
  box,
  className = "",
  children,
}: {
  box?: Ref<HTMLDivElement>;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div ref={box} className={`${FULL} gap-[1.8em] ${className}`}>
      {children}
    </div>
  );
}

function Heading({ children, half }: { children: string; half?: boolean }) {
  return children.trim() ? (
    <p className={half ? PAPER_HEADING_HALF : PAPER_HEADING}>{children}</p>
  ) : null;
}

/* Side by side, by how many: a lone one has the whole width. */
const COLUMNS = ["", "", "grid-cols-2", "grid-cols-3", "grid-cols-2"];

function columns(count: number): string {
  return `grid w-full gap-x-[1.2em] gap-y-[1.4em] ${COLUMNS[count] ?? "grid-cols-3"}`;
}

/** The locations, side by side. */
function Places({
  places,
  times,
}: {
  places: PaperContent["location"]["places"];
  times: PlaceTime[];
}) {
  return (
    <div className={columns(places.length)}>
      {places.map((place, index) => (
        <div key={index} className="flex min-w-0 flex-col gap-[0.5em]">
          {/* Read as one: only their own line height between them. */}
          <div className="flex flex-col empty:hidden">
            {place.label ? <p className={PAPER_LABEL}>{place.label}</p> : null}
            <When {...times[index]} />
          </div>
          {place.venue ? <p className={PAPER_NAME}>{place.venue}</p> : null}
          {place.address ? <p className={PAPER_BODY}>{place.address}</p> : null}
        </div>
      ))}
    </div>
  );
}

/** When a location starts, always on one line: in a narrow column it runs a little into the gaps, evenly. */
function When({ date, time }: Partial<PlaceTime>) {
  const when = [date, time].filter(Boolean).join(" · ");
  return when ? (
    <p className={`${PAPER_LABEL} self-center whitespace-nowrap`}>{when}</p>
  ) : null;
}

/** One or two days as lines under each other; three side by side, the busiest the widest; more in two columns. */
function Schedule({
  schedule,
  title,
}: {
  schedule: PaperContent["schedule"];
  title: string;
}) {
  if (!schedule) return null;
  const { days } = schedule;
  const alone = days.length === 1;
  const three = days.length === 3;
  const most = Math.max(...days.map(({ items }) => items.length));
  const widths = three
    ? days
        .map(({ items }) => `minmax(0,${items.length === most ? 1.6 : 1}fr)`)
        .join(" ")
    : `repeat(${days.length > 3 ? 2 : 1},minmax(0,1fr))`;
  return (
    <Whole className={alone ? "" : "gap-[1.2em]!"}>
      <Heading half>{title}</Heading>
      <div
        style={{ "--days": widths } as CSSProperties}
        className="grid w-full grid-cols-(--days) gap-x-[1.2em] gap-y-[0.9em]"
      >
        {days.map((day, index) => (
          <Day key={index} day={day} alone={alone} stacked={three} />
        ))}
      </div>
    </Whole>
  );
}

const TIME = "whitespace-nowrap text-(--paper-accent)";

/** A day's date over its events, each a time and what happens then. */
function Day({
  day: { date, items },
  alone,
  stacked,
}: {
  day: PaperDay;
  /** The card's only day: more air, and no date. */
  alone: boolean;
  /** In a narrow column: the time over what happens. */
  stacked: boolean;
}) {
  const gap = alone ? "gap-[0.6em]" : stacked ? "gap-[0.5em]" : "gap-[0.15em]";
  return (
    <div className={`flex min-w-0 flex-col ${gap}`}>
      {date && !alone ? <p className={PAPER_LABEL}>{date}</p> : null}
      {items.map(({ time, title }, index) =>
        stacked ? (
          <div key={index}>
            {time ? (
              <p className={PAPER_BODY}>
                <span className={TIME}>{time}</span>
              </p>
            ) : null}
            {title ? <p className={PAPER_NAME}>{title}</p> : null}
          </div>
        ) : (
          <p key={index} className={PAPER_NAME}>
            {time ? <span className={TIME}>{time}</span> : null}
            {time && title ? " · " : null}
            {title}
          </p>
        ),
      )}
    </div>
  );
}

/** The helpful notes, one under the other, their titles larger when the page has room. */
function Notes({ notes }: Pick<PaperPageProps, "notes">) {
  const box = useTitleFit(JSON.stringify(notes));
  return (
    <Whole box={box}>
      {notes.map((note, index) => (
        <Note key={index} note={note}>
          {note.swatches ? <Swatches {...note.swatches} /> : null}
        </Note>
      ))}
    </Whole>
  );
}

/** Its title over its text, set as an address is. */
function Note({
  note: { title, body },
  children,
}: {
  note: PaperNote;
  children?: ReactNode;
}) {
  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-[0.5em]">
      {title ? (
        <p data-title className={`${PAPER_TITLE} w-full`}>
          {title}
        </p>
      ) : null}
      {body ? <p className={`${PAPER_BODY} text-balance`}>{body}</p> : null}
      {children}
    </div>
  );
}

/** The dress code's colours, the invitation's line over them. */
function Swatches({ label, colors }: PaperSwatches) {
  return (
    <div className="mt-[0.3em] flex flex-col items-center gap-[0.5em]">
      {label ? <p className={PAPER_BODY}>{label}</p> : null}
      <div className="flex gap-[0.6em]">
        {colors.map((color, index) => (
          <span
            key={index}
            style={{ "--swatch": color } as CSSProperties}
            className="size-[1.8em] rounded-full border border-current bg-(--swatch)"
          />
        ))}
      </div>
    </div>
  );
}

/** The way to the reply form: the host's words, the code, the link and the password; under each other, or the words beside the code. */
function Reply({
  content: { reply },
  replyTitle,
  link,
  passwordLine,
  beside = false,
}: Pick<PaperPageProps, "content" | "replyTitle" | "link" | "passwordLine"> & {
  /** Under the contacts: in a band, the words beside the code. */
  beside?: boolean;
}) {
  const heading = <Heading half={beside}>{replyTitle}</Heading>;
  const code = (
    <span className="shrink-0 bg-(--paper-qr) text-(--paper-qr-ink)">
      <QrStandIn className={beside ? "size-[7.8em]" : "size-[8em]"} />
    </span>
  );
  const words = (
    <>
      {reply.note ? <p className={PAPER_BODY}>{reply.note}</p> : null}
      <div>
        <p className="text-[1.15em] leading-[1.4] font-medium [overflow-wrap:anywhere]">
          {link}
        </p>
        {passwordLine ? <p className={PAPER_BODY}>{passwordLine}</p> : null}
      </div>
    </>
  );
  return beside ? (
    <div className="flex items-center gap-[2em] text-left">
      {code}
      <div className="flex min-w-0 flex-col gap-[0.6em]">
        {heading}
        {words}
      </div>
    </div>
  ) : (
    <div className="flex min-w-0 flex-col items-center gap-[0.9em]">
      {heading}
      {code}
      {words}
    </div>
  );
}

/** Who to ask, side by side as the locations. */
function Contact({
  contact,
  title,
}: {
  contact: PaperContent["contact"];
  title: string;
}) {
  if (!contact) return null;
  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-[1.1em]">
      <Heading half>{title}</Heading>
      <div className={columns(contact.people.length)}>
        {contact.people.map(({ role, name, reach }, index) => (
          <div key={index} className="flex min-w-0 flex-col gap-[0.2em]">
            {role ? <p className={PAPER_LABEL}>{role}</p> : null}
            {name ? <p className={PAPER_NAME}>{name}</p> : null}
            <p className={PAPER_BODY}>{reach}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
