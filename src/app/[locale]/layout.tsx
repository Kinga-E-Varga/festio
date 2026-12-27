import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { HistoryTracker } from "@/components/HistoryTracker";
import { ReactGrab } from "@/app/ReactGrab";
import { PaletteSwitcher } from "@/app/PaletteSwitcher";
import { appFontClassName } from "@/app/fonts";
import "@/app/globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Meta");
  return { title: "Festio", description: t("description") };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/**
 * The root layout for every host-facing route (dashboard, editor, landing
 * page). Guest invitations (`maria-birthday-1657.festio.eu`, rewritten by
 * `src/proxy.ts`) are a separate root layout outside next-intl.
 */
export default async function LocaleRootLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  return (
    /* `data-scroll-behavior`: a new page opens at its top at once, though the home page's Learn more glides (`globals.css`). */
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      className={`${appFontClassName} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col text-sm">
        <NextIntlClientProvider>
          <ReactGrab />
          <HistoryTracker />
          {children}
          <PaletteSwitcher />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
