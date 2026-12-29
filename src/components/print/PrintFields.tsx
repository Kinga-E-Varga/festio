import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Banner } from "@/components/dashboard/Banner";

/** A print panel's fields; `locked` (a past or kept event), none can be changed and a line says why. */
export function PrintFields({
  locked,
  children,
}: {
  locked: boolean;
  children: ReactNode;
}) {
  const t = useTranslations("PrintPanel");
  return (
    <>
      {locked ? (
        <Banner
          tone="infoEdged"
          icon="info"
          title={t("locked")}
          className="mb-6"
        />
      ) : null}
      <fieldset
        disabled={locked}
        className="flex min-w-0 flex-col disabled:opacity-60"
      >
        {children}
      </fieldset>
    </>
  );
}
