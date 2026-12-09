import { Timestamp } from "firebase-admin/firestore";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { parseCard, parseSnap } from "@/db/reads/parse";
import { eventSchema } from "@/db/schemas/event";
import { jobStatusSchema, type JobStatus } from "@/db/schemas/job";
import { deleteEventData } from "@/db/writes/delete-event";
import { GUEST_DATA_RETENTION_DAYS } from "@/lib/config";
import { shiftDay, todayIn } from "@/lib/event";

/*
 * The nightly GDPR cleanup: every event more than GUEST_DATA_RETENTION_DAYS
 * past its date, on its own clock, loses its data (`deleteEventData`).
 * Nothing stored says when: postponing moves it, a new setting applies to all.
 */

/** The zone whose day starts first: no event's day is ahead of it. */
const FURTHEST_AHEAD = "Pacific/Kiritimati";

/** The longest error message kept on the status card. */
const ERROR_MAX = 500;

type Failure = { eventId: string; error: unknown };

/** The events to clear now, and the cards that couldn't be judged. */
type DueEvents = { due: string[]; failures: Failure[] };

/** Due once the event's own today is the retention window past its date. */
function isDue(event: { date: string; timeZone: string }, now: Date): boolean {
  return (
    shiftDay(event.date, GUEST_DATA_RETENTION_DAYS) <=
    todayIn(event.timeZone, now)
  );
}

/**
 * Every event due now, not just today's, so a missed night is caught up.
 * The query takes the widest day anywhere; each card is then judged on its
 * own clock. A card failing its schema can't be judged: a failure.
 */
async function dueEvents(now: Date): Promise<DueEvents> {
  const latest = shiftDay(
    todayIn(FURTHEST_AHEAD, now),
    -GUEST_DATA_RETENTION_DAYS,
  );
  const snap = await db
    .collection(paths.events)
    .where("dataDeleted", "==", false)
    .where("date", "<=", latest)
    .get();
  const due: string[] = [];
  const failures: Failure[] = [];
  for (const card of snap.docs) {
    const event = parseCard(eventSchema, card.ref.path, card.data());
    if (!event) {
      failures.push({ eventId: card.id, error: new Error("fails its schema") });
    } else if (isDue(event, now)) {
      due.push(card.id);
    }
  }
  return { due, failures };
}

/** What the status card says of a failure: where, and the error's message. */
function failureText(where: string, error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return `${where}: ${message}`.slice(0, ERROR_MAX);
}

/**
 * The run on the status card: a clean one (no `firstError`) resets the
 * failures, a failed one adds one.
 */
async function writeStatus(
  now: Date,
  deleted: number,
  firstError?: string,
): Promise<void> {
  const ref = db.doc(paths.job("cleanup"));
  const before = parseSnap(jobStatusSchema, await ref.get());
  const at = Timestamp.fromDate(now);
  const status: JobStatus =
    firstError === undefined
      ? { lastRunAt: at, lastSuccessAt: at, failedRuns: 0, deleted }
      : {
          lastRunAt: at,
          lastSuccessAt: before?.lastSuccessAt,
          failedRuns: (before?.failedRuns ?? 0) + 1,
          lastError: firstError,
          deleted,
        };
  await ref.set(status);
}

/**
 * One night's run. Each due event goes on its own; one that fails is
 * logged (its ID only) and the rest carry on. The run's status is written,
 * then a run with any failure rejects, so Error Reporting sees it.
 */
export async function runCleanup(now: Date): Promise<{ deleted: number }> {
  let found: DueEvents;
  try {
    found = await dueEvents(now);
  } catch (error) {
    await writeStatus(now, 0, failureText("the query", error));
    throw error;
  }
  const failures = [...found.failures];
  let deleted = 0;
  for (const eventId of found.due) {
    try {
      await deleteEventData(eventId, now);
      deleted += 1;
    } catch (error) {
      console.error(`Cleanup: event ${eventId} failed`, error);
      failures.push({ eventId, error });
    }
  }
  const [first] = failures;
  await writeStatus(
    now,
    deleted,
    first && failureText(first.eventId, first.error),
  );
  if (failures.length > 0) {
    throw new Error(`Cleanup: ${failures.length} events failed`);
  }
  console.log("cleanup done", { deleted });
  return { deleted };
}
