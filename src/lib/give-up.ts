/**
 * Waits for best-effort work at most `ms`: "done" when it finishes in time,
 * "gaveUp" when it doesn't (it may still finish later, unwaited). A failure
 * in time is passed on.
 */
export async function giveUpAfter(
  work: Promise<unknown>,
  ms: number,
): Promise<"done" | "gaveUp"> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<"gaveUp">((resolve) => {
    timer = setTimeout(() => resolve("gaveUp"), ms);
  });
  try {
    return await Promise.race([work.then(() => "done" as const), limit]);
  } finally {
    clearTimeout(timer);
  }
}
