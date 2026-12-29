# Map — The PDF service

`printer/`, a small Cloud Run service of its own that makes the printables' PDFs. Part of
`context/repo-map.md`.

- `server.mjs` — `POST /pdf` with `{ "path": "/paper/<event>?pass=<pass>" }`: opens that page of
  Festio in its own Chrome, waits until it is ready (`data-paper-ready`), saves it, cuts it to
  size and marks the cut line (`TrimBox`). It opens nothing but `ORIGIN`'s paper pages and keeps
  nothing.
- `Dockerfile` — Playwright's image, its version the one in both `package.json` files: upgrade the
  three together. `pdf-lib` is in the root's too, for the tests and `npm run printer`.
- On your machine: `npm run printer` (port 3200, `PRINTER_URL` in `.env.development`), beside
  `npm run dev`. Tests: `tests/printer/`, part of `npm test`; they need Chromium
  (`npx playwright install chromium`).

## How an export goes

1. Export saves the settings, then asks `POST /api/prints/<id>` (`src/lib/download.ts`).
2. The route checks the host, the event and the hour's limit (`EXPORT_LIMIT_PER_HOUR`), makes a
   pass for that one event (`paperPass`, `PAPER_PASS_SECONDS`) and asks the service
   (`src/lib/printer.ts`).
3. The service opens `/paper/<id>?pass=…` (`src/app/paper/`), the card drawn flat with its bleed by
   `src/components/paper/`. The same pass opens a closed event's photos to it.

## Setting it up, once per project

By someone who owns the project. `P` is its id, `N` its number; staging's are filled in. Each
command on its own.

Staging: done 2026-12-29; its budget alert was already there, $5 a month.

```bash
P=festio-staging
N=590690638556
ORIGIN=https://festio-staging--festio-staging.europe-west4.hosted.app

# 1. The service's own account. It gets no roles: it can reach nothing of Festio's.
gcloud iam service-accounts create festio-printer --project $P

# 2. Google's builder may build it.
gcloud projects add-iam-policy-binding $P --member serviceAccount:$N-compute@developer.gserviceaccount.com --role roles/run.builder --condition None

# 3. The first deploy (say yes if it asks to turn on a service or make a repository).
gcloud run deploy festio-printer --project $P --source printer --region europe-west4 --service-account festio-printer@$P.iam.gserviceaccount.com --no-allow-unauthenticated --concurrency 1 --max-instances 2 --min-instances 0 --cpu 2 --memory 2Gi --timeout 60 --set-env-vars ORIGIN=$ORIGIN

# 4. Only the app may call it.
gcloud run services add-iam-policy-binding festio-printer --project $P --region europe-west4 --member serviceAccount:firebase-app-hosting-compute@$P.iam.gserviceaccount.com --role roles/run.invoker

# 5. The releases deploy it from now on.
gcloud projects add-iam-policy-binding $P --member serviceAccount:github-deploy@$P.iam.gserviceaccount.com --role roles/run.sourceDeveloper --condition None
gcloud iam service-accounts add-iam-policy-binding festio-printer@$P.iam.gserviceaccount.com --project $P --member serviceAccount:github-deploy@$P.iam.gserviceaccount.com --role roles/iam.serviceAccountUser
```

6. A budget alert at $10 a month: Google Cloud console, Billing, Budgets & alerts, Create budget.

Its address is `https://festio-printer-<N>.europe-west4.run.app`: `PRINTER_URL` in that
environment's `apphosting.<environment>.yaml`.
