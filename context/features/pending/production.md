# Production (`festio-prod`)

**Status: close to launch.** After Payments (`payments.md`) and once the domain is bought
(`subdomain-hosting.md`). Split out of `context/features/database.md` (Order step 12, Do
later 10); the platform, environments and CI it builds on are described there.

## Before real data

- **The cleanup job's missed-nights alert is live:** through the admin console
  (`admin-page.md`), or a Monitoring alert if it isn't ready. The job writes its status to
  `jobs/cleanup` (last run, last success, failed nights in a row, last error).
- **Backups:** point-in-time recovery or scheduled backups, and delete protection on the
  database. Deleted data stays in backups and the recovery history until they expire (about
  7 days); the privacy notice says so.
- **A budget alert** of a few euros on the project (and check staging has one).
- **Prod data is never copied anywhere**, staging included (GDPR).

## The project

Set up like `festio-staging` (database plan, Order step 6), same region `europe-west4`,
Blaze plan.

- **Firestore:** the console suggested the database ID `default`, a named database the SDKs
  don't find (they use `(default)`). Create it with the CLI
  (`firestore:databases:create "(default)" --location europe-west4`). The free tier goes to
  the first database created while no free one exists, whatever its name: check
  `freeTier: true` (Firestore Admin API).
- **Storage rules:** run `deploy --only storage` interactively, or grant the Storage service
  agent's Firestore role by hand (on staging the deploy didn't offer it).
- **Functions (set up like staging, 2026-12-09, same commands):** the `festio-functions`
  account (`datastore.user` and `firebaseauth.admin` on the project, `storage.objectAdmin` on
  the Storage bucket only); `github-deploy` gets `cloudfunctions.developer`,
  `cloudscheduler.admin`, `artifactregistry.reader`, `firebaseextensions.viewer` and Service
  Account User on `festio-functions` (they run as it), on the default `…-compute` account
  (Cloud Build builds them as it) and on `<project>@appspot.gserviceaccount.com` (the CLI
  checks it before every functions deploy). The functions themselves never run as
  `…-compute`. Deploy the indexes before the function, or its first runs fail on the missing
  index. Image cleanup: 1 day.
- **Firebase CLI pitfalls met on staging:** a function's `serviceAccount` must be the full
  email (the `name@` shorthand reaches Cloud Scheduler as it is: 400 "invalid argument");
  and a deploy skips a function whose code hasn't changed, even when its last deploy failed
  halfway (name it, `--only functions:<name>`, to force it). A new account can take a
  minute before every service sees it.
- **The other roles of `github-deploy`:** as listed in `.github/workflows/staging.yml`'s
  comment.

## Releasing to prod

- The prod App Hosting backend has automatic rollouts off. A "Deploy to production" button
  in GitHub Actions starts a release, ideally with an approval step.
- Rules and indexes (Firestore and Storage) deploy in the same manual release as the app,
  so rules and code always match.

## Email links' action URL (was Do later 10)

Firebase lets no project set the custom action URL itself any more
(`EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED`); its support sets it on request. Once `festio-prod`
exists, ask once for both projects: the steps and the message are in
`context/fixes/pending/email-links-firebase-page.md`. Then check each project's email opens
`/auth/action`.

## Domain

`festio.eu` and `*.festio.eu` on the prod backend: `subdomain-hosting.md`.

## Error alerts

- **Server errors:** Google's Error Reporting, from day one; check new-error emails reach the
  owner.
- **Errors in guests' browsers:** Sentry's free plan, added once real guests use it.
