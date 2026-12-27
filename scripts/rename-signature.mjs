/*
 * One-off: the Custom package became Signature (2026-12-21). Rewrites what a
 * real project already stored under the old id: an event's `package`
 * `custom` → `signature`, a payment's `product` `freeToCustom` /
 * `standardToCustom` → `freeToSignature` / `standardToSignature`.
 *
 * Run right after the release that renames it, once per project:
 *   node scripts/rename-signature.mjs <project-id>          (a dry run: counts only)
 *   node scripts/rename-signature.mjs <project-id> --write  (rewrites them)
 * Needs Google credentials for that project (`gcloud auth application-default login`).
 * Safe to run again: it only finds what is still old. Delete it once every project is done.
 *
 * The local emulators need nothing: `npm run emulators` seeds them fresh.
 */
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const [project, flag] = process.argv.slice(2);
if (!project || project.startsWith("-")) {
  console.error(
    "Usage: node scripts/rename-signature.mjs <project-id> [--write]",
  );
  process.exit(1);
}
const write = flag === "--write";

const db = getFirestore(initializeApp({ projectId: project }));

const PRODUCTS = {
  freeToCustom: "freeToSignature",
  standardToCustom: "standardToSignature",
};

const events = await db
  .collection("events")
  .where("package", "==", "custom")
  .get();
const payments = await db
  .collection("payments")
  .where("product", "in", Object.keys(PRODUCTS))
  .get();

console.log(
  `${project}: ${events.size} event(s), ${payments.size} payment(s) still on Custom.`,
);

if (write) {
  const writer = db.bulkWriter();
  for (const doc of events.docs)
    writer.update(doc.ref, { package: "signature" });
  for (const doc of payments.docs)
    writer.update(doc.ref, { product: PRODUCTS[doc.get("product")] });
  await writer.close();
  console.log("Rewritten.");
} else {
  console.log("Dry run: add --write to rewrite them.");
}
