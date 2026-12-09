# Current Feature: GDPR cleanup — the nightly deletion job

## Status

Completed

## Goals

- A nightly job (a scheduled Cloud Function) clears every event more than `GUEST_DATA_RETENTION_DAYS` (`src/lib/config.ts`, 60) past its date: the invitation card, replies, guest list, seating chart, counters and the event's Storage folder, everything under the event (`recursiveDelete`)
- Events are picked by calendar day on the event's own clock, never by a stored "delete on" date: `shiftDay(date, GUEST_DATA_RETENTION_DAYS) <= todayIn(timeZone, now)`. Postponing moves the deletion; changing the setting applies everywhere
- Never misses one: each run takes everything past the cutoff, not just today's; the event card is stripped to its leftover **last**, so a run stopped halfway is finished by the next
- Kept: the host's account, payment cards, and a tiny leftover of the event card (shown in past events, marked data deleted; no guest data, no images). The slug card stays blocked for one year
- The job reuses `src/db/writes/`: the rules that live only in the actions today (past, cancelled: `eventForRules` in `src/actions/event.ts`, the last `hostEvent` reads in an action) move into the writes, with one "past" on the event's clock (`todayIn`); the actions use the countdown worked out at read time
- A failed run shows in Error Reporting. Each run writes a status card (`jobs/cleanup`: last run, last success, failed nights in a row, last error) for the future admin console; no alert emails now, but one must be live before `festio-prod` (`database.md` step 12)
- Delete now and the job leave the same leftover: today's `leftoverEvent`, plus the coming / not-coming totals and `cancelled` with its date (message emptied)
- CI deploys the function to `festio-staging` with the rest

## Notes

- Spec: `context/features/pending/database.md` → "GDPR cleanup", Order step 8a, "Slug card" (the one-year block), "Error alerts".
- Part 1 of 2: account deletion is its own feature after this one (`database.md` → Order step 8b). Build "delete an event with everything in it" so 8b can reuse it.
- Large: ask about `/feature plan` first. Its tests fall under the test guards' extra rule: **the GDPR deletion job gets a separate agent that writes its tests from the spec alone, before the code exists** (`.claude/skills/feature/rules.md`).
- **Decided (2026-12-09):** the leftover (see Goals); no alert emails now, a status card instead, the alert before prod.
- **No Cloud Functions yet:** no `functions/` folder, none in `firebase.json`. This feature sets them up (region `europe-west4`, like everything else), adds them to the emulators for tests, and adds a functions deploy to `.github/workflows/staging.yml`. The deploy account `github-deploy` will need more roles for that (Cloud Functions, Cloud Scheduler, maybe Artifact Registry / Cloud Build): the owner adds them step by step in the terminal, like the CI setup; then list them in the workflow comment.
- Already there: `src/db/writes/delete-event.ts` and the `deleteEventNow` action (a host deleting one event now) — check what the job can share with it.
- Riding along, uncommitted, into this feature's commit: the last two close-outs (history lines, this file's reset), the workflow comment's 9th role (`storage.bucketViewer`) in `.github/workflows/staging.yml`, `database.md` → Do later item 11 (the CI's actions up to date) step 7 marked Done and step 8 split into 8a / 8b.
- Plan: `context/plans/gdpr-cleanup-the-nightly-deletion-job.md`
- Simplify: ran 2026-12-09
