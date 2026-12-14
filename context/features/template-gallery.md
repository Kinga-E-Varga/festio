# Template gallery

The page where a visitor picks a template. It's step 1 of event making
(`context/features/pending/event-making.md`), but a feature of its own, built first.

## Goal

Get people to the "this looks nice" moment in one click. No sign-in. Choosing the look is
part of the fun, and it's where the package differences show.

## Decided

- **Its own feature, built before event making.** It depends on nothing new: each card
  opens the template in the editor at `/templates/[id]`, which already works without
  sign-in or an event.
- **Every template, simple and modular, appears by itself.** Adding a template file is
  enough, as the template rules require: no list to update.
- **Built from what the templates already hold**: `name`, `package` and `eventTypes`
  (both `InvitationTemplate` and `ModularTemplate` have them).

### Where it lives

- **Its own page, `/templates`.** The dashboard's "New event" button (no action yet) opens
  it too.
- **The landing page gets a nav** (`LandingHeader`):
  - Wide screens and big tablets: in the middle of the top bar.
  - Phones: a side nav that slides out.
- **The nav item is called "Invitations"**, with a dropdown: **All, Wedding, Birthday,
  Christening, Kids' party.** A fixed list, the kinds that matter most for now; more can be
  added later. Picking one opens `/templates` with that filter already on (e.g. Wedding →
  only wedding templates). All opens it with no filter.
- **Before going live, each of the four kinds has at least one template**, so no menu
  item opens an empty page. Today all three templates are for weddings only:
  Christening, Birthday and Kids' party have none.
- The filter is part of the address (e.g. `/templates?kind=wedding`), so the dropdown is
  plain links and a filtered page can be shared.

### The cards

- **A card shows the real invitation, scaled down**, not a screenshot. Pictures would be
  a second file per template and go stale whenever a template changes.
  - Simple: the whole card. Modular: its cover only (the first screen).
  - Under it: the name and the package badge. A click opens it in the editor
    (`/templates/[id]`).
- **Kept light:**
  - The page reads no database (templates are code), so it's built ahead of time and
    served as a finished page.
  - Cards render only as they scroll into view, so their fonts and photos load only then.
    Fonts are the page's main weight.
  - No motion: covers are still, photos load lazily.
  - Every card is the same size, so a fixed CSS scale, not `ScaledStage`'s measuring.
- New work: a "cover only" way to render a modular invitation.

### Filters

- **A filter bar of dropdowns** above the cards, one per filter (Event ▾, Type ▾, Price ▾,
  …), and a Clear link once anything is picked. On phones, one **Filters** button opens a
  panel that slides up with all of them.
- Every choice is in the address (`?kind=wedding&type=modular`), so the nav links and
  shared links land on the same filters.
- Built to take more filters later.
- **The filters:**

  | Filter | Options                                     | From                                |
  | ------ | ------------------------------------------- | ----------------------------------- |
  | Event  | every event kind, most popular first        | the template's `eventTypes`         |
  | Type   | Card, Website (more later)                  | the template's `kind`               |
  | Price  | Free, 100 RON, 200 RON                      | the template's `package`            |
  | Colour | 8 families, see below                       | new: a tag on the palette           |
  | Style  | 8 styles, see below                         | new: a tag in each template's file  |

  - Event: Wedding · Birthday · Christening · Kids' party · Engagement · Bachelor party ·
    Dinner party · Reunion. Not Other: that is every event, and no template needs it. The nav dropdown takes the first four, written once in
    the code.
- **Style:** Elegant · Romantic · Minimal · Modern · Playful · Rustic & natural · Botanical · Bold.
  - Up to 3 per template, in the template's own file. For a modular template, they describe
    how it starts out.
  - Bold covers the vivid, bright looks; pastel is covered by Romantic and the colours.
- **Colour:** Red · Pink · Orange · Yellow & gold · Green · Blue · Purple ·
  Brown, then Dark. Shown as swatches in the dropdown.
  - Up to 2 per palette: the families of its two main colours (accent and secondary),
    never the ground. White, cream and beige grounds are nearly everywhere, so they tell
    nothing.
  - **Dark** is never tagged: a template is in it when its palette's `scheme`
    is dark (a simple template sets `scheme` in its file).
  - The tag sits on the **palette**, not the template: a template's colour is its
    palette's. A simple template's palette is in its own file; modular templates share
    palettes from `src/modular/`, so a new template on a tagged palette needs no tagging.
  - Mood words (pastel, vivid) belong under Style, not Colour.
- Not a filter: photo vs illustrated.

### Public names

- **Card** for a simple template, **Website** for a modular one (RO: Card / Site, HU:
  Kártya / Weboldal), for now. Only the words the public sees; in the code they stay
  `simple` and `modular` (permanent ids).

### Price and order

- **A price badge** in a corner of each card: Free, 100 RON or 200 RON, the same wording
  as the Price filter. The name line adds its type: "· Card" or "· Website".
- **Ordered by name**, all packages mixed, so visitors see a variety.

## Later

- **Most popular first**, once there are real users: ordered by how many events use each
  template. Needs that count, which doesn't exist yet.
- More types beyond simple and modular, as new filter options.
