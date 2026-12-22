import { openDB, type DBSchema } from "idb";
import type { Subject } from "./practice";
import type { WordNote } from "./word-notes";
import {
  emptyProfile,
  type Mode,
  type Preferences,
  type ReviewEvent,
  type Dataset,
  type Profile,
} from "./schema";
import {
  projectHistory,
  tally,
  schedule,
  type ProgressMap,
  type DailyStats,
} from "./engine";

interface Storage extends DBSchema {
  meta: { key: string; value: { key: string | null; revision: string } };
  datasets: { key: string; value: Dataset };
  profiles: { key: string; value: Profile };
  events: { key: [string, number]; value: ReviewEvent };
}
function connect() {
  return openDB<Storage>("voca-3000", 1, {
    upgrade(db) {
      db.createObjectStore("datasets");
      db.createObjectStore("profiles");
      db.createObjectStore("events");
      db.createObjectStore("meta");
    },
  });
}
const range = (id: string) =>
  IDBKeyRange.bound([id, 0], [id, Number.MAX_SAFE_INTEGER]);
export type Snapshot = {
  revision: string;
  dataset: Dataset | null;
  profile: Profile;
  events: ReviewEvent[];
  progress: ProgressMap;
  daily: DailyStats;
};
export const initial: Snapshot = {
  revision: "",
  dataset: null,
  profile: emptyProfile(),
  events: [],
  progress: {},
  daily: {},
};
export class Conflict extends Error {}
export function uid() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
export async function load(slot = "active"): Promise<Snapshot> {
  const db = await connect();
  try {
    const tx = db.transaction(["meta", "datasets", "profiles", "events"]);
    const meta = await tx.objectStore("meta").get(slot);
    const key = meta?.key;
    if (!key) return { ...initial, revision: meta?.revision ?? "" };
    const [dataset, profile, events] = await Promise.all([
      tx.objectStore("datasets").get(key),
      tx.objectStore("profiles").get(key),
      tx.objectStore("events").getAll(range(key)),
    ]);
    if (!profile || !dataset) throw new Error("Missing data");
    return {
      revision: meta.revision,
      dataset,
      profile,
      events,
      ...projectHistory(events),
    };
  } finally {
    db.close();
  }
}
// One revision per transaction prevents stale tabs from repeating an attempt.
// Progress is a projection of ordered events, never a separate write that can drift.
export type Change =
  | {
      kind: "activate";
      dataset: Dataset | null;
      theme?: Profile["settings"]["theme"];
    }
  | { kind: "replace"; profile: Profile; events: ReviewEvent[] }
  | { kind: "reset"; profile: Profile }
  | { kind: "settings"; profile: Profile; changes: Partial<Preferences> }
  | { kind: "note"; profile: Profile; original: string | null; changes: Partial<WordNote> | null }
  | { kind: "session"; profile: Profile; mode: Mode }
  | { kind: "bookmark"; profile: Profile; wordId: string; marked: boolean }
  | {
      kind: "practice";
      profile: Profile;
      subject: Subject;
      number: number;
      pick: number;
      secondPick?: number;
      review: boolean;
    }
  | { kind: "edit"; profile: Profile; event: ReviewEvent };
export async function persist(
  state: Snapshot,
  change: Change,
  slot = "active",
): Promise<Snapshot> {
  const db = await connect();
  try {
    const tx = db.transaction(
      ["meta", "datasets", "profiles", "events"],
      "readwrite",
    );
    // A failed individual request also rejects tx.done. Keep both paths handled.
    try {
      const meta = tx.objectStore("meta"),
        profiles = tx.objectStore("profiles"),
        log = tx.objectStore("events");
      const current = await meta.get(slot);
      if ((current?.revision ?? "") !== state.revision) throw new Conflict();
      const revision = uid();
      const dataset =
        change.kind === "activate" ? change.dataset : state.dataset;
      const key = dataset
        ? (slot === "active" ? "" : slot + "/") +
          dataset.datasetId +
          "@" +
          dataset.sourceSha256
        : null;
      let { profile, events, progress, daily } = state;
      if (!key || !dataset) {
        profile = emptyProfile();
        events = [];
        progress = {};
        daily = {};
      } else if (change.kind === "activate") {
        const existing = await profiles.get(key);
        profile = existing ?? emptyProfile();
        if (!existing && change.theme) profile.settings.theme = change.theme;
        events = await log.getAll(range(key));
        ({ progress, daily } = projectHistory(events));
        await Promise.all([
          tx.objectStore("datasets").put(dataset, key),
          profiles.put(profile, key),
        ]);
      } else {
        profile = change.profile;
        if (change.kind === "replace" || change.kind === "reset") {
          events = change.kind === "reset" ? [] : change.events;
          ({ progress, daily } = projectHistory(events));
          await log.delete(range(key));
          await Promise.all(events.map((e, i) => log.add(e, [key, i])));
        } else if (change.kind === "edit") {
          const e = change.event;
          await log.add(e, [key, events.length]);
          events = [...events, e];
          daily = { ...daily };
          tally(daily, e, !progress[e.wordId]);
          progress = {
            ...progress,
            [e.wordId]: schedule(progress[e.wordId], e),
          };
        }
        await profiles.put(profile, key);
      }
      await meta.put({ revision, key }, slot);
      await tx.done;
      return { dataset, profile, events, progress, daily, revision };
    } catch (error) {
      // Explicit abort also covers a synchronous error after an event was enqueued.
      try {
        tx.abort();
      } catch {
        /* already finished */
      }
      await tx.done.catch(() => undefined);
      throw error;
    }
  } finally {
    db.close();
  }
}
