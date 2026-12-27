import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons";
import { PACKAGE_IDS as IDS, packageCovers, PACKAGES } from "@/lib/packages";
import type { PackageId } from "@/types/dashboard";
import { Link } from "@/i18n/navigation";
import { SEATING, SHARED } from "./package-rows";
import { MORE_LINK } from "./styles";

type Row = { key: string; text: string; bold: boolean; has: PackageId[] };

/**
 * Packages below `lg`, where three columns don't fit: one table, so all
 * three stay in sight. The names and prices across its head, then a row per
 * thing, its words across the width (the head smaller than the columns':
 * names 11.5px, the price's figures 15px tall, as `landing-price` sizes them), a tick or a dash under each package
 * (the rows of `PackagesSection`'s lists, the designs split one row per
 * package's, the design apart from the wording); a Browse link per package
 * under it, without the arrow (`MORE_LINK`), a word to a line (`w-min`),
 * so the three wrap alike. The middle column is the widest (44%), which
 * sets the outer two nearer the sides, the links' too.
 */
export function PackagesTable() {
  const t = useTranslations("Landing.packages");
  const tPackages = useTranslations("Packages");

  const rows: Row[] = [
    ...IDS.map((need) => ({
      key: `designs-${need}`,
      text: t(`table.designs.${need}`),
      bold: true,
      has: IDS.filter((id) => packageCovers(id, need)),
    })),
    { key: "wording", text: t("wording"), bold: true, has: IDS },
    {
      key: "design",
      text: t("table.design"),
      bold: true,
      has: ["signature"],
    },
    ...SHARED.map((key) => ({ key, text: t(key), bold: false, has: IDS })),
    ...SEATING.map((key) => ({
      key,
      text: t(key),
      bold: false,
      has: IDS.filter((id) => PACKAGES[id].seating),
    })),
  ];

  return (
    <div className="mx-auto mt-under-title max-w-[34rem] lg:hidden">
      <table className="w-full table-fixed border-collapse text-center">
        <caption className="sr-only">{t("table.caption")}</caption>
        <thead>
          <tr className="border-b border-primary-800/25">
            {IDS.map((id) => (
              <th
                key={id}
                id={`package-col-${id}`}
                scope="col"
                className="w-[28%] pb-5 align-top font-normal even:w-[44%]"
              >
                <span className="block text-[11.5px] text-primary-800 tagline-caps">
                  {tPackages(`${id}.name`)}
                </span>
                <span className="mt-2 block landing-price [--price-size:15px]">
                  {PACKAGES[id].price}
                  <span className="ml-1 bar-caps [font-size-adjust:none]">
                    {t("currency")}
                  </span>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        {rows.map(({ key, text, bold, has }) => (
          <tbody key={key} className="border-b border-primary-800/12">
            <tr>
              <th
                id={`package-row-${key}`}
                colSpan={IDS.length}
                scope="colgroup"
                className={`px-2 pt-3 pb-2.5 landing-text ${bold ? "font-semibold text-primary-800" : "font-normal"}`}
              >
                {text}
              </th>
            </tr>
            <tr>
              {IDS.map((id) => (
                <td
                  key={id}
                  headers={`package-row-${key} package-col-${id}`}
                  className="pb-2.5"
                >
                  {has.includes(id) ? (
                    <Icon
                      name="check"
                      strokeWidth={2}
                      className="mx-auto size-4 text-primary-800"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="mx-auto block h-px w-2.5 bg-primary-800/40"
                    />
                  )}
                  <span className="sr-only">
                    {t(has.includes(id) ? "table.included" : "table.missing")}
                  </span>
                </td>
              ))}
            </tr>
          </tbody>
        ))}
      </table>
      <div className="mt-6 grid grid-cols-[28fr_44fr_28fr] justify-items-center text-center">
        {IDS.map((id) => (
          <Link
            key={id}
            href={`/templates?package=${id}`}
            className={`w-min ${MORE_LINK}`}
          >
            {t("table.browse", { name: tPackages(`${id}.name`) })}
          </Link>
        ))}
      </div>
    </div>
  );
}
