import { Timestamp } from "firebase-admin/firestore";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { parseCard, parseSnap } from "@/db/reads/parse";
import { eventSchema, type EventDoc } from "@/db/schemas/event";
import { jobStatusSchema, type JobStatus } from "@/db/schemas/job";
import { finishAccountDeletion, markedAccounts } from "@/db/writes/account";
import { closeEvent, deleteGuestData } from "@/db/writes/delete-event";
import { GUEST_DATA_RETENTION_DAYS } from "@/lib/config";
import { addDays, shiftDay, todayIn } from "@/lib/event";

/*
 * The nightly GDPR cleanup, two jobs. Every event more than
 * GUEST_DATA_RETENTION_DAYS past its date, on its own clock, is closed
 * (`closeEvent`: its guest data deleted if still there, the card stripped to
 * the keepsake, the link blocked). A frozen event is never closed: only its
 * guest data goes (`deleteGuestData`), the retention window after its latest
 * freeze. Nothing stored says when:
 * postponing moves it, a new setting applies to all. And every account left
 * marked for deletion, because the host's own delete stopped halfway, is
 * finished (`finishAccountDeletion`).
 */

/** The zone whose day starts first: no event's day is ahead of it. */
const FURTHEST_AHEAD = "Pacific/Kiritimati";

/** More than the widest gap between two zones' days, so a freeze query misses none. */
const ZONE_SPREAD_DAYS = 2;

/** The longest error message kept on the status card. */
const ERROR_MAX = 500;

type Failure = { id: string; error: unknown };

/** What the night does to an event: close it, or (frozen) delete its guest data only. */
type Step = "close" | "guestData";

/** The events to clear now, and the cards that couldn't be judged. */
type DueEvents = { due: Map<string, Step>; failures: Failure[] };

/** Due once the event's own today is the retention window past `day`. */
function isDue(day: string, timeZone: string, now: Date): boolean {
  return shiftDay(day, GUEST_DATA_RETENTION_DAYS) <= todayIn(timeZone, now);
}

/**
 * What the night does to one card, if anything: an open event is closed the
 * retention window after its date; a frozen one never closes, its guest data
 * goes the retention window after its freeze (always before its date's).
 */
function stepFor(event: EventDoc, now: Date): Step | undefined {
  if (event.closedAt) return undefined;
  if (!event.frozen) {
    return isDue(event.date, event.timeZone, now) ? "close" : undefined;
  }
  if (event.dataDeleted) return undefined;
  const frozenOn = todayIn(event.timeZone, event.frozen.at.toDate());
  return isDue(frozenOn, event.timeZone, now) ? "guestData" : undefined;
}

/**
 * Every event due now, not just today's, so a missed night is caught up.
 * Two queries: open events not frozen by date, and frozen ones with their
 * guest data by freeze, so a frozen one is read once, on its night. Each takes the widest day anywhere; each card is then judged on
 * its own clock. A card failing its schema can't be judged: a failure.
 */
async function dueEvents(now: Date): Promise<DueEvents> {
  const latest = shiftDay(
    todayIn(FURTHEST_AHEAD, now),
    -GUEST_DATA_RETENTION_DAYS,
  );
  const frozenBy = Timestamp.fromDate(
    addDays(now, ZONE_SPREAD_DAYS - GUEST_DATA_RETENTION_DAYS),
  );
  const [byDate, byFreeze] = await Promise.all([
    db
      .collection(paths.events)
      .where("closedAt", "==", null)
      .where("frozen", "==", null)
      .where("date", "<=", latest)
      .get(),
    db
      .collection(paths.events)
      .where("dataDeleted", "==", false)
      .where("frozen.at", "<=", frozenBy)
      .get(),
  ]);
  const due = new Map<string, Step>();
  const failures: Failure[] = [];
  for (const card of [...byDate.docs, ...byFreeze.docs]) {
    if (due.has(card.id)) continue;
    const event = parseCard(eventSchema, card.ref.path, card.data());
    if (!event) {
      failures.push({ id: card.id, error: new Error("fails its schema") });
      continue;
    }
    const step = stepFor(event, now);
    if (step) due.set(card.id, step);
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
  accountsDeleted: number,
  firstError?: string,
): Promise<void> {
  const ref = db.doc(paths.job("cleanup"));
  const before = parseSnap(jobStatusSchema, await ref.get());
  const at = Timestamp.fromDate(now);
  const status: JobStatus =
    firstError === undefined
      ? {
          lastRunAt: at,
          lastSuccessAt: at,
          failedRuns: 0,
          deleted,
          accountsDeleted,
        }
      : {
          lastRunAt: at,
          lastSuccessAt: before?.lastSuccessAt,
          failedRuns: (before?.failedRuns ?? 0) + 1,
          lastError: firstError,
          deleted,
          accountsDeleted,
        };
  await ref.set(status);
}

/** What one step of the night did: how many it cleared, and what failed. */
type StepResult = { done: number; failures: Failure[] };

/**
 * The accounts left marked for deletion, each finished on its own. A failed
 * query is one failure: the events step runs anyway.
 */
async function finishMarked(now: Date): Promise<StepResult> {
  let marked: string[];
  try {
    marked = await markedAccounts(now);
  } catch (error) {
    return { done: 0, failures: [{ id: "the account query", error }] };
  }
  const failures: Failure[] = [];
  let done = 0;
  for (const uid of marked) {
    try {
      await finishAccountDeletion(uid, now);
      done += 1;
    } catch (error) {
      console.error(`Cleanup: account ${uid} failed`, error);
      failures.push({ id: uid, error });
    }
  }
  return { done, failures };
}

/**
 * One event's step for the night, judged again on its card as it is now: the
 * host may have changed it since the query (reopened it). True when it did it.
 */
export async function clearEvent(
  eventId: string,
  step: Step,
  now: Date,
): Promise<boolean> {
  const stillDue = (doc: EventDoc) => stepFor(doc, now) === step;
  return step === "close"
    ? closeEvent(eventId, now, "festio", stillDue)
    : deleteGuestData(eventId, now, "festio", stillDue);
}

/** The events past retention, each closed or (frozen) its guest data deleted on its own. A failed query is one failure. */
async function clearDueEvents(now: Date): Promise<StepResult> {
  let found: DueEvents;
  try {
    found = await dueEvents(now);
  } catch (error) {
    return { done: 0, failures: [{ id: "the event query", error }] };
  }
  const failures: Failure[] = [...found.failures];
  let done = 0;
  for (const [eventId, step] of found.due) {
    try {
      if (await clearEvent(eventId, step, now)) done += 1;
    } catch (error) {
      console.error(`Cleanup: event ${eventId} failed`, error);
      failures.push({ id: eventId, error });
    }
  }
  return { done, failures };
}

/**
 * One night's run: the marked accounts, then the events, each step going on
 * whatever the other did (their events go with them, so accounts first). The
 * run's status is written, then a run with any failure rejects, so Error
 * Reporting sees it.
 */
export async function runCleanup(
  now: Date,
): Promise<{ deleted: number; accountsDeleted: number }> {
  const accounts = await finishMarked(now);
  const events = await clearDueEvents(now);
  const failures = [...accounts.failures, ...events.failures];
  const [first] = failures;
  await writeStatus(
    now,
    events.done,
    accounts.done,
    first && failureText(first.id, first.error),
  );
  if (failures.length > 0) {
    throw new Error(`Cleanup: ${failures.length} failed`);
  }
  const result = { deleted: events.done, accountsDeleted: accounts.done };
  console.log("cleanup done", result);
  return result;
}
