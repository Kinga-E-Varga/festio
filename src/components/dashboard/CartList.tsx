import { CartDrafts } from "@/components/dashboard/CartDrafts";
import { loadHostOrNull } from "@/db/reads/host";
import { templatePackages } from "@/templates";

/**
 * The side panel's cart: events whose details are done, ready to check
 * out. They live on the device only, never in the database, so the list
 * itself is read in the browser; the server sends the templates'
 * packages, and when the host last used the free event (the prices).
 */
export async function CartList() {
  const host = await loadHostOrNull();
  return (
    <CartDrafts
      templatePackages={templatePackages()}
      freeEventAt={host?.freeEventAt?.getTime() ?? null}
    />
  );
}
