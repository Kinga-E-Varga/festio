# Current Feature: CI and staging deploys

## Status

Completed

## Goals

- A GitHub Action runs on every push to `main` only (`develop` gets nothing in CI): lint, build, `npm run test:rules`, `npm test`, `npm run test:app` and `npm run cost`
- A push that only changes notes (`context/`, `.claude/`, `.md` files) is skipped (`paths-ignore`)
- Only when every check passes, the Action starts the `festio-staging` rollout from `main` (App Hosting's automatic rollouts stay off)
- The same run deploys the Firestore and Storage rules and indexes to `festio-staging`, so rules and code always match
- After the rollout, a smoke check requests a few `public/` files on the backend (the logo, a modular cover) and fails unless each answers 200; `/nothing.png` still 404
- GitHub reaches Google Cloud without a key file (Workload Identity Federation), with only the roles the deploys need; the one-time console and GitHub steps written out for the owner
- A cost rise fails the run until fixed or accepted with `COST_UPDATE=1 npm run cost`

## Notes

- Spec: `context/features/pending/database.md` → "Deploying (CI/CD)" and Order step 7.
- Not part of this: the prod "Deploy to production" button and `festio-prod` (step 12).
- The emulators need Java, and the tests use the Firebase CLI from `node_modules` (`npx firebase`). Local Node is 24, like the backend.
- Backend: `festio-staging`, project `festio-staging`, region `europe-west4`, live branch `main`, environment `staging` (`apphosting.yaml` + `apphosting.staging.yaml`). `gcloud` is installed and signed in locally (`gcloud logging read` for the backend's logs).
- The first push to `main` with the Action is also the release that ships `fix: public files on staging…` (`e74bbb9`, on `develop`, not yet on `main`), so the smoke check proves that fix.
- Simplify: ran 2026-12-08
- Riding along, uncommitted, into this feature's commit: the last close-out (history line, this file's reset), the `database.md` step 6 tidy, and **`src/app/robots.ts` + `PRODUCTION_DOMAIN` in `src/lib/domain.ts`** (`/robots.txt`: `Disallow: /` everywhere but `festio.eu`). `robots.ts` is app code: it goes through this feature's full checks.
