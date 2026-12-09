import { onSchedule } from "firebase-functions/v2/scheduler";
import { runCleanup } from "@/db/writes/cleanup";

/*
 * Festio's Cloud Functions. Each is a thin wrapper: the work lives in
 * `src/db/writes/`, where the tests call it directly. Bundled from the repo
 * root by `npm run build:functions`.
 */

/**
 * The functions' own account, with only Firestore, the Storage bucket and
 * Firebase Authentication Admin (to delete logins): never the project's broad
 * default. Spelled out in full: the CLI hands the
 * `name@` shorthand to Cloud Scheduler as it is, which refuses it. The
 * project is the one being deployed to (set while the CLI reads this file).
 */
const FUNCTIONS_ACCOUNT = `festio-functions@${process.env.GCLOUD_PROJECT}.iam.gserviceaccount.com`;

/**
 * The nightly GDPR cleanup (`runCleanup`): it finishes accounts left marked
 * for deletion (events, then the login, then the card) and clears events
 * past their retention. A failed run throws, so Error Reporting logs it; its
 * status card keeps count of the nights in a row. No retries: the next night
 * catches up.
 */
export const nightlyCleanup = onSchedule(
  {
    schedule: "0 3 * * *",
    timeZone: "Europe/Bucharest",
    region: "europe-west4",
    serviceAccount: FUNCTIONS_ACCOUNT,
    timeoutSeconds: 540,
    retryCount: 0,
  },
  async () => {
    await runCleanup(new Date());
  },
);
