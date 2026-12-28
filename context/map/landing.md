# Map — Landing

The home page, the header and the Features page. Part of `context/repo-map.md`.

## Landing — `src/components/landing/`

- `LandingNav.tsx` — the bar's nav, at its left from `nav` up: Invitations and its dropdown (all, then `NAV_KINDS`, the four most popular, each opening the gallery filtered), Pricing, Contact; below it a menu button and the same links, with Home, in a nav sliding from the left.
- `LandingHeader.tsx` — the top bar of the home page, Features, the gallery, Create and Checkout (`TOP_BAR` and the bar's icon and link bundles in `dashboard/styles.ts`, shared with the template page): the links at the left, the logo in the middle (beside the menu button on phones). On the home page (`deep`, `.home-bar`) clear, the logo big under it, shrinking into it as the page scrolls (`HomeLogo.tsx`, `.home-logo` in `globals.css`). Its right end is `HeaderIcons.tsx`: cart (a dot when it isn't empty) and account, each opening `HeaderPopover.tsx` (what the dashboard's side panel shows for it, in a box under the icon), and Dashboard from `lg`; signed out, the words Sign in instead.
- The home page's sections, in order: `Hero.tsx` (the tagline, Create event, Learn more, the wolves: `HeroWolves.tsx`), `AboutFestio.tsx` (the seven steps: `StepSwipe.tsx`, `StepPicture.tsx`, their pictures in `AboutThings.tsx`), `TemplatesSection.tsx` (`TemplateCarousel.tsx`), `PackagesSection.tsx` (three columns from `lg`, `PackagesTable.tsx` below it; their shared rows in `package-rows.ts`), `GetStarted.tsx` (`GetStartedCall.tsx`: Create event and the monkeys, `GetStartedMonkeys.tsx`). All on the light lined ground (`Landing` messages).
- `useScrollPart.ts` — `--part` (0 to 1) as the page scrolls: the wolves apart, the monkeys together. `CarouselControls.tsx` — the arrows and dots of both carousels. `MoreLink.tsx` — a quiet link with an arrow (`MORE_LINK`).
- `Features.tsx` — the Features page's list (`AboutList.tsx`), its pictures `AboutThings`' too. `styles.ts` — local to the landing pages.
- `EventCreatedToast.tsx` (in `dashboard/`) — "Your event is ready." once, from `?created` (`CREATED_PARAM`), set by Create's last step.
- `AccountDeletedToast.tsx` — "Your account was deleted." once, from `?accountDeleted` (`ACCOUNT_DELETED_PARAM`), set by Settings.
- `SiteFooter.tsx` — the site footer (links, search, language switcher); the landing page only, dashboards have none.
