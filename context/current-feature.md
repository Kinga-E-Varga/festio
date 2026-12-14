# Current Feature: Shared editor pieces out of `modular/design/`

## Status

Completed

## Goals

One pure refactor, joining two pending fixes (`context/fixes/pending/modular-shared-styles.md`
and `context/fixes/pending/editor-cards-out-of-modular.md`). No change to how anything looks
or behaves.

- **One shared home for the editor pieces**, e.g. `src/components/editor/` with its own
  `styles.ts`, that `invitation/`, `modular/` and `print/` all import from. Nothing imports
  another feature's local `styles.ts` any more.
- **Move the shared styles** out of `src/components/modular/design/styles.ts`: `DESIGN_BOX`,
  `BOX_GAP`, `MARK_SLOT`, `BOX_MARK`, `BOX_MARK_STROKE`, `SECTION_CARD`, `SECTION_REVEAL`,
  `SECTION_NAME`, `DESIGN_BAND` (each only if used outside `design/`).
- **Move the shared components:** `RollArrow`, `RollPanel` (`RollOut.tsx`), `SectionBar`,
  `VariantBands`, and the cards every editor uses: `EnvelopeCard` (modular Design tab +
  simple editor), `PickCard` and `SwitchCard` (print panel).
- **Keep in `design/`** only what the Design tab alone uses (e.g. `DESIGN_BOX_BUTTON`).
- **Update every import** in `design/`, `content/`, `replies/`, `invitation/EditPanel.tsx`,
  `print/PrintPanel.tsx`, and the maps: `context/map/modular.md`, `context/repo-map.md`.

## Notes

- Today's importers from `design/` outside it: `invitation/EditPanel.tsx`,
  `modular/content/ContentTab.tsx`, `modular/replies/QuestionList.tsx`, `RepliesTab.tsx`,
  `replies/styles.ts`, `print/PrintPanel.tsx`. Grep each piece again before moving it
  (excluding the context folders).
- `SwitchCard` already imports `PanelSwitch` from `src/components/invitation/`: check the
  new folder doesn't create an import cycle with `invitation/`.
- Check in the browser afterwards:
  - simple editor's Design tab: envelope switch, the card opening rolling out;
  - modular Design tab: envelope, sections, a section's styles rolling out;
  - modular Content tab (a card's fields) and Form tab (a question's form);
  - print panel: card style, background switch.
- Pure refactor: `npm test`, `npm run build` and `npm run test:app` must pass unchanged
  (`test:app` because it touches `src/components/invitation/`).
- Small: no plan needed. Branch `fix/editor-shared-pieces`.
- Simplify: ran 2026-12-14
- Both notes moved from `context/fixes/pending/` to `context/fixes/` (done, kept).
