# Current Feature: CI actions up to date

## Status

Completed

## Goals

- **Every action in `.github/workflows/staging.yml` on its latest major version:** `actions/checkout` (lines 32, 74), `actions/setup-node` (34, 76), `actions/setup-java` (40), `actions/cache` (46), all `@v4` today, and `google-github-actions/auth` (101), `@v2` today. None left on Node 20, which GitHub is retiring; `setup-java@v4` gets no more updates
- **The workflow still does the same:** same checks, same staging deploy, same smoke check. Only an input a new major version renamed or dropped changes with it

## Notes

- From `context/features/pending/database.md`, "Do later" item 11 (`chore/`, before `festio-prod`, step 12). At `/feature complete`, mark it there `Done (<commit message>)`.
- Look up each action's latest major version and its release notes for breaking changes (renamed inputs, new defaults) before editing; don't guess the numbers.
- Changes only `.github/`, outside the app, but the Commits rules don't exempt `.github/`: run the usual set before the commit.
- Proof it works: GitHub's own run on the next push to `main` (a release) shows whether the Node 20 warnings are gone and the deploy still passes. Nothing here can check that locally; say so at close-out rather than claiming it works.
- Simplify: ran 2026-12-10
- Riding along, uncommitted, into this chore's commit: the simplify-follow-ups close-out (history line), `simplify-follow-ups.md` moved to `context/fixes/`, `database.md` step 10 reworded and its Links path fixed, and the new `context/features/pending/subdomain-hosting.md`.
