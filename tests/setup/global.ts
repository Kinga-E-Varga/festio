import { testEmulator } from "./guard";

/*
 * Runs once before the tests: refuses anything but the test emulator, then
 * empties it. Each test makes its own events, so nothing is cleared between them.
 */

export default async function setup() {
  const { host, project } = testEmulator(process.env, { auth: true });
  const url = `http://${host}/emulator/v1/projects/${project}/databases/(default)/documents`;
  const response = await fetch(url, { method: "DELETE" });
  if (!response.ok)
    throw new Error(`Emptying the test emulator failed: ${url}`);
  /* The test Auth emulator's logins too: the account deletions create and remove their own. */
  const authUrl = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/emulator/v1/projects/${project}/accounts`;
  const cleared = await fetch(authUrl, { method: "DELETE" });
  if (!cleared.ok)
    throw new Error(`Emptying the test Auth emulator failed: ${authUrl}`);
}
