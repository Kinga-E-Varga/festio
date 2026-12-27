# Bespoke

**Status:** decided in outline, not designed yet. Written 2026-12-23. Not in the first public
release: the landing page doesn't show it until then.

## The idea

Bespoke is made-to-order design work: an invitation shaped for one host, either from their own
design or worked out together. Its price depends on the work: their own colours on an existing
design is cheap, a whole new invitation is expensive. It is quoted per job, not a fixed price.

## Not a fourth package

- The packages stay Free → Standard → Signature, the ladder of what a host can do. Bespoke is
  not a step on it: no fixed price, no column with a list.
- A Bespoke event is a **Signature event underneath** (sections, reply form, guest list, seating
  chart, print), with the design work on top. The package ids (`free`, `standard`, `signature`),
  upgrades and Checkout's prices don't change.
- This replaces the earlier meaning ("modular, locked: its own one-off sections, only on or
  off"); `context/project-overview.md` was updated 2026-12-23.

## Where it shows

- **Home page:** a line or small box under the three packages ("Want something made just for
  you? Let's talk"), to Contact. Not a column.
- **Pricing page:** the same offer under the comparison table.
- Both wait until Contact works (`context/features/pending/contact-page.md`).

## What has to exist first

1. **Contact** (`contact-page.md`): the way a host asks for a quote. Until it is built the link
   would lead to "coming soon".
2. **Private templates.** Templates are auto-discovered and appear in the gallery for everyone.
   A design made for one host (even their own colours on an existing one, which is also a new
   template file) must be usable by that event only: hidden from the gallery, the editor's Type,
   Create and other hosts' events. How (a flag in the template file, an owner, a separate
   folder) is open, and touches the template architecture's "one file, no registration" rule.
3. **Payment** (`payments.md`): the Signature package is paid in the app as usual; the design
   work is paid apart (e.g. invoiced). How exactly is open.

## Open questions

- How a host asks: the general Contact form, or its own form (event date, budget, what they
  want, a reference picture)?
- Payment of the design work: invoice, a payment link, or a custom line at Checkout?
- Does the host need a Signature event first, or does Festio make the event for them?
- Private templates: how a template is tied to one event or account, and who can see it.
- What happens to a bespoke template when its event is deleted: kept by Festio, deleted, or kept
  as a design to offer others with the host's consent?
- Changes after delivery: included rounds, then quoted again?
- Locked "one piece" Signature designs (sections only on/off, no styles, a tag in the gallery,
  the whole design locked, never single sections): set aside for now, an idea of its own.
