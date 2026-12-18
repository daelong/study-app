import { z } from "zod";
import {
  initial,
  load,
  persist,
  Conflict,
  type Snapshot,
  type Change,
} from "./db";
import { replay, schedule } from "./engine";
import { emptyProfile } from "./schema";
import { cloudRecord } from "./cloud-schema";

type Account = { id: string; email: string };
type Access = { enabled: boolean; user: Account | null };
export type Library = Access & {
  local: Snapshot;
  state: Snapshot;
  book: string | null;
};
export const emptyLibrary: Library = {
  enabled: false,
  user: null,
  local: initial,
  state: initial,
  book: null,
};
export class SessionChanged extends Error {}
export class TooLarge extends Error {}
export const mutationHeaders = {
  "Content-Type": "application/json",
  "X-Voca-Request": "1",
};

async function account(): Promise<Access> {
  const res = await fetch("/api/account", { cache: "no-store" });
  if (!res.ok) throw new Error("Account unavailable");
  return res.json();
}

async function bookKey(dataset: NonNullable<Snapshot["dataset"]>) {
  const bytes = new TextEncoder().encode(
    JSON.stringify([
      dataset.schemaVersion,
      dataset.datasetId,
      dataset.sourceSha256,
    ]),
  );
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}

export async function refresh(library: Library): Promise<Library> {
  const { state, user, book } = library;
  if (!user || !book) return library;
  const params = new URLSearchParams({ key: book });
  if (state.revision) params.set("since", state.revision);
  const res = await fetch("/api/study?" + params, { cache: "no-store" });
  if (res.status === 401) throw new SessionChanged();
  if (!res.ok) throw new Error("Sync unavailable");
  const { owner, state: data } = await res.json();
  if (owner !== user.id) throw new SessionChanged();
  if (data?.unchanged) return library;
  if (!data) {
    if (state.revision) throw new Error("Missing cloud profile");
    return library;
  }
  const revision = z.uuid().parse(data.revision);
  const { events, profile } = cloudRecord.parse(data);
  return {
    ...library,
    state: { ...state, revision, profile, events, progress: replay(events) },
  };
}

async function selectBook(access: Access, local: Snapshot): Promise<Library> {
  const dataset = local.dataset;
  if (!access.user || !dataset || dataset.datasetId === "sample")
    return { ...access, local, state: local, book: null };
  const book = await bookKey(dataset);
  const state = { ...initial, dataset, profile: emptyProfile() };
  return refresh({ ...access, local, state, book });
}

export async function openLibrary() {
  const [access, local] = await Promise.all([account(), load()]);
  return selectBook(access, local);
}

export async function saveLibrary(
  library: Library,
  change: Change,
): Promise<Library> {
  const { state, local, user, book, enabled } = library;
  if (change.kind === "activate" || !user || !book) {
    const updated = await persist(local, change);
    return selectBook({ enabled, user }, updated);
  }
  const res = await fetch("/api/study", {
    method: "PUT",
    headers: mutationHeaders,
    body: JSON.stringify({
      ...change,
      key: book,
      owner: user.id,
      revision: state.revision || null,
    }),
  });
  if (res.status === 401) throw new SessionChanged();
  if (res.status === 409) throw new Conflict();
  if (res.status === 413) throw new TooLarge();
  if (!res.ok) throw new Error("Sync failed");
  const revision = z.uuid().parse((await res.json()).revision);
  const next = { ...state, profile: change.profile, revision };
  if (change.kind === "replace") {
    next.events = change.events;
    next.progress = replay(change.events);
  } else if (change.event) {
    const e = change.event;
    next.events = [...state.events, e];
    next.progress = {
      ...state.progress,
      [e.wordId]: schedule(state.progress[e.wordId], e),
    };
  }
  return { ...library, state: next };
}
