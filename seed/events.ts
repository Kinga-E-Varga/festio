import type { EventDoc, StoredQuestion } from "@/db/schemas/event";
import type { ListName } from "@/types/guests";
import type { InvitationDoc } from "@/db/schemas/invitation";
import type { SeatingDoc } from "@/db/schemas/seating";
import { DEFAULT_DATE_FORMAT } from "@/lib/invitation";
import { DEFAULT_QUESTIONS } from "@/lib/suggested";
import * as anaVlad from "./ana-vlad";
import {
  TIME_ZONE,
  dayFromNow,
  households,
  momentFromNow,
  partyReply,
  type SeedReply,
} from "./build";

/*
 * The seeded events, from the old `src/mock/dashboard.ts`: every status and
 * package, Protected and Hidden, over 100% replies, one past and one deleted.
 * Every one has its invitation, as every real event does.
 * Counts, versions and the host are filled in by `index.ts`.
 */

export interface SeedEvent {
  id: string;
  event: Omit<
    EventDoc,
    | "hostId"
    | "counts"
    | "summary"
    | "version"
    | "dataVersion"
    | "invitationVersion"
    | "createdAt"
  >;
  invitation: InvitationDoc;
  replies: SeedReply[];
  guestList: ListName[];
  /** Seats as person ID → table ID; `index.ts` copies the names in. */
  seating?: Omit<SeatingDoc, "seats"> & { seats: Record<string, string> };
}

interface Crowd {
  coming: number;
  notComing: number;
  /** Names on the list who haven't replied. */
  waiting?: number;
  /** Replies whose first person isn't on the list: the Unknown tag. */
  unknown?: number;
  /** Pre-load a guest list from the names. */
  preloaded: boolean;
  seed: number;
  /** The replies answer the other suggested questions too (`SUGGESTED_QUESTIONS`). */
  suggested?: boolean;
}

/** Made-up replies (and a matching guest list) for the big events. */
function crowd({
  coming,
  notComing,
  waiting = 0,
  unknown = 0,
  preloaded,
  seed,
  suggested = false,
}: Crowd): Pick<SeedEvent, "replies" | "guestList"> {
  const used = new Set<string>();
  const going = households(coming, seed, used);
  const declined = households(notComing, seed + 1, used);
  const replies = [...going, ...declined].map((party, index) =>
    partyReply(
      party,
      `r${index + 1}`,
      index < going.length,
      1 + (index % 30),
      seed + index,
      suggested,
    ),
  );
  if (!preloaded) return { replies, guestList: [] };

  const unknownIds = new Set(
    replies.slice(0, unknown).map((reply) => reply.people[0].id),
  );
  const repliedNames = replies.flatMap((reply) =>
    reply.people.filter((person) => !unknownIds.has(person.id)),
  );
  const waitingNames = households(waiting, seed + 2, used).flatMap(
    (party) => party.people,
  );
  const guestList = [...repliedNames, ...waitingNames].map((person, index) => ({
    id: `n${index + 1}`,
    name: person.name,
    sent: true,
  }));
  return { replies, guestList };
}

/** What every seeded event starts with. */
const shared = {
  questions: DEFAULT_QUESTIONS,
  dataDeleted: false,
  frozen: null,
  closedAt: null,
  history: [],
  timeZone: TIME_ZONE,
};

/** The default questions of an event whose replies already answer them. */
const ANSWERED_QUESTIONS = DEFAULT_QUESTIONS.map((question) => ({
  ...question,
  answered: true,
}));

/** Age and diet, then every other suggested question, all answered by the replies. */
const SUGGESTED_QUESTIONS: StoredQuestion[] = [
  ...ANSWERED_QUESTIONS,
  ...(
    ["transport", "accommodation", "song", "phone", "accessibility"] as const
  ).map((id) => ({
    id,
    suggested: true as const,
    required: false,
    archived: false,
    answered: true,
  })),
];

export const SEED_EVENTS: SeedEvent[] = [
  {
    id: "maria-andrei",
    event: {
      ...shared,
      title: "Maria & Andrei — Cununie civilă și petrecere",
      language: "ro",
      date: dayFromNow(2),
      slug: "maria-andrei",
      visibility: "protected",
      password: "andrei26",
      expectedGuests: 110,
      preloaded: true,
      package: "signature",
      templateId: "wolf-dance",
      questions: SUGGESTED_QUESTIONS,
    },
    invitation: {
      kind: "simple",
      values: {
        rsvpMessage: "Ne-ar face mare plăcere să știm dacă poți veni.",
        title1: "Vă invităm să",
        title2: "sărbătoriți nunta noastră",
        name1: "Maria",
        name2: "Andrei",
        dateFormat: DEFAULT_DATE_FORMAT,
        text1: "Cununia | 16:00",
        text2: "Primăria Cluj-Napoca",
        text3: "Petrecerea | 19:00",
        text4: "Restaurant Cetate, Cluj-Napoca",
      },
      envelope: true,
      opening: "slide",
      version: 0,
    },
    ...crowd({
      coming: 82,
      notComing: 14,
      waiting: 28,
      unknown: 5,
      preloaded: true,
      seed: 1,
      suggested: true,
    }),
    seating: {
      tables: [
        { id: "t1", name: "Masa mirilor", seats: 8 },
        { id: "t2", name: "Masa 2", seats: 10 },
      ],
      seats: {
        "r1-p1": "t1",
        "r1-p2": "t1",
        "r2-p1": "t2",
      },
      version: 0,
    },
  },
  {
    id: "botez-sofia",
    event: {
      ...shared,
      title: "Botez Sofia — Grădina Bunicii",
      language: "en",
      date: dayFromNow(35),
      repliesCloseAt: `${dayFromNow(28)}T18:00`,
      slug: "botez-sofia",
      visibility: "public",
      expectedGuests: 70,
      preloaded: true,
      package: "standard",
      templateId: "wolf-dance",
      questions: ANSWERED_QUESTIONS,
    },
    invitation: {
      kind: "simple",
      values: {
        rsvpMessage: "Let us know if you can make it.",
        title1: "Join us to celebrate",
        title2: "our daughter's christening",
        name1: "Sofia",
        name2: "Pop",
        dateFormat: DEFAULT_DATE_FORMAT,
        text1: "Christening | 13:00",
        text2: "St Michael's Church, Cluj-Napoca",
        text3: "Party | 16:00",
        text4: "Grădina Bunicii, Cluj-Napoca",
      },
      envelope: true,
      opening: "slide",
      version: 0,
    },
    /* More replies than expected: past 100%. */
    ...crowd({ coming: 94, notComing: 11, preloaded: true, seed: 2 }),
  },
  {
    id: "logodna-ana-vlad",
    event: {
      ...shared,
      title: "Logodnă Ana & Vlad — Vila Florilor",
      language: "ro",
      date: dayFromNow(49),
      slug: "ana-vlad",
      visibility: "public",
      expectedGuests: 8,
      preloaded: true,
      package: "signature",
      templateId: "wolf-dance",
      questions: anaVlad.questions,
    },
    invitation: {
      kind: "simple",
      values: {
        rsvpMessage: "Ne-ar face mare plăcere să știm dacă poți veni.",
        title1: "Vă invităm să",
        title2: "sărbătoriți logodna noastră",
        name1: "Ana",
        name2: "Vlad",
        dateFormat: DEFAULT_DATE_FORMAT,
        text1: "Logodna | 17:00",
        text2: "Vila Florilor, Cluj-Napoca",
        text3: "Petrecerea | 19:00",
        text4: "Grădina vilei",
      },
      envelope: true,
      opening: "slide",
      version: 0,
    },
    replies: anaVlad.replies,
    guestList: anaVlad.guestList,
  },
  {
    id: "aniversare-50",
    event: {
      ...shared,
      title: "Aniversare 50 — Ion Popescu",
      language: "en",
      date: dayFromNow(77),
      slug: "ion-50",
      visibility: "hidden",
      expectedGuests: 60,
      preloaded: false,
      package: "free",
      templateId: "wolf-dance",
    },
    /* A Free event on the free card, saved once: the editor on a simple invitation. */
    invitation: {
      kind: "simple",
      values: {
        rsvpMessage: "Let us know if you can make it.",
        title1: "Join us to celebrate",
        title2: "a 50th birthday",
        name1: "Ion",
        name2: "Popescu",
        dateFormat: DEFAULT_DATE_FORMAT,
        text1: "Dinner | 19:00",
        text2: "Restaurant Cetate, Cluj-Napoca",
        text3: "Party | 21:00",
        text4: "The garden terrace",
      },
      envelope: true,
      opening: "slide",
      version: 0,
    },
    replies: [],
    guestList: [],
  },
  {
    /* A Signature event on a modular template, still Hidden: not shared yet. */
    id: "revelion",
    event: {
      ...shared,
      title: "Revelion 2027 — Casa Mare",
      language: "en",
      date: dayFromNow(70),
      slug: "revelion-2027",
      visibility: "hidden",
      expectedGuests: 80,
      preloaded: false,
      package: "signature",
      templateId: "olive-garden",
    },
    /*
     * Saved once: Olive Garden's sections with the hosts' names, the rest
     * from the samples. People is off, with a draft that guests never get.
     */
    invitation: {
      kind: "modular",
      palette: "linen",
      fontPair: "alegreya-alegreya-sans",
      pattern: "dots",
      corners: "soft",
      envelope: false,
      sections: [
        ...[
          ["header", "5"],
          ["cover", "10"],
          ["textbox", "13"],
          ["date-time", "12"],
          ["story", "1"],
          ["location", "3"],
          ["schedule", "1"],
          ["transportation", "6"],
          ["accommodation", "1"],
          ["notes", "1"],
          ["contact", "3"],
          ["playlist", "4"],
          ["rsvp", "1"],
          ["footer", "4"],
        ].map(([section, variant]) => ({ section, variant, on: true })),
        { section: "people", variant: "1", on: false },
      ],
      values: {
        header: { markText: "Ioana & Radu" },
        cover: {
          names: true,
          namesStart: "Ioana",
          namesMiddle: "&",
          namesEnd: "Radu",
        },
        people: { heading: "Doar o ciornă ascunsă" },
      },
      version: 1,
    },
    replies: [],
    guestList: [],
  },
  {
    /* Past the retention window: closed, its guest data gone, its invitation kept for the host. */
    id: "cumetrie-luca",
    event: {
      ...shared,
      title: "Cumetrie Luca — Restaurant Salcia",
      language: "en",
      date: dayFromNow(-84),
      slug: "cumetrie-luca",
      visibility: "public",
      expectedGuests: 80,
      preloaded: true,
      package: "standard",
      templateId: "wolf-dance",
      dataDeleted: true,
      dataDeletedAt: momentFromNow(-24),
      closedAt: momentFromNow(-24),
      /* Deleted and closed by the nightly job, 60 days after it: the totals it kept. */
      history: [
        {
          kind: "dataDeleted",
          at: momentFromNow(-24),
          by: "festio",
          coming: 52,
          notComing: 9,
        },
      ],
    },
    invitation: {
      kind: "simple",
      values: {
        rsvpMessage: "Let us know if you can make it.",
        title1: "Join us to celebrate",
        title2: "our son's christening",
        name1: "Luca",
        name2: "Moldovan",
        dateFormat: DEFAULT_DATE_FORMAT,
        text1: "Christening | 13:00",
        text2: "St Michael's Church, Cluj-Napoca",
        text3: "Party | 16:00",
        text4: "Restaurant Salcia, Cluj-Napoca",
      },
      envelope: true,
      opening: "slide",
      version: 1,
    },
    replies: [],
    guestList: [],
  },
  {
    id: "majorat-ana",
    event: {
      ...shared,
      title: "Majorat Ana — Terasa Verde",
      language: "en",
      date: dayFromNow(-14),
      slug: "majorat-ana",
      visibility: "protected",
      password: "ana18ana",
      expectedGuests: 45,
      preloaded: false,
      questions: ANSWERED_QUESTIONS,
      package: "free",
      templateId: "wolf-dance",
    },
    invitation: {
      kind: "simple",
      values: {
        rsvpMessage: "Let us know if you can make it.",
        title1: "Join us to celebrate",
        title2: "an 18th birthday",
        name1: "Ana",
        name2: "Rusu",
        dateFormat: DEFAULT_DATE_FORMAT,
        text1: "Dinner | 19:00",
        text2: "Terasa Verde, Cluj-Napoca",
        text3: "Party | 21:00",
        text4: "The garden terrace",
      },
      envelope: true,
      opening: "slide",
      version: 0,
    },
    ...crowd({ coming: 30, notComing: 4, preloaded: false, seed: 3 }),
  },
];
