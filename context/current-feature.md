# Current Feature: Guest data export

## Status

Completed

## Goals

- **Export guest data** downloads one Excel file (`.xlsx`) with everything the host would lose when
  the guest data is deleted. On every package, Free included.
- **Sheet 1, Summary:** the same numbers as the guest page's Summary tab: coming, not coming, not
  replied yet, and the totals for each question (ages, diets, accessibility, the host's own).
- **Sheet 2, Replies:** one row per person, not per reply, so it sorts and filters. Columns: name,
  coming or not, who they replied with, date, Unknown / Duplicate tag, message, then one per
  question, archived questions last.
- **Sheet 3, Not replied yet:** the names on the guest list without a reply. Left out when the host
  doesn't use a guest list.
- A skipped question says "No answer"; one never asked stays empty.
- Headings and fixed words in the host's site language (EN, RO, HU); guests' own words as written.
- **Every export button downloads this same file** and is called "Export guest data":
  - the guest page's "Export replies" (today it does nothing)
  - the "Export all event data" alert and to-do of a past event (today it does nothing)
  - the greyed "Export data" links (`ExportLink`): Data and privacy, the Delete event box, Freeze or
    delete, reopening with the replies deleted
- It works any time until the guest data is deleted, on frozen and past events too. After that the
  button is gone, as now.
- With no replies and no guest list, the button is greyed out and says why.
- The host is told how it went: making it, downloaded, failed, too many exports.
- The texts that say to export the seating chart stop doing so until the chart is built.

## Notes

- Plan: `context/plans/guest-data-export.md`
- Simplify: ran 2026-12-29
- Agreed in chat 2026-12-29. `context/project-overview.md` is updated: v1 has two exports, the
  printable's PDF and this file.
- Excel, not CSV: a CSV can't hold several sheets, and Romanian and Hungarian letters often break
  when it is opened in Excel. No PDF: it can't be sorted or filtered.
- **Privacy:** made when the host clicks, for the event's own host alone, sent `no-store`, never
  stored and never logged.
- **Limit:** so many an hour per account, like the PDF, as each export reads every reply. The PDF's
  is `EXPORT_LIMIT_PER_HOUR` (20) in `src/lib/config.ts`. To settle in the plan: share it, or a
  number of its own.
- **To build on:** `loadGuests` (`src/db/reads/guests.ts`) gives the replies, list and questions;
  the file's numbers must come from the same code as the Summary tab (`src/lib/guests.ts`), never
  counted a second way. The PDF's route (`src/app/api/prints/[id]/route.ts`) and `downloadPdf` show
  the pattern for the check, the limit and the download.
- A guest's words are always written as text, never as a formula (a name or message starting
  with `=`).
- A message belongs to the whole reply: shown once, on its first person, not repeated on each row.
- The list on or off follows the event's own setting, as on the guest page (no Unknown tags and no
  third sheet when it is off).
- **Needs a small library** to write `.xlsx`; none is installed. The plan picks one.
- Seating wording to change is in `messages/{en,ro,hu}.json`, `keepBody` ("Export your guests, every
  reply and your seating chart"). Texts that only say what gets deleted stay.
- The seating chart adds its own sheet when it is built. Printing the seating plan is a separate
  feature.
- Tests first for the plain function that turns the guest data into rows (`src/lib/`). The route:
  another host's event, a signed-out visitor, deleted guest data, and the limit.
