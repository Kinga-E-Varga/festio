# Map — Invitation

The invitation, its editors and print. Part of `context/repo-map.md`.

## Invitation — `src/components/invitation/`

- `Invitation.tsx` — owns both the card and the reply panel (one tree per panel).
- `HostInvitationEditor.tsx` — host editing wrapper; `EditPanel.tsx` — the edit surface.
- `EditorFrame.tsx` — the editors' page: the invitation or sheet, and the labelled strip at its right edge (Save or Export, the panel's views, Quit; Save last in the phone's top bar); the side panel opens beside it (the strip's width is `--spacing-strip`). Shared by the simple and modular editors and the print page; `StripButton` is one strip button (also the preview's Finalize). `SidePanel.tsx` — the panel itself: the open view's title and an X, then the caller's fields.
- `RsvpPanel.tsx` / `RsvpForm.tsx` / `useRsvpForm.ts` — guest RSVP. `RsvpQuestion.tsx` — one question in the form, suggested or the host's own (text, yes/no, choice).
- `KeepsakeView.tsx` / `KeepsakeInvitation.tsx` — a past or kept invitation: the invitation alone, view only, reply form closed, no bar; its links open a new tab.
- `InviteNotice.tsx` — a guest page in the invitation's look standing in for it: `PasswordGate.tsx` (Protected), `FrozenNotice.tsx` (frozen). Its look (`NoticeLook`): `notice-look.ts` for a simple template, `src/components/modular/notice-look.ts` for a modular design. `useReplySend.ts` — a reply form's Send and its outcomes, shared by `RsvpPanel` and the modular RSVP section. A link whose event's data is deleted gets `MissingPage` (`src/components/MissingPage.tsx`, Festio's look) instead; an unknown or Hidden one, `invite/[invite]/not-found.tsx` (the same page).
- `ScaledStage.tsx` — scales the invitation to its container; `scale` given, it doesn't measure (the gallery). `stageScale` — the fit itself.
- `useInvitationSave.ts` — Save for both invitation editors: the confirm, then an optional `prepare` (the modular editor's photo upload), one save at a time, the version, the toast.
- `LanguageTab.tsx` — the Language tab, both editors: what it is for, a search, every language in its own box (named in its own language, A–Z), the current one ticked. The strip shows its code (EN) in place of an icon (`StripView.text`).
- `PanelTabs.tsx` — the Design / Content / Language tabs (`TABS`, `useTabViews` for the strip), shared by both invitation editors; the reply questions are in Content (a modular invitation's RSVP card, a simple one's Reply form card, after its Invitation card; both start closed).
- `PanelSwitch.tsx` — the side panel's on/off switch; `Switch`, the switch alone (`md`, `panel` on the Design tab's switch cards, or `sm` on Content's head bars).
- `DraftDate.tsx` — `DraftDateContext` (set by both editors on a draft only) and `DraftDateInput`: the event's date as a Content tab field until Checkout.
- `useGuestMessages.ts` — the words both editors' previews are drawn with, in the invitation's language.
- `useEditing.ts` — whether an editor's side panel is open: open on arrival where it sits beside the invitation, shut where it would cover it. The simple, modular and print editors.
- `styles.ts`, `icons.tsx` — local to invitations.

## Editor pieces — `src/components/editor/`

What every editor's side panel shares: the modular Design and Content tabs, the simple editor and the print panel.

- `TypePicker.tsx` — the Design tab's top, both editors: Type, the package a template needs (Free / Standard / Signature; on a draft with its price, `usePackageLabel`), then that package's templates as pictures; a template built the other way (`simple` / `modular`) opens its editor (`TypeChoice`; a draft's `switchTo` keeps each type's work in `Draft.kept`, a made event's `useTemplateLeave` carries it, `carry.ts`). On a Signature invitation it says "Started from <template>", none marked: a pick, the same one too, starts again from its look (`StartAgainDialog` asks first when the host changed theirs, `lookChanged`). On a made event only the templates its package covers, and on a paid one the Free templates listed under Standard (no Free choice: they cost the same there). `PackageUpgrades.tsx` — in a made simple invitation's Type when its package doesn't cover Signature, rolled out after its packages: a band per package above its own ("Upgrade to Standard", the difference at the right), to Event settings' package card.
- `carry.ts` — a made event's switch of type, in memory until Save: the type left (its unsaved card and photos), the language and questions, taken up by the other editor (`useCarried`), by the browser's Back too, each card with the language its words are in; dropped once the page is left, and `?template=` goes from the address at once; Save sends the other type's card along as `kept` (`keptToSend`).
- `ContentCard.tsx` — one Content card, both editors: its number and name on a bar, its fields rolling out under it.

- `styles.ts` — the bars' classes: `BAR_SURFACE`, `SECTION_CARD`, `SECTION_REVEAL`, `SECTION_NAME`, the mark (`MARK_SLOT`, `BOX_MARK`, `BOX_MARK_STROKE`, `BOX_GAP`), a style's band (`DESIGN_BAND`, `DESIGN_BAND_BUTTON`).
- `SectionBar.tsx` — a card's top row: its mark, its name, the arrow. `RollPanel.tsx` — `RollPanel` (rolls out what is under a bar) and `RollArrow` (its arrow, "Change" / "Close").
- `VariantBands.tsx` — choices in bands under a bar, the current one ticked (a section's styles).
- `PickCard.tsx` — a card whose bar rolls out a choice (the envelope's opening, print's card style). `SwitchCard.tsx` — an on/off card (print's background). `EnvelopeCard.tsx` — the Design tab's Envelope group (modular and simple editors). `MoreTemplates.tsx` — the Design tab's More templates link, to the gallery, on a draft's editor (both editors; the simple one shows the template's name above it).

## Print — `src/components/print/`

- `PrintFrame.tsx` — the page both kinds share: the editors' frame, the page's palette, Save (finished or not; leaving unsaved asks) and Export (saves too, then `downloadFile` gets the PDF: `context/map/printer.md`), the panel beside the paper, its fields locked on a past or kept event (`PrintFields.tsx`).
- **Simple:** `PrintEditor.tsx` — its state in the frame.
- `PrintPanel.tsx` — the print settings form; `PrintPreview.tsx` — the card, flipped or folded. `SimpleFront.tsx` (the event's own `Card`) and `Written.tsx` (the host's lines, the code and link) — its faces, on the page and in the PDF.
- **Signature:** a concertina card, four A6 landscape pages on one strip, printed on one side. The rules (what is offered, the start, a card that holds) are in `src/lib/concertina.ts`.
  - `ConcertinaEditor.tsx` — its state in the frame, and every page drawn once unseen to be measured. `ConcertinaPanel.tsx` — a card per page (`ContentCard`, one open at a time): what pages 2 to 4 hold (Event settings' radio list, `Choice`; one that can't be picked is greyed out over its reason), the card's text, each location's small line and start time (`VenueFields.tsx`), the helpful notes (`NoteFields.tsx`), the schedule's events (`ScheduleFields.tsx`), the contacts (`ContactFields.tsx`), the background. `ConcertinaPreview.tsx` — the strip folding open and shut, page 1 from `covers/` (`.strip*` in `globals.css`).
  - `covers/` — page 1: a print cover per online cover style, by its variant id (`index.ts`, `PRINT_COVERS`, with the `paper` the whole card's coloured paper takes from it). A new cover style needs one (`tests/lib/print-covers.test.ts`). Everything in it is in millimetres: Tailwind's spacing is 1 mm there and `text-mm-[…]` its text size (`.strip-cover`). `FitWords.tsx` shrinks the host's long words to their box; `Words.tsx`, `Drawing.tsx`, `date.ts`, `styles.ts` are shared.
  - `PaperPages.tsx` — the pages' layouts, one per choice. `paper.ts` — their look, "Classic": colours (`--paper-*`) and text styles, all in `em`. **Design changes go in these two.** `HostWords.tsx` — the card's own text, its lines kept whole. `onFontsLoaded.ts` — measures again once fonts are in: use it in anything that fits words. `useTitleFit.ts` — the helpful notes' titles, larger when the page has room. `usePaperFits.ts` — how far each page's lettering shrinks to fit, or that it can't.
- `FieldGroup.tsx` (settings that go together, under a title and a hint; Signature only), `Instructions.tsx`, `LineField.tsx`, `PaperColour.tsx` (coloured paper or white), `PrintedQr.tsx` (the code to the invitation, made on the page by `src/lib/qr.ts`) — shared by both kinds.

The PDF draws the same pieces flat, in `src/components/paper/`: `PaperSheet.tsx` (one page, bleed included), `SimplePaper.tsx`, `StripPaper.tsx`, `usePaperReady.ts` (fonts, photos and fits in), `plainShapes.ts`, `plainTiles.ts` (a repeated background laid out tile by tile, else it prints as a coarse picture) (masked drawings turned into plain shapes). `card-page.ts` — what a page holds, from the settings; `StripMeasure.tsx`, `StripCover.tsx` — page 1. Whatever touches a page's edge runs 3 mm past it.

Geometry (`.paper-*` for the PDF's; `.sheet`, `.sheet-view`, `.leaf`, `.flip`, `.fold`, `.sheet-form`) lives in `globals.css`.
