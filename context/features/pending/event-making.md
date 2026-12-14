# Event making

How a visitor goes from "just looking" to a real, saved event.

## Goal

Let people pick a template and play with the invitation **without signing up**. Once they
have put effort in, they are more likely to buy. Sign-up and payment come only when they
want to keep it.

## Decided

### The order

1. **Pick a template**: the gallery. A feature of its own, built first:
   `context/features/template-gallery.md`.
2. **Edit it**: the editor that `/templates/[id]` already opens with no sign-in and no
   event. No forms in front of it.
3. **Save**: ask only for what the event needs and the invitation can't supply (link
   slug, expected guests, visibility). Title, date and language are filled in from what
   they already typed.
4. **Sign in or sign up**: the draft becomes a real event.
5. **Pay**, if the template needs a paid package.

Why the details come last: every field before the invitation is a place where people
give up, and the date, names and kind would be asked twice.

### Guidance

- **A step strip** above each step's title, the same on every step, e.g.
  **1 Choose · 2 Make it yours · 3 Save & share**. Guidance inside the pages people
  already use, never a separate page of instructions. Its steps follow this flow once
  settled. The gallery (step 1) already says what to do: "Choose your invitation" and a
  line on what comes next.
- The dashboard's New event goes straight to the gallery.

### Saving

- **An event is saved only once it's paid for**, or right away when it's Free on a Free
  template. Until then the draft lives on the host's device. Paying itself (the provider,
  prices, the payment card): `payments.md`.

### Starting from a modular template

Modular templates need the **Custom** package. Some of this is built already: a modular
event stores its template id and its own invitation card (`invitation/content`), and
before its first save the editor starts from the template.

- **Templates are presets** (palette, font pair, sections + variants), made by us as a
  starting point. The host can change anything after picking one.
- **Picking a template copies its choices into the event.** The event stores the template
  id too, as what it started from, but its choices are its own: changing a template later
  never changes existing events.
- What the event stores:
  - the **template id** it started from
  - the **palette id**. Palettes can only be swapped whole, so storing the id is enough.
    Changing a palette's colours later changes every event that uses it.
  - the **font-pair id**
  - the **ordered list of sections with their variant ids**, ready for rearranging later
  - the content (invitation basics + each section's fields)
- **Never renamed:** template, section, variant, palette and font-pair ids. A template's
  display name can change freely. A template is never deleted while an event uses it.
- The event points at variant **code**. A fix to a variant reaches every event that uses
  it. A variant change must never remove a field that hosts have already filled in (same
  care as the core spec's "never break existing events").

## Open questions

- The draft before sign-up: on the host's device only (see Saving), or on the server too?
- When payment comes in, and what an unpaid event can do.
