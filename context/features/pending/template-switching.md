# Template switching for saved events

**Status: next after event making.** Split out of event making (discussed 2026-12-15). Payments
(`payments.md`) are needed for the upgrade part; until then it leads to "coming soon".

A host changes a saved event's template: from the editor's Design tab, or from the gallery.
What they changed carries over; nothing changes for guests until Save.

## Already in place (from event making)

- **Drafts** can change template: Use this template on a draft opens the editor on the new
  one. A draft moves with the editor's first write.
- **What carries over** (`DraftEditor`): Website to Website keeps every changed word and photo
  (`applyTemplate` in `src/modular/state.ts`); Card to Card the changed words of matching
  fields (`ownValues` in `src/lib/draft.ts`); always the envelope switch and the reply
  questions. The rest is the new template's samples and design.
- **The Website editor's Design tab** lists every Website template as its cover
  (`TemplatePicker`); picking one already uses `applyTemplate`. The Card editor has no list.
- **The event card already stores `templateId`**: no new fields needed.

## Goals

### Which templates an event can switch to

- **Covered by its package: switch freely.** Free event: the free Cards. Standard: any Card.
  Custom: anything, Card or Website (simple templates are open to Custom).
- **Needing a higher package: shown, marked with that package** (e.g. "Custom · 200 RON" on a
  Free event). Picking one says it needs an upgrade; until payments exist it leads to the
  same "coming soon" as Checkout. Packages only go up (core spec).

### The Design tab's Template section (both editors)

- The current template and **3 recommended** ones: same kind (Website in the Website editor,
  Card in the Card editor), sharing an occasion with the current one (the templates'
  `eventTypes`); the rest of that kind fills in if too few match.
- Under them, **More templates**: the gallery for this event.
- The Card editor gets the section too, at the top of its Design tab.
- The same section on a draft's editor, its More templates going to the gallery with the
  draft (`?draft=`).

### The gallery for a saved event

- Opened from More templates with the event on the address (like `?draft=`). Each card shows
  whether the event's package covers it.
- Use this template opens the event's own editor on the new template, what the host changed
  carried over (the same rules as drafts). Card ↔ Website only on a Custom event.

### Saving

- Save writes the new template and the new invitation together, with the usual "guests
  won't be notified" confirm while the invitation isn't Hidden.
- A new save that changes the event's `templateId`, checked on the server against the
  package (`ownEvent` inside the transaction, like the other host saves). Leaving the editor
  without saving leaves the event on its old template.

## Open

- A Website event moving to a Card (Custom only): the Website's photos are no longer used.
  Are they deleted from Storage at Save, or left for the nightly cleanup?
- Does the print layout follow the new template right away (a simple template's printable is
  the card itself)?
- Does the Overview or the dashboard say anywhere that the template changed, or is the new
  picture enough?
