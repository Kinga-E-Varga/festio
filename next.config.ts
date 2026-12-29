import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import createNextIntlPlugin from "next-intl/plugin";
import { NO_ROUTE } from "./src/lib/domain";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** The page tests and the cost check build their own copy, into its own folder. */
const TEST_BUILD = Boolean(process.env.FESTIO_DIST_DIR);

/**
 * Routes that never reach a live site: `route.dev.ts` exists only on the dev
 * server (the template preview's tools), `route.testing.ts` only in the test
 * builds (`api/test/db-count`). Elsewhere Next doesn't see them as routes.
 */
function routeEndings(phase: string): string[] {
  return [
    "tsx",
    "ts",
    "jsx",
    "js",
    ...(phase === PHASE_DEVELOPMENT_SERVER ? ["dev.ts"] : []),
    ...(TEST_BUILD ? ["testing.ts"] : []),
  ];
}

const nextConfig = (phase: string): NextConfig => ({
  pageExtensions: routeEndings(phase),
  reactCompiler: true,
  /*
   * One 404 page for the whole app (`app/global-not-found.tsx`): with three
   * root layouts, a `notFound()` never reaches a `not-found.tsx` beside them.
   */
  experimental: { globalNotFound: true },
  /** The page tests build a second copy into `.next-test`, so it never meets `npm run dev`'s. */
  distDir: process.env.FESTIO_DIST_DIR ?? ".next",
  /* That copy skips the type check: `npm run build` already does it, and the tests need only the app. */
  typescript: { ignoreBuildErrors: TEST_BUILD },
  /**
   * Dev only: lets a phone on the same Wi-Fi load the dev server by the PC's
   * local address (home networks use 192.168.x.x or 10.x.x.x), and the
   * invitations load theirs at `<slug>.localhost:3000`.
   */
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.localhost"],
  /**
   * `public/` is served on its own, never from the server's packed copy
   * (`standalone`). A traced `public/` there (code that opens a file in it)
   * makes App Hosting skip copying the real one, and its files 404.
   */
  outputFileTracingExcludes: { "/*": ["public/**/*"] },
  /**
   * A file name that isn't in `public/` (`/missing.png`): the proxy skips
   * file names, so it would land on `[locale]` as a language and get Next's
   * own 404. After the files, before the routes, it goes to the 404 page.
   */
  /**
   * Hosts' photos are never indexed: `next/image`'s copies of them don't
   * carry the photo route's `noindex`, so it is added here, for both.
   * `images.minimumCacheTTL` stays at its default (4 hours), under the
   * photos' own `PHOTO_CACHE_SECONDS`, so an optimized copy ends with them.
   */
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex" }];
    return [
      { source: "/_next/image", headers: noindex },
      { source: "/api/photos/:path*", headers: noindex },
    ];
  },
  async rewrites() {
    /* A plain list runs after the files and before the routes. */
    return [{ source: "/:file((?!_next/).*\\.[^/]*)", destination: NO_ROUTE }];
  },
});

export default function config(phase: string): NextConfig {
  return withNextIntl(nextConfig(phase));
}
