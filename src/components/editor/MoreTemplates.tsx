"use client";

import { useTranslations } from "next-intl";
import { LINK_TEXT } from "@/components/dashboard/styles";
import { Link } from "@/i18n/navigation";

/** The Design tab's way to the gallery, on an event being made: every template, simple or modular. */
export function MoreTemplates({ href }: { href: string }) {
  const t = useTranslations("DesignTab");
  return (
    <Link href={href} className={`${LINK_TEXT} self-start`}>
      {t("moreTemplates")}
    </Link>
  );
}
