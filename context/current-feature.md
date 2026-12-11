# Current Feature: Modular invitation for guests

## Status

Completed

## Goals

- **A modular event's link opens its invitation.** `invite/[invite]/page.tsx` today loads only simple templates (`loadEventTemplate(event, loadSimpleTemplate)`), so a modular event's link is a 404. It draws the saved modular card with `ModularInvitation`, as the host's editor shows it (sections, variants, palette, fonts, pattern, corners, photos, envelope), without the editor's buttons
- **The design is resolved on the server.** The page builds the state (`modularStart`), then `resolveDesign`, and sends only the resolved `ModularDesign` to the browser: not the whole library, and never `DEFAULTS` / `samples.ts`, which stay editor-only
- **Replies work as on a simple invitation.** The RSVP section sends through `sendReply`, with the host's questions (`resolveQuestions`, in the invitation's language). Today the modular `useReply` (`src/modular/sections/rsvp/reply.tsx`) shows Thank you at once and ignores the answer. It must wait for it and handle each outcome like `RsvpPanel.send`: sent → Thank you; `closed` / `paused` → the paused line instead of the form; `locked` / `notFound` → refresh; `tooMany` and a failed request → a message, the answers kept. Replies paused or closed when the page opens (`repliesPaused`, `replyWindow`) show the paused line from the start. In every RSVP variant (1, 3, the bands)
- **The modular paused card.** Where the form was, the Thank you card's box (same size and frame) with a `phone` icon on its disc, then `Rsvp.paused` in the style of the card's "Thank you!" line. Nothing else. Every RSVP variant
- **Simple, on a phone: Reply now stays when replies are paused or closed.** Today the bottom bar shows the paused line instead of the button. Now the bar keeps Reply now, and the tap slides the panel up with the paused line where the form would be. Wide screens stay as they are (the heading and the line, no button)
- **Password and cancelled pages in the modular look.** `PasswordGate` and `CancelledNotice` sit in `InviteNotice`, which takes a simple template's theme. A modular event gets the same box on its own palette, fonts and corners, still drawing none of the invitation's words
- **Cancelled page: title and message closer.** Today they're `gap-6` apart (`InviteNotice`'s gap); put them in one `gap-2` group, like `PasswordGate`'s title and hint. Simple and modular
- **The envelope's slide-out fits the whole page width** (guest page and editor), at every screen width: a `wide` cover (Olive Garden's) spans the screen, and past 1440px its sides were cut off in the pocket. No side cut any more (`strip.ts`)
- **Quit editor goes to the event's Overview** from the invitation editor (simple and modular) and the print page, wherever the host came from. Was history back, the Overview only as a fallback (`EditorFrame`). The template preview, with no event, still goes back
- **Photos load for guests** through `GET /api/photos/<event>/<photo>` (already public, cached, `noindex`)
- **Everything else stays as it is:** metadata (the title only once readable, "You're invited" in previews), `noindex`, Hidden → 404, deleted data → `MissingPage`, the simple page unchanged

## Notes

- Tests first, from this spec (`.claude/skills/feature/rules.md`, Test guards). `useReply`'s outcomes are UI; the page is covered by `npm run test:app`: a modular link opens (200, the cover's names in the page), Protected shows the password page, cancelled the host's message, Hidden 404, a reply reaches the guest list. `npm run cost` gets the modular guest page (expect the same reads as a simple one: event card + invitation card, both kept on the server)
- Seed: `test:app` needs a modular event with a saved card; check `seed/` for one first
- Read before starting: `context/map/modular.md`; the Next.js guides pinned in `context/ai-interaction.md` aren't needed beyond what the page already does
- **Open questions — ask one at a time, in plain text, before the plan:**
  1. ~~A modular event whose invitation was never saved but is Public~~ **Answered:** can't happen. An event is only created together with its invitation (the future event maker makes the host choose one first). No special page; the page keeps `modularStart`'s fallback as it is
  2. ~~The header's Reply button and the sections drawer~~ **Answered:** they work just as in the modular editor (both are part of `ModularInvitation`), nothing changes
  3. ~~The password and cancelled box in modular colours~~ **Answered:** the page is the invitation's own ground, `surface`, with the host's pattern when one is set and plain when not. The box is always `surface-alt`, with the host's corners (box, field, pill) and font pair. Mockup: `.superpowers/brainstorm/302124-1796980986/content/notice-pages-v3.html`
  4. ~~The envelope's tag~~ **Answered:** nothing from the event. The tag is the catalog's "Open me" in the invitation's language, coloured from the palette; the page only passes the saved card's envelope on/off
- Plan: `context/plans/modular-invitation-for-guests.md`
- Simplify: ran 2026-12-11
- Out of scope: the modular print layout, the seating chart, anything in the editor
