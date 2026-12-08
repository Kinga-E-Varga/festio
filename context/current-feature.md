# Current Feature: Staging public files

## Status

Completed

## Goals

- Files in `public/` (logos, icons, modular covers and drawings) answer 200 on staging, not 404
- Next.js never traces `public/` into the standalone build: `outputFileTracingExcludes` for every route in `next.config.ts`
- A local standalone build has no `public/` folder in `standalone/`
- The dev "Change photo" route (`api/dev/sample-photo`) still works on `npm run dev`
- An unknown file name (`/nothing.png`) still gets the 404 page
- `database.md`'s deploy Action plan checks a few `public/` files after each rollout
- Routes that are never live stay out of live builds: dev tools as `route.dev.ts` (only `npm run dev`), the cost check's `db-count` moved to `api/test/` as `route.testing.ts` (only test builds), through `pageExtensions` in `next.config.ts`

## Notes

- Spec: `context/fixes/staging-public-files.md` (cause, fix, done-when).
- Cause: the dev route writes to `public/modular/samples/`, so tracing puts a `public/` with those 6 photos into `.next/standalone/`; App Hosting's adapter skips copying any entry that already exists there, so the rest of `public/` never arrives.
- Local check: `FESTIO_DIST_DIR=<own folder> NEXT_PRIVATE_STANDALONE=true npx next build`, then look in `<folder>/standalone/`. That build adds its folder to `tsconfig.json`'s `include`: undo it and delete the folder afterwards.
- Simplify: ran 2026-12-08
- The staging check comes after `/feature complete` and a release (manual rollout from `main`).
