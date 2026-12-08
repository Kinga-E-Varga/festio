import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import {
  AuthAction,
  ExpiredCard,
  type ActionMode,
} from "@/components/auth/AuthAction";
import { AuthShell } from "@/components/auth/AuthShell";
import { loadHostId } from "@/db/reads/session";
import { redirect } from "next/navigation";
import { LANGUAGES, type Language } from "@/lib/language";

type Props = PageProps<"/[locale]/auth/action">;

const MODES: readonly string[] = [
  "verifyEmail",
  "resetPassword",
] satisfies ActionMode[];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Meta");
  return { title: t("authAction"), robots: { index: false, follow: false } };
}

/**
 * Where Firebase's emails link to (the console's custom action URL): confirm
 * the email, or choose a new password. The link says which (`mode`), carries
 * the one-time `oobCode`, and the language the email was sent in (`lang`),
 * which the page follows.
 */
export default async function AuthActionPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  const one = (key: string) =>
    typeof query[key] === "string" ? query[key] : undefined;
  const [mode, oobCode, lang] = [one("mode"), one("oobCode"), one("lang")];

  if (lang && lang !== locale && LANGUAGES.includes(lang as Language)) {
    const kept = Object.entries(query).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    );
    /*
     * Always with the language's prefix, English's too: next-intl's
     * `redirect` leaves English bare, and a browser leaning Romanian or
     * Hungarian is then sent back to `/ro` or `/hu`, round and round. The
     * proxy takes `/en` off and remembers English.
     */
    redirect(`/${lang}/auth/action?${new URLSearchParams(kept)}`);
  }

  return (
    <AuthShell>
      {mode && oobCode && MODES.includes(mode) ? (
        <AuthAction
          mode={mode as ActionMode}
          oobCode={oobCode}
          signedIn={(await loadHostId()) !== null}
        />
      ) : (
        <ExpiredCard />
      )}
    </AuthShell>
  );
}
