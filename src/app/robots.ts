import type { MetadataRoute } from "next";
import { BASE_DOMAIN, PRODUCTION_DOMAIN } from "@/lib/domain";

/**
 * `/robots.txt`: crawlers are kept off every site but the live one (staging,
 * dev). The live site allows everything, as with no file; invitations keep
 * their own `noindex`.
 */
export default function robots(): MetadataRoute.Robots {
  const live = BASE_DOMAIN === PRODUCTION_DOMAIN;
  return {
    rules: live
      ? { userAgent: "*", allow: "/" }
      : { userAgent: "*", disallow: "/" },
  };
}
