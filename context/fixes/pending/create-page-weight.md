# Create page weight

## Problem

`/create` (and `/checkout`) send every template's small picture and facts to the browser
(`templateFacts` in `src/components/create/template-facts.tsx`), though a page shows only the
draft's template (Create) or the cart's (Checkout). It doesn't matter with today's few
templates; it grows with every one added.

Why it is like this: the drafts live in the browser (IndexedDB), so the server doesn't know
which template a draft uses when it draws the page. It sends them all, and the browser picks.

Noted 2026-12-15 in event making's edge cases, left until there are enough templates for it
to count. Same kind of problem as `gallery-page-weight.md`.

## Idea

- Send only the facts every page needs (id, name, kind, package: small), and draw a template's
  picture only once the browser knows which one it wants: e.g. the template id in the address
  (`?template=`, already there on Create's ways in), or a small server read for the picture.
- Or keep it in the page but lazy: pictures as separate requests, cached.

## Open questions

- When: at a set number of templates, or when the page's size is measured as too big?
- One fix for both pages and the gallery (a template's picture served on its own address)?
