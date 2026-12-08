import { cookies } from "next/headers";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { AccountList } from "@/components/dashboard/AccountList";
import { AlertsList } from "@/components/dashboard/AlertsList";
import { CartList } from "@/components/dashboard/CartList";
import { LiveRefresh } from "@/components/dashboard/LiveRefresh";
import { SideNav } from "@/components/dashboard/SideNav";
import { eventStamp, stampWithoutData } from "@/lib/event-stamp";
import { orderEvents } from "@/lib/event";
import { PICKED_EVENT_COOKIE, toPickerEvent } from "@/lib/picked-event";
import { loadHostSummary } from "@/db/reads/dashboard";
import { loadHost } from "@/db/reads/host";
import {
  EmailConfirmedToast,
  VerifyEmailBanner,
} from "@/components/dashboard/VerifyEmail";

/**
 * The shell owns the drawer state, so it is a client component — but the nav
 * and three of the side panel's views are passed in as already-rendered server
 * output; the latest replies load when their view opens.
 */
export default async function DashboardLayout({
  children,
}: LayoutProps<"/[locale]/dashboard">) {
  // The event picked on an earlier visit, so the nav draws it straight away.
  const storedEventId = (await cookies()).get(PICKED_EVENT_COOKIE)?.value;
  /* `loadHost` is the summary's own read (cached): the banner costs nothing. */
  const [{ events: all, notices, bar }, host] = await Promise.all([
    loadHostSummary(),
    loadHost(),
  ]);
  const events = orderEvents(all, "active").map(toPickerEvent);

  return (
    <DashboardShell
      nav={<SideNav events={events} storedEventId={storedEventId} />}
      cart={<CartList />}
      alerts={<AlertsList notices={notices} />}
      account={<AccountList />}
      bar={bar}
    >
      <LiveRefresh
        stamps={Object.fromEntries(
          all.map((e) => [
            e.id,
            { all: eventStamp(e), noData: stampWithoutData(e) },
          ]),
        )}
      />
      {host.emailVerified ? null : <VerifyEmailBanner />}
      <EmailConfirmedToast />
      {children}
    </DashboardShell>
  );
}
