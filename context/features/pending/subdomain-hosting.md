# Subdomain hosting

**Status: waiting for the domain.** `festio.eu` is bought near the end, once everything
else is done; this is one of the last features.

The code for invitation links on their own subdomain is built and tested
(`feat: invitation links on their own subdomain`, spec `context/features/subdomain-links.md`):
it works locally on `*.localhost`. What is left needs a domain we own: App Hosting's own
address (`…hosted.app`) can't have subdomains, and App Hosting adds a domain or issues its
certificate only after the owner verifies it. Until then, an invitation can't be opened by
its link on staging.

## Goals

- **Buy `festio.eu`** and manage its DNS.
- **Staging:** `staging.festio.eu` and `*.staging.festio.eu` point at the `festio-staging`
  backend, both added as domains in App Hosting (a `*.festio.eu` certificate covers one
  level only, so staging needs its own wildcard). Set `NEXT_PUBLIC_BASE_DOMAIN` to
  `staging.festio.eu` in `apphosting.staging.yaml`; the CI's smoke check reads it.
- **Prod** (with or after `festio-prod`, `database.md` step 12): `festio.eu` and
  `*.festio.eu` point at the prod backend, both added in App Hosting. Prod needs no
  `NEXT_PUBLIC_BASE_DOMAIN`: the code defaults to `festio.eu`.
- **Firebase Auth's allowed domains:** `festio.eu` (and `staging.festio.eu` on staging)
  only, never the wildcard: hosts sign in on the base domain, guests never sign in.
- Explicit records (`festio.eu`, `www`, mail's MX) win over the wildcard, so email and the
  main site are unaffected.

## Checks

- On staging: an invitation opens at `<slug>.staging.festio.eu`, an unknown link shows the
  invitation-not-found page, the password screen unlocks, a reply sends.
- App Hosting runs on Cloud Run, which should keep the browser's `Host` header (the proxy
  decides by it): check it once on staging.
- `www.staging.festio.eu` (and `www.festio.eu` on prod) redirects to the base domain.
- Every invitation-subdomain answer carries `X-Robots-Tag: noindex, nofollow`.
