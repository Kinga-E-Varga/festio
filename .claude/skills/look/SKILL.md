---
name: look
description: See a page of the running dev server — measure elements, screenshot on request. Use when the user asks to see a page, or to find a visual bug that can't be placed from the code.
argument-hint: "[path] [--section id] [--style name] [--width 800,970] [--measure sel] [--shot]"
---

Run `npm run look -- $ARGUMENTS` (dev server on :3000). Options and examples:
`context/dev-tools/look.md`.

- Measure first (`--measure`): a few lines of text. Take `--shot` only to find what is
  wrong or when the user asks to see it, then Read the one file it prints.
- Several widths in one run: `--width 800,970,1200`.
