import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { EventPageBar } from "@/components/dashboard/EventPageBar";
import { TitleRule } from "@/components/dashboard/EventPageHeader";
import { DeleteAccount } from "@/components/dashboard/settings/DeleteAccount";
import { CONTENT_WIDTH } from "@/components/dashboard/styles";
import { loadHostSummary } from "@/db/reads/dashboard";
import { loadHostLogin } from "@/db/reads/host";
import { isPast, TODAY_PARTS } from "@/lib/event";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Meta");
  return { title: t("settings") };
}

export default async function SettingsPage() {
  const [t, format, { events }, login] = await Promise.all([
    getTranslations("Settings"),
    getFormatter(),
    loadHostSummary(),
    loadHostLogin(),
  ]);
  /* Every event still to come and not cancelled keeps the account (checked again on the server). */
  const active = events
    .filter((event) => !isPast(event) && !event.cancelled)
    .map(({ id, title }) => ({ id, title }));

  return (
    <>
      {/* Home's date over Event settings' title; outside the `@container` below, so its width is main's. */}
      <EventPageBar
        label={format.dateTime(new Date(), TODAY_PARTS)}
        title={t("pageTitle")}
        look="settings"
      />
      <TitleRule />

      <div className={`@container mt-8 ${CONTENT_WIDTH.form}`}>
        <DeleteAccount login={login} activeEvents={active} />
      </div>
    </>
  );
}
