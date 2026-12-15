# Vouchers

**Status:** an idea, not designed yet. Written 2026-12-15 so it isn't forgotten.

## The idea

A host can enter a voucher code at Checkout and pay less, or nothing, for their events.

## Where it fits

- **Checkout** (`src/components/create/Checkout.tsx`): a "Have a voucher?" field near the total. The
  total and each event's price follow the code once it is accepted.
- **Prices on the server:** a voucher must be checked and applied on the server, when the checkout is
  priced (the same place that will price a checkout by `cartPackages`), never only in the browser.
- **Payments** (`context/features/pending/payments.md`): depends on the payment provider. Some
  Merchant of Record providers have their own discount codes, which may be simpler than our own.

## Open questions

- Who are vouchers for: promotions, partners (venues, planners), apologies from support, gifts?
- What a voucher gives: a percentage off, a fixed amount off, a free package (e.g. one Standard
  event), or an upgrade?
- One event or the whole checkout? Can it be used with the year's free event?
- Limits: one use per account, a number of uses in all, an end date, a minimum order?
- Who makes them: an admin page (`context/features/pending/admin-page.md`) or the payment
  provider's dashboard?
- Does an upgrade later (Free → Standard → Custom) count against a voucher already used?
- Where are they stored, if they are ours: a new collection (ask before adding one, see
  `context/project-overview.md`).
- Refunds: a voucher order has no partial refunds, like every order; what happens to a voucher
  when an event is cancelled?
