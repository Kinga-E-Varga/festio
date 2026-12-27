# Key dates gets busy with a long history

## Problem

The Overview's Key dates timeline (`src/components/dashboard/DatesThatMatter.tsx`)
shows every step in the event's history as its own stop (`historyStops`,
`src/lib/event-history.ts`), next to today, the reply-form close, the event
and the retention date. Each cancel and each reopen is a stop. With two
cancels, the line has four extra stops, close together, and gets too busy to
read.

Found while building the event history (feature `keep-the-invitation-after-the-event`),
left for later.

## Idea

- Show only the latest cancel and reopen, or only the steps that still matter
  (say, the last cancel while the event is cancelled).
- Or fold the history into one stop ("Cancelled twice") with the rest under it.
- Or move the history out of the timeline into a short list under it.

## Open questions

- Which steps does a host still need on the timeline once the event is
  reopened: the whole history, or only what explains the current state?
