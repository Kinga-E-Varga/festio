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

## Open questions

- The draft before sign-up: kept in the browser only, or on the server too?
- When payment comes in, and what an unpaid event can do.
