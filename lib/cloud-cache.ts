import { openDB, type DBSchema } from "idb";
import { z } from "zod";
import { bookKey, personalBook } from "./books";
import {
  cloudRecord,
  commitSchema,
  packEvent,
  unpackEvent,
} from "./cloud-schema";
import type { Snapshot } from "./db";
import type { Dataset, ReviewEvent } from "./schema";

// The key is delivered via an authenticated, no-store response. Only ciphertext
// goes into this separate cache, never the guest database or localStorage.
type Sealed = { iv: Uint8Array<ArrayBuffer>; data: ArrayBuffer };
interface CacheDB extends DBSchema {
  entries: { key: string; value: Sealed };
}
function connect() {
  return openDB<CacheDB>("voca-cloud-cache", 1, {
    upgrade(db) {
      db.createObjectStore("entries");
    },
  });
}

const encoder = new TextEncoder();
const blockSize = 500;
export type CacheScope = {
  id: string;
  key: CryptoKey;
  version: string;
  contentVersion: string;
  history?: { ids: string[]; count: number; cursor: string };
};

export async function cacheScope(
  owner: string,
  book: string,
  secret: string,
  contentVersion: string,
): Promise<CacheScope | null> {
  try {
    const bytes = Uint8Array.from(secret.match(/../g)!, (x) => parseInt(x, 16));
    const key = await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
      "encrypt",
      "decrypt",
    ]);
    const version = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (n) => n.toString(16).padStart(2, "0"),
    ).join("");
    return { id: owner + "/" + book, key, version, contentVersion };
  } catch {
    return null;
  }
}
async function seal(
  scope: CacheScope,
  part: string,
  value: unknown,
): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: encoder.encode(scope.id + "/" + part),
    },
    scope.key,
    encoder.encode(JSON.stringify(value)),
  );
  return { iv, data };
}
async function unseal(scope: CacheScope, part: string, sealed: Sealed) {
  const data = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: sealed.iv,
      additionalData: encoder.encode(scope.id + "/" + part),
    },
    scope.key,
    sealed.data,
  );
  return JSON.parse(new TextDecoder().decode(data));
}

// All cache operations are best effort. Storage pressure must not turn a
// committed server edit into a failed edit that the user tries to repeat.
async function read(scope: CacheScope, parts: string[]) {
  const db = await connect();
  try {
    const tx = db.transaction("entries");
    const values = await Promise.all(
      parts.map((p) => tx.store.get(scope.id + "/" + p)),
    );
    return values;
  } finally {
    db.close();
  }
}
async function write(
  scope: CacheScope,
  entries: [string, Sealed][],
  reset = false,
) {
  const db = await connect();
  try {
    const tx = db.transaction("entries", "readwrite");
    const prefix = scope.id + "/events";
    await Promise.all([
      tx.done,
      reset
        ? tx.store.delete(IDBKeyRange.bound(prefix, prefix + "\uffff"))
        : undefined,
      ...entries.map(([part, data]) =>
        tx.store.put(data, scope.id + "/" + part),
      ),
    ]);
  } finally {
    db.close();
  }
}

export async function cachedBook(scope: CacheScope | null, book: string) {
  if (!scope) return null;
  try {
    const [stored] = await read(scope, ["book"]);
    if (!stored) return null;
    const data = await unseal(scope, "book", stored);
    if (data.contentVersion !== scope.contentVersion) return null;
    const dataset = personalBook.parse(data.dataset);
    return (await bookKey(dataset)) === book ? dataset : null;
  } catch {
    return null;
  }
}

export async function cacheBook(scope: CacheScope | null, dataset: Dataset) {
  if (!scope) return;
  try {
    const book = { contentVersion: scope.contentVersion, dataset };
    await write(scope, [["book", await seal(scope, "book", book)]]);
  } catch {
    /* download again on the next cache miss */
  }
}

const headSchema = commitSchema.extend({
  count: z.int().nonnegative(),
  profile: z.unknown(),
  ids: z.array(z.uuid()),
});
export async function cachedStudy(scope: CacheScope | null) {
  if (!scope) return null;
  try {
    const [meta] = await read(scope, ["head"]);
    if (!meta) return null;
    const { revision, cursor, count, profile, ids } = headSchema.parse(
      await unseal(scope, "head", meta),
    );
    if (
      ids.length !== Math.ceil(count / blockSize) ||
      (count === 0) !== (cursor === "0")
    )
      return null;
    const blocks = await read(
      scope,
      ids.map((_, i) => "events/" + i),
    );
    const chunks = await Promise.all(
      blocks.map(async (block, i) => {
        if (!block) throw new Error("Missing history block");
        const size = Math.min(blockSize, count - i * blockSize);
        return z
          .array(unpackEvent)
          .length(size)
          .parse(await unseal(scope, "events/" + i + "/" + ids[i], block));
      }),
    );
    const record = cloudRecord.parse({ profile, events: chunks.flat() });
    scope.history = { ids, count, cursor };
    return { ...record, revision, cursor };
  } catch {
    return null;
  }
}

// Bind each encrypted block to the authenticated manifest so a racing tab
// cannot combine two different histories with the same number of entries.
export async function cacheStudy(
  scope: CacheScope | null,
  state: Snapshot,
  cursor: string,
  parent: string | null,
) {
  if (!scope) return;
  try {
    const count = state.events.length;
    const prior = scope.history;
    const reuse =
      prior && prior.cursor === parent && prior.count <= count ? prior : null;
    const start = reuse
      ? reuse.count === count
        ? reuse.ids.length
        : Math.floor(reuse.count / blockSize)
      : 0;
    const ids = reuse?.ids.slice(0, start) ?? [];
    const entries: [string, Sealed][] = [];
    for (let i = start; i * blockSize < count; i++) {
      const id = crypto.randomUUID();
      ids.push(id);
      const events = state.events
        .slice(i * blockSize, (i + 1) * blockSize)
        .map(packEvent);
      entries.push([
        "events/" + i,
        await seal(scope, "events/" + i + "/" + id, events),
      ]);
    }
    const head = await seal(scope, "head", {
      revision: state.revision,
      cursor,
      profile: state.profile,
      count,
      ids,
    });
    entries.push(["head", head]);
    await write(scope, entries, !reuse);
    scope.history = { ids, count, cursor };
  } catch {
    /* The last committed server copy remains authoritative. */
  }
}

export async function clearCloudCache() {
  try {
    const db = await connect();
    try {
      await db.clear("entries");
    } finally {
      db.close();
    }
  } catch {
    /* the authenticated key is also discarded on navigation */
  }
}

// Unlike the disposable cache, this journal is the only copy of unconfirmed
// ratings. Keep it separate from cache eviction, repair and sign-out.
interface JournalDB extends DBSchema {
  ratings: {
    key: number;
    value: { ownerBook: string; sealed: Sealed; seq?: number };
    indexes: { ownerBook: string };
  };
}
function journal() {
  return openDB<JournalDB>("voca-study-outbox", 1, {
    upgrade(db) {
      const store = db.createObjectStore("ratings", {
        keyPath: "seq",
        autoIncrement: true,
      });
      store.createIndex("ownerBook", "ownerBook");
    },
  });
}

export type PendingRating = { seq: number; event: ReviewEvent };

export async function pendingRatings(
  scope: CacheScope,
): Promise<PendingRating[]> {
  const db = await journal();
  try {
    const entries = await db.getAllFromIndex("ratings", "ownerBook", scope.id);
    return await Promise.all(
      entries.map(async ({ seq, sealed }) => ({
        seq: seq!,
        event: unpackEvent.parse(await unseal(scope, "rating", sealed)),
      })),
    );
  } finally {
    db.close();
  }
}

export async function storeRating(scope: CacheScope, event: ReviewEvent) {
  const sealed = await seal(scope, "rating", packEvent(event));
  const db = await journal();
  try {
    const tx = db.transaction("ratings", "readwrite", { durability: "strict" });
    const [seq] = await Promise.all([
      tx.store.add({ ownerBook: scope.id, sealed }),
      tx.done,
    ]);
    return { seq, event };
  } finally {
    db.close();
  }
}

export async function forgetRating(scope: CacheScope, seq: number) {
  const db = await journal();
  try {
    const tx = db.transaction("ratings", "readwrite");
    const row = await tx.store.get(seq);
    if (row?.ownerBook === scope.id) await tx.store.delete(seq);
    await tx.done;
  } finally {
    db.close();
  }
}
