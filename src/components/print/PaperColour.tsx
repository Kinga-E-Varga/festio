import { useTranslations } from "next-intl";
import { SwitchCard } from "@/components/editor/SwitchCard";

/** Coloured paper or white, on both print pages. */
export function PaperColour({
  tinted,
  onChange,
  className,
}: {
  tinted: boolean;
  onChange: (on: boolean) => void;
  /** The space under it. */
  className: string;
}) {
  const t = useTranslations("PrintPanel");
  return (
    <fieldset className={`flex flex-col ${className}`}>
      <legend className="mb-2.5 editor-heading">{t("paper")}</legend>
      <SwitchCard
        id="print-tinted"
        label={t("tinted")}
        checked={tinted}
        onChange={onChange}
      />
    </fieldset>
  );
}
