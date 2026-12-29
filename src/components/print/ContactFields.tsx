import { useTranslations } from "next-intl";
import { SwitchCard } from "@/components/editor/SwitchCard";
import type { PaperPerson } from "@/lib/concertina";
import type { ConcertinaSettings } from "@/types/print";
import { FieldGroup } from "./FieldGroup";

/** The contacts on the card: which of them are printed. */
export function ContactFields({
  settings: { hiddenPeople = [] },
  people,
  onPerson,
}: {
  settings: ConcertinaSettings;
  people: PaperPerson[];
  onPerson: (id: string, on: boolean) => void;
}) {
  const t = useTranslations("ConcertinaPanel");
  return (
    <FieldGroup title={t("people")} hint={t("peopleHint")}>
      <div className="mt-3 flex flex-col gap-2">
        {people.map(({ id, role, name, reach }, index) => (
          <SwitchCard
            key={index}
            id={`concertina-person-${index}`}
            label={[name, role].filter(Boolean).join(" · ") || reach}
            checked={!hiddenPeople.includes(id)}
            onChange={(on) => onPerson(id, on)}
          />
        ))}
      </div>
    </FieldGroup>
  );
}
