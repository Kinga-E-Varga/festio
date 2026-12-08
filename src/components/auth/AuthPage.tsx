import { getLocale } from "next-intl/server";
import { AuthForm, type AuthMode } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { loadActiveHostId } from "@/db/reads/session";
import { redirect } from "@/i18n/navigation";

/**
 * The sign-in and sign-up pages: one card on the page's ground. Signed in, it's the dashboard.
 * Revocation checked: a revoked session's save comes here, and must not bounce back.
 */
export async function AuthPage({ mode }: { mode: AuthMode }) {
  if (await loadActiveHostId()) {
    redirect({ href: "/dashboard", locale: await getLocale() });
  }
  return (
    <AuthShell>
      <AuthForm mode={mode} />
    </AuthShell>
  );
}
