# Current Feature: Noto Serif as a variable font

## Status

Completed

## Goals

- Noto Serif (`src/lib/fonts.ts`) loads as a variable font, like most of the other fonts: no `weight` list, so Google sends 16 files instead of 96
- Its weights in use (100–600, normal and italic) look the same
- The build downloads far fewer font files, so CI's builds (three per run) rarely meet a failed download

## Notes

- Why: the first CI run on `main` (`55bb80a`) failed at `npm run build` on Noto Serif: Turbopack's "Can't resolve '@vercel/turbopack-next/internal/font/google/font'" / "queries have exactly one entry", 96 errors, one per file. The same commit built fine in a throwaway run on GitHub's machines, with normal font addresses from Google: an intermittent failed download, which Turbopack reports this way (next.js discussion #81721). The page tests' build hit it locally too.
- Simplify: ran 2026-12-08
- After the release, the CI run on `main` is the check that it went through.
