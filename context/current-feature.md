# Current Feature: Editor language

Date and language leave the Create page. The language is the invitation's, so it lives in the invitation editor; the date is the event's, asked once when the editor first opens.

## Status

Completed

## Goals

- Create loses step 1 (date and language). Its steps: Choose an invitation → Event details → In your cart → Set up.
- A new event starts at once: Create with no draft makes one (language: the site's, no date yet); `?template=` goes straight into the editor with it.
- The first time a new draft's editor opens (no date yet), a card over the invitation asks for the event's date and the invitation's language, the site's to start with. After Continue it never comes back.
- Until Checkout the date is not locked: it also changes in the editor's Content tab (a Card's Date field, a Website's Date & time), on a draft only.
- The date then lives with the event: before Checkout in Event details (step 2, filled from that card, Change from the cart); a Checkout refused for a past date reopens that step. After Checkout, Event settings as now.
- The language lives only in the invitation editor: a Language tab on the editor's strip (a globe, after Design and Content; on a phone in the top bar), opening the side panel like the other tabs, on every language in bands, the current one ticked (more languages will come). Simple and modular editors, drafts and live events.
- Changing the language swaps the words the host hasn't changed (the template's samples) to the new language, and the suggested questions follow it; the host's own words stay. No warning.
- On a live event the language is saved with the invitation's Save (with its usual "guests won't be notified" confirm). Event settings loses the language field and its warning tick.
- The Form tab goes: the reply questions move into Content, in both editors. A Website's RSVP card holds them; a Card's Content is two cards like a Website's sections, Invitation (its fields) and Reply form, both closed at the start, (its fields and the questions). A Card's date reads like a Website's Date & time: the date, then Date format. The phone's top bar: Quit, Design, Content, Language, Save.
- **Type in the Design tab** (both editors). On a draft: Type (Card / Website, each with its price) then that type's templates as pictures; picking another type's template opens its editor. The draft keeps each type's work (the host's words, photos) until Checkout, so switching back loses nothing; only the type picked is saved. On a made event: the same Type and templates, without prices, only those its package covers (Custom: Card and Website), unsaved until Save; a Card whose package doesn't cover a Website shows its Upgrade at the difference in price (not on a frozen event). A save to the other type keeps the card it replaced (`kept` on the invitation, photos included), so switching back loses nothing; it goes when the event closes. Switching on a made event asks nothing: the unsaved work goes along (language, questions; the type left kept in the browser) and Save saves both types.
- An upgrade costs the difference between the packages, Event settings' Upgrade card included.
- Quit editor is called Quit (EN, RO, HU); Quit dashboard stays.
- All words in EN, RO and HU.

## Notes

- Decided with the user 2026-12-20. Built on its own branch before the landing page continues (`feature/landing-page` parked in a WIP commit, rebased onto `develop` after this).
- A view-only invitation (past, kept) has no Language tab.
- Simplify: ran 2026-12-20
