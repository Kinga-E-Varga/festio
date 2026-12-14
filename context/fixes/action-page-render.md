# Actions on host pages render the page too

`loadLatestReplies` (the side panel's latest replies) costs one dashboard render on top
of its own reads: `npm run cost` → "panel: latest replies" went from 53 reads and 1
session check to 67 and 2, exactly the "page: dashboard home" row (14 reads, 1 check).

Found while building subdomain links. The test copy of the app used to start on
`127.0.0.1`, so Next sent every proxy rewrite back to itself over HTTP; that hop hid it.
It now starts on `localhost`, as in prod, and the baseline was accepted at the new
number.

## Likely cause

A Server Action is a POST to the page it runs on (`/dashboard`). next-intl rewrites
that to `/en/dashboard` inside the server, and the action answers with a fresh render of
the page as well as its own result. Prod most likely already pays this on every host
action.

## To check

- Whether it holds for every host action, not only this one (the cost report measures
  one).
- Why the render happens: whether the rewrite alone causes it, or the action asks for it.
- A fix that keeps the action's answer to its own data.

## Found (2026-12-14)

**Cause: next-intl's language cookie, not the rewrite.** The proxy sets `NEXT_LOCALE` on a
response when the request has none, or one of another language. Next hands a cookie set
in the proxy on to the request (`x-middleware-set-cookie`), and the first `cookies()` in
an action copies it in through the setter, which marks the action as having revalidated
(`pathWasRevalidated`). Next then sends the whole page back with the action's answer.
`/ro/dashboard`, which next-intl doesn't rewrite, rendered the page too.

Measured on the test app, `loadLatestReplies` posted to `/dashboard`:

| Cookie sent | Answer | Reads | Session checks |
| --- | --- | --- | --- |
| none | 74 KB, the page | 67 | 1 |
| `NEXT_LOCALE=en` | 5 KB, its own data | 53 | 1 |
| `en`, posted to `/ro/dashboard` | the page | 67 | 1 |

**Prod rarely pays.** Opening a host page sets the cookie (or sets it to that page's
language), so an action on the page carries a matching one. It pays only when they
differ, e.g. two tabs in different languages: each action flips the cookie and costs one
render. Not worth turning the cookie off for (it remembers a visitor's language).

**Fix (tests only):** the test helper `action()` (`tests/app/fetch.ts`) sends the host
page's `NEXT_LOCALE`, as a browser would. Baseline: "panel: latest replies" 67 → 53.
