# Repo Map

Where things live. Check here before searching the codebase.

**Read the area's map before working in it.** New details go in that map, not here.

| Area                                                                                                     | Map                           |
| -------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `src/app/` (pages, API routes), `src/proxy.ts`, `src/i18n/`, `messages/`                                 | `context/map/routes.md`       |
| `src/templates/`, `src/components/gallery/`                                                              | `context/map/templates.md`    |
| `src/components/invitation/`, `src/components/editor/`, `src/components/print/`                          | `context/map/invitation.md`   |
| `src/modular/`, `src/components/modular/`, `src/components/envelope/`                                    | `context/map/modular.md`      |
| `src/components/create/` (Create, the cart, Checkout, the template page)                                 | `context/map/create.md`       |
| `src/components/dashboard/`                                                                              | `context/map/dashboard.md`    |
| `src/components/landing/` (home page, site header and footer, Features)                                  | `context/map/landing.md`      |
| `src/components/auth/`, `src/actions/`, `src/lib/reauth.ts`                                              | `context/map/auth-actions.md` |
| `src/lib/`                                                                                               | `context/map/lib.md`          |
| `src/db/`, `seed/`, the Firebase config                                                                  | `context/map/db.md`           |
| `printer/` (the PDF service), how an Export goes                                                         | `context/map/printer.md`      |
| `tests/`                                                                                                 | `context/map/tests.md`        |
| `src/types/`, `src/mock/`, shared components, `art/`, `functions/`, `scripts/`, `.github/`, config files | `context/map/other.md`        |

## Know before you start

- **Three root layouts** in `src/app/`: the PDF service's `paper/`, the host app (`[locale]/`, next-intl, EN unprefixed, RO/HU under `/ro`, `/hu`) and the guest invitation (`invite/[invite]/`, outside next-intl, in the invitation's own language). `src/proxy.ts` sends an invitation's subdomain there.
- Host-app components import `Link`, `useRouter` and `usePathname` from `src/i18n/navigation.ts`, not from `next/`.
- `route.dev.ts` is a route only on `npm run dev`, `route.testing.ts` only in the test builds.
- All Tailwind theme config is in `src/app/globals.css`.
- Templates are found automatically: one file per template, no registration.
- `src/lib/config.ts` holds every tunable number (GDPR retention, reply cap, rate limits, …): never inline them.
- `src/db/` is server only, Admin SDK. Host actions go through `src/actions/host-save.ts`; the saves are in `src/db/writes/`.
- `firebase-admin` is in two `package.json` files, the root's and `functions/`'s: upgrade both together.
