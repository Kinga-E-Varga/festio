# Current Feature: Keep the invitation after the event

Hosts keep their invitation as a keepsake. Only the guest data is deleted after the event.

## Status

Completed

## Goals

- `GUEST_DATA_RETENTION_DAYS` (60) after the event, the nightly job deletes the guest data only: replies, the guest list, the seating chart.
- The invitation stays in the host's account: its content, design, photos and print settings.
- The host can view it and download the printable after the event.
- Two host actions, both once the event is past or cancelled: **Delete guest data** (what Delete now did: replies, guest list, seating; the event stays with its invitation) and **Delete event** (everything: the event card, invitation, photos, any guest data left; it disappears from the dashboard). Delete account deletes everything too.
- Kept with the guest data deleted: the event, its invitation, and the totals coming / not coming. Not the breakdowns (ages, diets, access): a small count can point to a person.
- The wording that says the invitation is deleted is changed to match: Checkout's Data and privacy box and the Overview's (`deletedBody`, `deletedBodyPast`, `deletedOn`). The guests' privacy notice on the reply form stays true as it is: it only talks about their name and answers.
- An event whose guest data is deleted still opens from Home: its name, the day it was held and the day its guest data was deleted; its invitation (view, print) when one was saved; Delete event. After Delete guest data the host lands on that Overview.
- **Revised 2026-12-16 — guest data and closing are two steps:**
  1. **Delete guest data** (the host, once the event is past — a cancelled one only once its day has passed, see "Reopen and old replies"; or Festio at `GUEST_DATA_RETENTION_DAYS`) deletes only the replies, the guest list and the seating chart. Nothing else changes: same link, invitation at its link, settings and editor open.
  2. **Closing**, only at `GUEST_DATA_RETENTION_DAYS` after the event (deleting the guest data first if it is still there): the invitation leaves its link, the link is blocked for `SLUG_BLOCK_DAYS` then freed, the editor locks, and the event is the keepsake on the dashboard (what the Overview shows today for a deleted event).
  3. _(Replaced by Freeze, see below.)_ **Reopen** works until the end of the event's own day, by the date as it is then; changing the date while cancelled (before that day starts, when the date locks) moves the deadline, the to-do and the 60-day mark with it. If the host doesn't change it in time, that's on them.
  4. _(Replaced by Freeze, see below.)_ **Editing stays on while cancelled** (a cancel is often a postponement: change the date, maybe Hidden, then reopen).
  5. **The guest list**, once its data is deleted, says "Guest data deleted by you / by Festio on {date}".
  6. **Key dates** list what happened: cancelled (by the host), reopened, guest data deleted (by you / by Festio).
- A cancelled event still ahead: its Overview's only to-do is a red one, "Cancelled on {date}", the time left to reopen and how to postpone; it opens Event settings. Cancelled tag and picker dot in the danger colour. (Done.)
- `context/project-overview.md` (GDPR, Lifecycle) says what is kept and what is deleted.

## Next: Freeze, and a past event read-only (decided 2026-12-16, to do)

Part of this feature, before `/feature complete`. Cancel works only until the
event's day, so a host who postpones without a new date has to guess one or
lose Reopen; and the guest data of an event cancelled far ahead stays until
60 days after its planned date, which can be years. "60 days" is
`GUEST_DATA_RETENTION_DAYS` throughout, never a second number.

### Freeze replaces Cancel

- **Words:** the host's word is **Freeze** / **Frozen**: the button, the
  status tag (today the red Cancelled tag), the to-do, Key dates ("Frozen",
  "Reopened"), the Overview line "Planned for {date}, but frozen on {date}."
  (`Event.cancelledFor`). The guest page shows only the host's note in the
  invitation's look, with no heading or label from Festio: the host says
  whether it is off or postponed. EN, RO, HU.
- **Freezing:** as Cancel today (password, a note), but only before the
  event's day starts: not on the day itself (today Cancel is allowed on it).
- **Guests** see the note for as long as the event stays frozen. Protected
  asks the password first; Hidden is "not found", as now. No replies.
- **A frozen event never closes** and never leaves its link: no keepsake, no
  link block, until the host reopens or deletes it.
- **While frozen the host edits everything but the date:** the invitation,
  print, Event settings (their usual warnings) and the guest list. The date
  shows locked: "Set a new date when you reopen." The invitation's Save skips
  the "guests won't be notified" confirm while frozen (guests only see the
  note).
- **Editing the note:** Event settings, "Cancel or delete" card: the frozen
  row shows the current note with Edit note (the Freeze form's field, filled
  in, Save and a step back, no password).
- **Guest list while frozen:** fully editable (phone replies, duplicates, one
  reply deleted on a guest's request). Once the guest data is deleted:
  "Guest data deleted by you / by Festio on {date}", changes refused until
  reopened (as today).
- **Delete guest data** (password): any time while frozen.
- **Festio deletes the guest data** of a frozen event 60 days after its
  latest freeze (confirmed 2026-12-16). Reopened before then, the freeze
  clock stops and the event follows the usual rule (60 days after its date).
  Guest data only: it doesn't close. A card not frozen stores
  `frozen: null`, so the job's date query leaves frozen events out (index
  `closedAt` + `frozen` + `date`); the freeze query finds each once.
- **Reopen any time** until Delete event. A short step:
  1. The date, pre-filled; required in the future when the old one has
     passed. If the date changes, a custom reply close goes back to the
     default (the day before the new date), and the step says so.
  2. With replies on record: keep them, or delete them and start fresh.
     Start fresh asks for the password, shows the Export placeholder
     (`ExportLink`), deletes the replies only (guest list and seating stay)
     and unlocks the questions (`answered` back to false). Only the reopen
     goes into the history.
  3. Guest data already deleted: no question; it reopens empty, coming / not
     coming from 0. The Reopen row says first that the replies and guest list
     are gone.
- **Replies box** once deleted: the info banner and the kept totals, as now.
  Festio's reason line says "60 days after you froze it" or "after the
  event", worked out from the dates (a Festio deletion before "60 days after
  the event" came from the freeze); no new field.
- **Retention date shown** (Event settings, Data and privacy, Key dates):
  while frozen, 60 days after the freeze; otherwise 60 days after the date.
- **Upgrade** hidden while frozen (Package card, the Overview's package box),
  back on reopen.
- **Home and the to-do:** a frozen event sits among the upcoming events with
  the Frozen tag, even past its original date. To-do: "Frozen on {date} —
  reopen with a new date when you're ready."
- **Delete event** any time while frozen; Delete account not blocked by a
  frozen event (as now).
- **Reuse accepted:** a frozen paid or free event reopened years later as a
  different event. Hard to tell from a postponement; a limit only if payments
  show abuse.

### A past event is read-only

From the day after the event (`pastOn`), not frozen, as for the keepsake:

- **Invitation:** view only (`KeepsakeView`, or the editor locked); the server
  refuses `saveInvitation` and photo uploads.
- **Print:** export only, nothing saved (`PrintEditor`'s `keepsake` path); the
  server refuses `savePrintSettings`.
- **Event settings:** read only, visibility included (the host chose it; the
  invitation leaves its link when the event closes anyway). The server
  refuses `saveEventSettings`. The "Cancel or delete" card stays.
- **Guest list:** editable until the guest data is deleted, as now.
- The Overview picture's Edit icon becomes View.

### Schema (decided 2026-12-16)

- Renamed: `frozen` on the card (was `cancelled`), history kind `"frozen"`,
  and the code names with them (`freezeEvent`, `FreezeEventForm`, …).
- The nightly job's second query (`dataDeleted == false`, `frozen.at <=`)
  gets a composite index `dataDeleted` + `frozen.at`, so each frozen event is
  read once, on the night its data goes.

### To do, in order

Step 1 built: `writeReopen(…, { date, freshStart })` refuses a date not
still to come with `datePast`; it clears `dataDeleted` and `dataDeletedAt`.
`writeFreezeMessage` saves the note. `refusePast` (`src/db/writes/event.ts`)
guards settings, invitation, photo and print saves.

Steps 2–4 built: `runCleanup` has a second query (`dataDeleted` +
`frozen.at`, index added, deploy it with the `closedAt` one); a frozen event
is never closed, only its guest data deleted. `deletionDate(event)` takes
`frozenOn`. `repliesView`'s deleted view carries `festioReason` ("event" |
"freeze") for a Festio deletion. Actions: `reopenEvent({ date, freshStart,
idToken? })` (token required for a fresh start), `saveFreezeMessage`.
A frozen event's guest data goes 60 days after its freeze only (the date
clock is not used for it).

Steps 5–7 built. `isReadOnly` (`src/lib/event.ts`) is the UI's read-only
rule (past and not frozen, or closed); a frozen event's status stays
`frozen` past its old date. Page tests: `tests/app/past-event.test.ts`.
Still to do: deploy both indexes to staging before the nightly job runs.

1. _(Done.)_ **Writes, test first** (`src/db/writes/`): Freeze refused on and after the
   event's day; Reopen any time while frozen, with the date (future when
   passed; reply close reset when it changes), after a data deletion too
   (clears `dataDeleted`, counts from 0), `freshStart` resetting `answered`;
   Delete guest data any time while frozen; settings refuse a date change
   while frozen; the note's own save; a past event refuses settings,
   invitation, photo and print saves.
2. _(Done.)_ **Nightly job — a separate agent writes its tests from this spec alone**
   (GDPR rule): frozen events deleted at the earlier of latest freeze + 60 /
   date + 60, never closed; past events closed as now. The new index.
3. _(Done.)_ **Lib, test first:** the retention date (the earlier of the two);
   `repliesView`'s Festio reason (freeze or event).
4. _(Done.)_ **Actions:** `reopenEvent` takes the date, `freshStart` and, for a fresh
   start, a fresh sign-in token; the note's edit; Freeze.
5. _(Done.)_ **UI:** the Reopen step (date, keep / start fresh with password and
   Export), the frozen row with Edit note, the locked date line, Upgrade
   hidden, no Save confirm while frozen, the guest page without Festio's
   heading, the Overview line, the to-do, Home's order, the Frozen tag, Key
   dates labels; a past event read-only (editor view, print export only,
   settings read-only, Edit → View icon).
6. _(Done.)_ **Words** EN / RO / HU; `context/project-overview.md` (Lifecycle, GDPR),
   `context/map/db.md`, `context/map/dashboard.md`.
7. _(Done.)_ `npm run test:app` pages: a frozen event's guest page (note only), a past
   event's editor and settings (view only).
8. Then the browser check, and `/feature complete`.

## Handoff for `/feature complete` (2026-12-16)

All 8 steps are built and the browser check is done (the user checked
everything). Last runs: `npm test` 567 passed, `npm run test:app` 68 passed,
`tsc` and lint clean. Not run yet: `npm run build`, `npm run cost`, the
simplifier review.

- **Cost report:** `npm run cost` may flag the nightly job's second query
  (`runCleanup`, frozen events by `frozen.at`) if the job is measured. If it
  fails, ask the user before `COST_UPDATE=1`.
- **Indexes to deploy to staging before the nightly job runs there:**
  `events`: `closedAt` + `frozen` + `date` (replaces `closedAt` + `date`,
  never deployed), and `dataDeleted` + `frozen.at`. Both in
  `firestore.indexes.json`.
- **Not part of this feature:** `context/fixes/pending/key-dates-busy-history.md`
  (untracked, older) stays out of the commit unless the user says otherwise.
- **Later, own feature:** a real Export (today a greyed placeholder in the
  delete rows and in Reopen's Start fresh).
- **Also in this branch, beyond the spec:** the shared banner
  (`src/components/dashboard/Banner.tsx`: `Banner`, `BannerText`; the old
  `event-editor/Banner.tsx` and `INFO_BANNER` are gone), and the event nav
  opening Event settings and Invitation for a past event (view only). A
  title-only banner is medium (500), a title over text semibold (600).
- **History line** (`context/history.md`): Freeze replaces Cancel; a past
  event is read only; Festio deletes a frozen event's guest data 60 days after
  its freeze; shared banners.

## Notes

- Decided 2026-12-16: keep the invitation at least until Festio has customers; a time limit can be added later. The guest data is still deleted.
- Today `deleteEventData` (`src/db/writes/delete-event.ts`) deletes the invitation and every upload with the guest data, and `leftoverEvent` strips the card. The nightly job (`runCleanup`) and the host's Delete now both use it. Delete account goes through `finishAccountDeletion`.
- After deletion, the link is blocked for `SLUG_BLOCK_DAYS` (365), so an old printed card never opens a stranger's invitation, then freed.
- Links (decided): the invitation stays open at its link as now until the guest data is deleted, reply form closed. Then it is the host's only, opened from the dashboard, never at the subdomain; the link is blocked for `SLUG_BLOCK_DAYS` and then freed, as now. No "thank you" page: out of scope.
- Delete (decided, revised 2026-12-16): Delete now becomes Delete guest data. Delete invitation is replaced by Delete event, which removes everything and the event leaves the dashboard; the confirm says what stays: payment records, the link name blocked for a year, the account's free-event mark. Deleted means gone: no "name and dates" page after Delete event.
- After the guest data is deleted (decided): the invitation is view only. The Overview offers View invitation (as guests saw it, inside the dashboard), Print (the print page as now, image download included) and Delete event. The editor is locked.
- The questions stay on the event card (`leftoverEvent` empties them today), so the reply form still draws as guests saw it. They hold no guest data.
- The invitation's own text can name people (special people, story, contact). It is the host's content, kept with the keepsake, and goes when the host deletes it.
- GDPR deletion job: its tests are written by a separate agent from the spec alone, before the code (`rules.md`, test guards).
- Fields (decided): `invitationKept` (the keepsake is there) and `dataDeletedAt` (when the guest data went: Delete now can be earlier than the 60 days) on the event card. No events exist yet, so there are no old leftovers to handle.
- Revision 2026-12-16, the data shape (all decided):
  - Field names (decided 2026-12-16): `dataDeleted` / `dataDeletedAt` stay for step 1, a new `closedAt` (`momentSchema.optional()`) for step 2; `isArchived` reads `closedAt`.
  - History (decided 2026-12-16): `history: { kind: "cancelled" | "reopened" | "dataDeleted"; at; by: "host" | "festio" }[]` on the event card, appended by each write; every cancel and reopen kept, in order.
  - Totals (decided 2026-12-16): the coming / not coming totals go on the `dataDeleted` history entry (`coming`, `notComing`); the live counts are zeroed with the data. Reopen clears `dataDeleted`, and replies count from zero. The keepsake and Key dates show the latest deletion's totals.
- Replies box and keepsake (decided 2026-12-16, built unless marked):
  - Once the guest data is deleted, the Replies box shows a banner (who, when, why; Festio's links the Terms) and the coming / not coming meter with the latest deletion's totals (0 if none on record). Reopened, it starts fresh as a live event.
  - The meter in _every_ deleted case, a cancelled event whose host deleted its data included (`repliesView`). (Done.)
  - Banner colour: always info. Data can't be deleted while an event can still be reopened, so the red case never happens; `DANGER_BANNER` removed. (Done.)
  - Every cancelled event's Overview event box says "Cancelled · it was planned for {date}" (`Event.cancelledFor`, in `EventWhen`), as the keepsake does. (Done.)
  - Keepsake (closed) page: the Overview's two columns — details (held on / cancelled for, old address crossed out, "Closed to guests", View invitation), picture with View and Print, package without upgrade; Replies, Key dates, Delete event box (`DeleteEventBox`).
  - Overview picture corner: Edit (View on a keepsake) and Print icons in the boxes' frame; Print for cards only.
- Reopen and old replies (built, **changed by Freeze below**: `writeReopen`'s `freshStart`, `ReopenChoice`; replaces "reopen after Delete guest data starts at zero"):
  - While a cancelled event can still be reopened (its day not passed), there is **no Delete guest data**: the row is gone from Event settings and `deleteOwnEventData` refuses it (`notAllowed`), test first. Delete event stays. Once its day has passed, Delete guest data works as for any past event.
  - The host can still edit or delete replies one by one in the guest list while cancelled.
  - **Reopen** with replies on record asks first: "{count} people replied before you cancelled. Keep their replies, or delete them and start fresh?" Keep → reopens as now. Delete → the replies go, then it reopens. With none, it reopens at once.
  - "Delete them and start fresh" deletes **only the replies**: the pre-loaded guest list and the seating chart stay (the host's own planning). Not a guest data deletion: no `dataDeleted`, no history entry beyond the reopen.
  - Follows: a cancelled event whose data is deleted can no longer be reopened, so the banner's red case ("while it can still be reopened") no longer happens; recheck the banner colour rule.
- Task 8 done: wording for the two steps (`pastBody`, `cancelledBody`, `deletedBody*`, `deleteEventBody`, `Create.deletedBody`), `context/project-overview.md`, `context/map/db.md`. Still to do: deploy the changed index (`closedAt` + `date`) before the nightly job runs on staging.
- Later, its own feature: a real Export for both delete rows (today a greyed placeholder): guest list and replies, seating chart and printable while the guest data is there; the printable after.
- Plan: `context/plans/keep-the-invitation-after-the-event.md`
- Simplify: ran 2026-12-16
