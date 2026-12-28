import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { INFO_SOFT } from "@/components/dashboard/styles";

/** The print panels' box of what to do with the files: the event editor's info colours, its edge and rule a shade lighter than its words. */
export function Instructions({ children }: { children: ReactNode }) {
  const t = useTranslations("PrintPanel");
  return (
    <div
      className={`flex flex-col rounded-ui border border-info-600 p-4 ${INFO_SOFT}`}
    >
      <p className="mb-3 border-b border-info-600 pb-2 text-center text-[12.5px] font-semibold">
        {t("instructions")}
      </p>
      {children}
    </div>
  );
}
