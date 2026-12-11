# Subdomain hosting

**Status: waiting for the domain.** `festio.eu` is bought near the end, once everything
else is done; this is one of the last features.

The code for invitation links on their own subdomain is built and tested
(`feat: invitation links on their own subdomain`, spec `context/features/subdomain-links.md`):
it works locally on `*.localhost`. What is left needs a domain we own: App Hosting's own
address (`…hosted.app`) can't have subdomains, and App Hosting adds a domain or issues its
certificate only after the owner verifies it. Until then, an invitation can't be opened by
its link on staging. No app code here, only settings, records and checks.

## Goals

- **Buy `festio.eu`** and manage its DNS.
- **Staging:** `staging.festio.eu` and `*.staging.festio.eu` point at the `festio-staging`
  backend, both added as domains in App Hosting (a `*.festio.eu` certificate covers one
  level only, so staging needs its own wildcard). Set `NEXT_PUBLIC_BASE_DOMAIN` to
  `staging.festio.eu` in `apphosting.staging.yaml`; the CI's smoke check reads it.
- **Prod** (with or after `festio-prod`, `production.md`): `festio.eu` and
  `*.festio.eu` point at the prod backend, both added in App Hosting. Prod needs no
  `NEXT_PUBLIC_BASE_DOMAIN`: the code defaults to `festio.eu`.
- **Firebase Auth's allowed domains:** `festio.eu` (and `staging.festio.eu` on staging)
  only, never the wildcard: hosts sign in on the base domain, guests never sign in.
- Explicit records (`festio.eu`, `www`, mail's MX) win over the wildcard, so email and the
  main site are unaffected.

## Who does what

As in the database plan's "Working together" (`context/features/database.md`): anything in a
Google console or at the domain registrar is the owner's, one small batch at a time, with
Claude saying exactly what to click or type. Claude writes the config files and checks each
step worked before the next. Staging is done first and checked before prod is touched.

## What gets set up

### Domains in App Hosting

Each backend gets two custom domains: the host app and the wildcard for invitations.

| Backend          | Host app            | Invitations           |
| ---------------- | ------------------- | --------------------- |
| `festio-prod`    | `festio.eu`         | `*.festio.eu`         |
| `festio-staging` | `staging.festio.eu` | `*.staging.festio.eu` |

`www.festio.eu` is added to the prod backend too, so it has a certificate; the app itself
redirects it to `festio.eu`. With `*.festio.eu` in place it may already be covered; check in
the console.

### DNS records

At the registrar, in the `festio.eu` zone. App Hosting shows the exact records for each
domain when it is added; copy them from there, never from this file.

- `festio.eu` and `www`: the records App Hosting gives.
- `*`: the wildcard, pointing at the prod backend.
- `staging` and `*.staging`: pointing at the staging backend.
- The records App Hosting asks for to prove the domain is ours and to issue the certificates
  (usually a TXT record, and for a wildcard a record under `_acme-challenge`).

Nothing is ever added per event.

**Check before adding:** if the zone has CAA records, they must allow the certificate
authority App Hosting uses, or the certificates never issue.

### Certificates

App Hosting issues them once the DNS records are seen; this can take from minutes to a day.
Nothing to buy or renew by hand.

### The base domain setting

`NEXT_PUBLIC_BASE_DOMAIN` is written into the browser code when the app is built, so on
staging it must be available at **build** time, not only at runtime.

### Firebase Auth's allowed domains

Firebase's own defaults (`localhost`, the project's `firebaseapp.com` and `web.app`) can
stay. Invitation subdomains are never added: nobody signs in on them.

## Checks once it's live

Staging first, then the same on prod.

1. `https://staging.festio.eu` opens the host app; sign in works (email and Google).
2. `https://<slug>.staging.festio.eu` (any staging event) opens its invitation with a valid
   certificate, styles and scripts loading.
3. An unknown name (`https://nobody-has-this.staging.festio.eu`) shows the invitation
   not-found page, not a certificate or DNS error.
4. **The app sees the real host name.** The proxy decides by the `Host` header; App Hosting
   runs on Cloud Run, which should pass it through unchanged. If an invitation subdomain
   shows the host app instead, this is why. Then log the request's `host` and
   `x-forwarded-host` once: if the real name arrives only in `X-Forwarded-Host`, `siteFor`
   in `src/proxy.ts` reads `x-forwarded-host ?? host` (safe: a faked header only shows
   the sender a public page).
5. A Protected invitation unlocks, and a guest reply sends.
6. The browser's dev tools: the login cookie on `staging.festio.eu` has no `Domain`, and is
   not sent to an invitation subdomain.
7. Every invitation-subdomain answer carries `X-Robots-Tag: noindex, nofollow`.
8. `www.staging.festio.eu` (and `www.festio.eu` on prod) redirects to the base domain.
9. Prod only: mail to `@festio.eu` still arrives.

## Open

- Where `festio.eu` is registered and who can edit its DNS.
- Whether `festio.eu` already has mail (MX) or other records to keep.
- Whether the registrar supports wildcard records and the `_acme-challenge` record App
  Hosting asks for. Most do; if not, the DNS moves to one that does (e.g. Cloudflare, DNS
  only, no proxying).

## Docs to update when done

- `context/features/database.md`: Links, and step 10 of Order, says the hosting side is done.
