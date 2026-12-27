# Invitation editor fixes

**Status:** next, right after the landing page. Decided 2026-12-27, item by item. One branch, all of
it: nothing here is split off or left for later.

Found by a code review of "the invitation's language and type in the editor" (on `develop`, not
live). Read in the code, not yet reproduced: each fix starts with a test, or a try in the
browser, that shows the bug.

## Bugs

1. **Mixed languages.** Change the invitation's language, then switch type: untouched sample words
   stay in the old language and then count as the host's own. On a draft (`ownCard`, `DraftEditor`)
   and on a made event (`carriedValues` in `HostInvitationEditor`, `carriedState` in
   `ModularEditor`, `startingCard` in `invitations/[id]/page.tsx`).
   Fix: each kept or carried card remembers the language it was written in, and its samples are
   switched (`switchCardLanguage`, `switchModularLanguage`) when it is taken up again.
   **Needs a new field** on what is stored (`keptSchema`, `KeptCard`): ask before adding it.
2. **Signature preview half translated.** `ModularEditor` never wraps its preview in the chosen
   language's catalog, so the reply form's labels, the countdown and the envelope stay in the
   host's language. Fix: pass `guestCatalogs` and wrap it, as the simple editor does.
3. **Photo refused.** A saved simple invitation moved to a Signature design can't save a photo of the
   host's own: photos upload before the save, and `api/photos/route.ts` checks the saved template.
   The same for a carried modular card's photos (`keptToSend`). Fix: allow it when the event's
   package covers Signature.
4. **Checkout in two languages (rare).** Checkout makes the event, then fails; the host changes the
   language and tries again: the event keeps the old language. Fix: `finish-draft.ts` sends the
   language (and the template) with the invitation's save.
5. **First card stuck (rare).** The draft was removed in another tab: Continue does nothing. Fix:
   `begin` in `useDraftEditing` sends the host to `/create?draft=<id>`, as `flush` does.

## Side effects, decided

6. **A dead `?draft=` link can cost the real unfinished event.** It makes a new empty draft, the
   newest, so the next `/create` deletes the real one as older. One unfinished event at a time
   stays. Fix (`useCreateDraft`): still say that event is gone, then open the unfinished one there
   is; an empty one only when there is none.
7. **Back loses unsaved work** after a switch of type on a made event (`useCarried` forgets it).
   Fix: Back brings the unsaved changes with it, the same as picking the first design again.
   Leaving the editor for good ("Leave anyway") still drops them.
8. **Wrong design after a reload.** `?template=` stays in the address after a save or another pick,
   and puts that template's look over the saved one. Fix: the address doesn't remember a template
   once the editor is open; a reload shows the invitation as last saved (the browser warns about
   unsaved changes).
9. **The editor resets after a save** that moved it to another template (`key={template.id}`), and
   what was typed meanwhile is lost. Fix: a key that a save doesn't change.
10. **The simple preview restarts on a language change** to or from the host's own language: the
    envelope closes again. Fix: always render the `NextIntlClientProvider`.

## A Signature template is only where it started

A modular design is the host's own: its palette, fonts, pattern, corners, sections and words are
saved in full, and Olive garden can be changed until it looks like Coastal fun. The editor still
treats the template's name as the current design. Simple invitations are not affected: there the
template is the design.

- Keep saving the template's name with the event: the last one used. It tells our sample words from
  the host's own, and it is for the statistics.
- In the editor it reads "Started from Olive garden", and no template is marked as the current one.
- Picking any template, the one it started from too, starts again from that look. The host's own
  words stay. If the look was changed, it asks first.
- The new words in EN, RO and HU.

## Template statistics

To know which templates are liked, and maybe show the most popular ones.

- Counted by the last saved template of each event. Existing and closed events already keep it
  (`templateId`).
- A deleted event or account takes its name with it, so a deletion adds one to a plain counter for
  that template. The counter holds the template's id and a number, nothing else: no host, event or
  date.
- **Needs a new place in the database:** ask about its shape before adding it.
- Only stored for now; showing the numbers comes later (`context/features/pending/admin-page.md`).
- The privacy policy should say that the choice of template is used for statistics (to be checked
  with the Terms).

## Small, to confirm

- The back link of a past event's invitation (`KeepsakeView`, `BAR_LINK`) in the template page's
  style (`BACK_LINK`): it changes its look a little.
