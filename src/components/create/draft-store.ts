import type { Draft } from "@/types/draft";

/** No IndexedDB here (private mode, an old browser): drafts can't be kept. */
export class DraftsUnavailable extends Error {
  constructor() {
    super("Drafts can't be kept in this browser");
    this.name = "DraftsUnavailable";
  }
}

/** Sent on `window` after every put or delete, so the cart follows in the same tab. */
export const DRAFTS_EVENT = "festio:drafts";

const DATABASE = "festio";
const STORE = "drafts";

let opened: Promise<IDBDatabase> | null = null;
let asked = false;
/* An editor's writes still running, maybe after it closed: reads wait for them. */
const writing = new Set<Promise<unknown>>();

/**
 * `work` (an editor's read-then-write) is waited for by every read that
 * starts before it ends, in this tab: a page opened right after the editor
 * closed reads the draft with its last edit, not the one before.
 */
export function whileWriting<T>(work: Promise<T>): Promise<T> {
  writing.add(work);
  const done = () => writing.delete(work);
  work.then(done, done);
  return work;
}

async function writesDone() {
  await Promise.allSettled([...writing]);
}

function open(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new DraftsUnavailable());
  }
  opened ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore(STORE, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new DraftsUnavailable());
  }).catch((error: unknown) => {
    opened = null;
    throw error instanceof DraftsUnavailable ? error : new DraftsUnavailable();
  });
  return opened;
}

/** One request on the store, the answer when its transaction is done. */
async function run<T>(
  mode: IDBTransactionMode,
  make: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await open();
  return new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(STORE, mode);
    const request = make(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function announce() {
  window.dispatchEvent(new Event(DRAFTS_EVENT));
}

/** Every draft, the newest edit first. */
export async function listDrafts(): Promise<Draft[]> {
  await writesDone();
  const all = await run(
    "readonly",
    (store) => store.getAll() as IDBRequest<Draft[]>,
  );
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

/** One draft. `inWrite`: the read inside a `whileWriting` work, which mustn't wait for itself. */
export async function getDraft(
  id: string,
  { inWrite = false }: { inWrite?: boolean } = {},
): Promise<Draft | null> {
  if (!inWrite) await writesDone();
  const found = await run(
    "readonly",
    (store) => store.get(id) as IDBRequest<Draft | undefined>,
  );
  return found ?? null;
}

/** Saves the draft, its `updatedAt` now. The first save asks for persistent storage, its answer ignored. */
export async function putDraft(draft: Draft): Promise<void> {
  if (!asked) {
    asked = true;
    void navigator.storage?.persist?.().catch(() => {});
  }
  await run("readwrite", (store) =>
    store.put({ ...draft, updatedAt: Date.now() }),
  );
  announce();
}

export async function deleteDraft(id: string): Promise<void> {
  await run("readwrite", (store) => store.delete(id));
  announce();
}
