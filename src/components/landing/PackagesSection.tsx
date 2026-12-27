import { useTranslations } from "next-intl";
import { PACKAGE_IDS, PACKAGES } from "@/lib/packages";
import type { PackageId } from "@/types/dashboard";
import { MoreLink } from "./MoreLink";
import { SEATING, SHARED } from "./package-rows";
import { PackagesTable } from "./PackagesTable";
import {
  PACKAGE,
  PACKAGE_LIST,
  PACKAGE_MARK,
  PACKAGE_ROW,
  PACKAGES_GRID,
  SECTION_TITLE,
} from "./styles";

type Row = { text: string; bold: boolean };

/**
 * Packages, after Templates: from `lg` the three packages side by side (below
 * it one table, `PackagesTable`, so all three stay in sight), each its
 * name, its price (Free's 0 RON) and one list that grows with the package,
 * its rows level across the columns like a table's (`PACKAGE`): the designs
 * it opens and what can be customised first (both bold), then
 * what every package has, then the seating. Each ends in a link to the
 * gallery filtered to it: the invitation picked sets the package. The note
 * under them says the prices are per event and the yearly Free invitation.
 */
export function PackagesSection() {
  const t = useTranslations("Landing.packages");
  const tPackages = useTranslations("Packages");

  const rows = (id: PackageId): Row[] => [
    { text: t(`designs.${id}`), bold: true },
    {
      text: t(id === "signature" ? "wordingSignature" : "wording"),
      bold: true,
    },
    ...SHARED.map((key) => ({ text: t(key), bold: false })),
    ...(PACKAGES[id].seating
      ? SEATING.map((key) => ({ text: t(key), bold: false }))
      : []),
  ];

  return (
    <section aria-labelledby="packages-title" className="px-6 pb-section">
      <div className="mx-auto max-w-[1100px]">
        <h2 id="packages-title" className={SECTION_TITLE}>
          <span className="block">{t("titleStart")}</span>{" "}
          <span className="block">{t("titleEnd")}</span>
        </h2>
        <div className={PACKAGES_GRID}>
          {PACKAGE_IDS.map((id) => (
            <article
              key={id}
              aria-labelledby={`package-${id}`}
              className={PACKAGE}
            >
              <div>
                <h3
                  id={`package-${id}`}
                  className="text-primary-800 landing-item"
                >
                  {tPackages(`${id}.name`)}
                </h3>
                <p className="mt-4 landing-price">
                  {PACKAGES[id].price}
                  <span className="ml-1.5 bar-caps [font-size-adjust:none]">
                    {t("currency")}
                  </span>
                </p>
              </div>
              <ul className={PACKAGE_LIST}>
                {rows(id).map(({ text, bold }) => (
                  <li key={text} className={PACKAGE_ROW}>
                    <span aria-hidden="true" className={PACKAGE_MARK} />
                    {bold ? (
                      <strong className="font-semibold text-primary-800">
                        {text}
                      </strong>
                    ) : (
                      text
                    )}
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <MoreLink href={`/templates?package=${id}`}>
                  {t(`browse.${id}`)}
                </MoreLink>
              </div>
            </article>
          ))}
        </div>
        <PackagesTable />
        <p className="mx-auto mt-[clamp(56px,6vw,80px)] max-w-[34rem] text-center landing-text">
          {t.rich("note", {
            b: (chunks) => <strong className="font-semibold">{chunks}</strong>,
          })}
        </p>
      </div>
    </section>
  );
}
