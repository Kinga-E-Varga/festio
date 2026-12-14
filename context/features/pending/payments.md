# Payments

**Status: waiting for the Merchant of Record to be chosen.** Split out of
`context/features/database.md` (Order step 11). Packages and prices: `context/project-overview.md`.

## Already in place

- The `payments/` card's schema (`src/db/schemas/payment.ts`) and its path (`src/db/paths.ts`).
- `firestore.rules`: no browser access to `payments`.
- Paying needs a verified email (decided with email verification, 2026-12-08).

## How it works

- A **Merchant of Record** sells the package: it handles tax worldwide, invoices, refunds and
  card details. Festio never sees card numbers.
- **Payment cards live outside the event folder** so they survive the 60-day deletion and an
  account's deletion: host, event ID, what was bought, amount, currency, date, the provider's
  order number, status (paid / failed / refunded). No guest data.
- **Only the server changes an event's package**, after the provider confirms the payment.
  The event's `package` is what has been bought; no paid flag. When an event is saved
  (only once it's paid for) and where its draft lives: `context/features/pending/event-making.md`.
- **Upgrades pay the difference.** In the provider's shop that's three products: Free →
  Standard, Free → Custom, Standard → Custom.
- **Regional pricing:** prices can differ by country, grouped into a few levels. Prices live
  in the provider's dashboard, not in our database; the pricing page asks the provider.
- **Secrets** (the provider's keys) in Secret Manager, never in the repo; the owner pastes
  them.

## Open

- The Merchant of Record: Paddle (safe, regional pricing built in), Creem (cheaper, younger,
  ask about regional pricing), Stripe Managed Payments (check it accepts sellers in your
  country). The price levels and currencies.
- Invoicing and your own books, to learn about with an accountant.
