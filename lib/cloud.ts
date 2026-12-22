import {
  initial,
  load,
  persist,
  Conflict,
  type Snapshot,
  type Change,
} from "./db";
import { projectHistory, tally, schedule } from "./engine";
import { emptyProfile, type Dataset, type Profile } from "./schema";
import {
  cloudRecord,
  commitSchema,
  packEvent,
  pageSchema,
} from "./cloud-schema";
import {
  bookKey,
  bookLimit,
  personalBook,
  sameBook,
  shelfSchema,
} from "./books";

import {
  cacheScope,
  cachedBook,
  cacheBook,
  cachedStudy,
  cacheStudy,
  type CacheScope,
} from "./cloud-cache";
type Account = { id: string; email: string };
type Access = { enabled: boolean; user: Account | null };
export type Library = Access & {
  local: Snapshot;
  state: Snapshot;
  book: string | null;
  admin: boolean;
  matchingGuest: boolean;
  cursor: string;
  scope: CacheScope | null;
};
export type LibraryChange = Change;
export const emptyLibrary: Library = {
  enabled: false,
  user: null,
  local: initial,
  state: initial,
  book: null,
  admin: false,
  matchingGuest: false,
  cursor: "0",
  scope: null,
};
export class SessionChanged extends Error {}
export class TooLarge extends Error {}
export class AdminRequired extends Error {}
export class BookConflict extends Error {}
export class BookTooLarge extends Error {}
export const mutationHeaders = {
  "Content-Type": "application/json",
  "X-Voca-Request": "1",
};

const catalogHeaders = { "X-Voca-Catalog": "1" };
async function account(): Promise<Access & { catalog?: unknown }> {
  const res = await fetch("/api/account", {
    cache: "no-store",
    headers: catalogHeaders,
  });
  if (!res.ok) throw new Error("Account unavailable");
  return res.json();
}

async function payload(owner: string, key: string, secret: string) {
  const res = await fetch("/api/books?key=" + key, { cache: "no-store" });
  if (res.status === 401) throw new SessionChanged();
  if (!res.ok) throw new Error("Book unavailable");
  const data = await res.json();
  if (data.owner !== owner) throw new SessionChanged();
  if (data.secret !== secret) throw new Conflict();
  return personalBook.parse(data.dataset);
}

async function changes(library: Library, signal?: AbortSignal) {
  const { state, user, book } = library;
  if (!user || !book) return library;
  let cursor = library.cursor;
  let target: string | undefined;
  let profile = state.profile;
  let events = state.events;
  let eventsChanged = false;
  let parent: string | null = library.cursor;
  while (true) {
    const params = new URLSearchParams({ key: book, after: cursor });
    if (target) params.set("target", target);
    else if (state.revision) params.set("since", state.revision);
    const res = await fetch("/api/study?" + params, {
      cache: "no-store",
      signal,
    });
    if (res.status === 401) throw new SessionChanged();
    if (res.status === 409) throw new Conflict();
    if (!res.ok) throw new Error("Sync unavailable");
    const { owner, state: data } = await res.json();
    if (owner !== user.id) throw new SessionChanged();
    if (data?.restart) return null;
    if (!target && data?.unchanged) return library;
    if (!data) {
      if (target || state.revision) throw new Error("Missing cloud profile");
      return library;
    }
    const page = pageSchema.parse(data);
    if (target && (page.revision !== target || page.replace)) return null;
    if (!target) {
      if (!page.profile) throw new Error("Missing profile");
      profile = page.profile;
    }
    if (
      page.more &&
      (page.packed.length === 0 ||
        (!page.replace && BigInt(page.cursor) <= BigInt(cursor)))
    )
      throw new Error("Invalid pagination");
    if (page.replace || page.packed.length) {
      if (page.replace) parent = null;
      if (!eventsChanged) events = page.replace ? [] : [...state.events];
      eventsChanged = true;
      events.push(...page.packed);
    }
    cursor = page.cursor;
    target = page.revision;
    if (!page.more) break;
  }
  // Validate the merged log, not individual pages: sessions can span several pages.
  const record = cloudRecord.parse({ events, profile });
  const next = {
    ...state,
    ...record,
    revision: target,
    ...(eventsChanged ? projectHistory(record.events) : {}),
  };
  await cacheStudy(library.scope, next, cursor, parent);
  return { ...library, state: next, cursor };
}

export async function refresh(
  library: Library,
  signal?: AbortSignal,
): Promise<Library> {
  // A simultaneous edit invalidates a multi-page snapshot. Retry from the
  // original verified checkpoint; never publish half of a restored history.
  for (let i = 0; i < 3; i++) {
    const next = await changes(library, signal);
    if (next) return next;
  }
  throw new Conflict();
}

export async function syncBooks(
  library: Library,
  selection?: { dataset: Dataset },
  supplied?: unknown,
): Promise<Library> {
  const { user, book, local } = library;
  if (!user) throw new SessionChanged();
  let catalog = supplied;
  if (!catalog) {
    if (selection && !library.admin) throw new AdminRequired();
    const body = selection && JSON.stringify({ ...selection, owner: user.id });
    if (body && new TextEncoder().encode(body).length > bookLimit)
      throw new BookTooLarge();
    const res = await fetch(
      "/api/books",
      body
        ? {
            method: "POST",
            headers: { ...catalogHeaders, ...mutationHeaders },
            body,
          }
        : { cache: "no-store", headers: catalogHeaders },
    );
    if (res.status === 401) throw new SessionChanged();
    if (res.status === 403) throw new AdminRequired();
    if (res.status === 409) throw new BookConflict();
    if (res.status === 413) throw new BookTooLarge();
    if (!res.ok) throw new Error("Books unavailable");
    catalog = await res.json();
  }
  const shelf = shelfSchema.parse(catalog);
  if (shelf.owner !== user.id) throw new SessionChanged();
  const { active, secret, revision, admin } = shelf;
  if (!active) {
    if (selection || book) throw new Error("Missing course");
    return { ...library, admin };
  }
  if (!secret || !shelf.title) throw new Error("Invalid course");
  const scope = await cacheScope(user.id, active, secret);
  if (active === book && scope && scope.version === library.scope?.version) {
    const current = { ...library, admin };
    return revision === (library.state.revision || null)
      ? current
      : refresh(current);
  }

  const uploaded = selection?.dataset;
  const [stored, study] = await Promise.all([
    uploaded ? null : cachedBook(scope, active),
    revision ? cachedStudy(scope) : null,
  ]);
  const dataset =
    uploaded ?? stored ?? (await payload(user.id, active, secret));
  if ((await bookKey(dataset)) !== active) throw new Error("Wrong book");
  if (!stored) await cacheBook(scope, dataset);
  const matchingGuest =
    sameBook(local.dataset, dataset) &&
    JSON.stringify(local.dataset?.words) === JSON.stringify(dataset.words);
  const state: Snapshot = study
    ? {
        dataset,
        revision: study.revision,
        profile: study.profile,
        events: study.events,
        ...projectHistory(study.events),
      }
    : { ...initial, dataset, profile: emptyProfile() };
  const next = {
    ...library,
    scope,
    admin,
    matchingGuest,
    book: active,
    state,
    cursor: study?.cursor ?? "0",
  };
  return revision === (state.revision || null) ? next : refresh(next);
}

export async function openLibrary() {
  const [{ catalog, ...access }, guest] = await Promise.all([
    account(),
    load().catch(() => null),
  ]);
  const local = guest ?? initial;
  const library = { ...emptyLibrary, ...access, local };
  if (!access.user) {
    // A legacy personal import can still be migrated when it matches the
    // published course. Guest mode exposes only the separate demo.
    const state = await load("demo").catch(() => initial);
    return { ...library, state };
  }
  return syncBooks(library, undefined, catalog);
}

function studyWrite(change: Exclude<LibraryChange, { kind: "activate" }>, previous: Profile) {
  if (change.kind === "reset") return { kind: change.kind };
  if (change.kind === "settings") return { kind: change.kind, changes: change.changes };
  if (change.kind === "note") {
    const { kind, original, changes } = change;
    return { kind, original, changes };
  }
  if (change.kind === "session") {
    const { mode } = change;
    const { id: sessionId, studyDate, queue } = change.profile.sessions[mode]!;
    return previous.sessions[mode]?.id === sessionId
      ? { kind: "resume", mode, sessionId }
      : { kind: "start", mode, sessionId, studyDate, queue };
  }
  if (change.kind === "bookmark") {
    const { kind, wordId, marked } = change;
    return { kind, wordId, marked };
  }
  if (change.kind === "practice") {
    // A shared passage sends both choices in the same request.
    const { kind, subject, number, pick, secondPick, review } = change;
    return { kind, subject, number, pick, secondPick, review };
  }
  if (change.kind === "replace") return { ...change, events: change.events.map(packEvent) };
  const { event, profile } = change;
  // Offline grades can belong to a session that is no longer active or was replaced.
  const session = Object.values(profile.sessions).find((s) => s?.id === event.sessionId);
  const discard = (["new", "hard"] as const).filter(
    (mode) => previous.sessions[mode] && !profile.sessions[mode],
  );
  return { kind: "rating", event, cursor: session?.cursor ?? null, discard };
}

export async function saveLibrary(
  library: Library,
  change: LibraryChange,
  signal?: AbortSignal,
): Promise<Library> {
  const { state, user, book } = library;
  if (
    change.kind === "activate" &&
    change.dataset &&
    change.dataset.datasetId !== "sample"
  ) {
    if (!user || !library.admin) throw new AdminRequired();
    return syncBooks(library, { dataset: change.dataset });
  }
  if (!user) return { ...library, state: await persist(state, change, "demo") };
  if (!book || change.kind === "activate") throw new SessionChanged();
  const write = studyWrite(change, state.profile);
  const res = await fetch("/api/study", {
    method: "PUT",
    signal,
    headers: mutationHeaders,
    body: JSON.stringify({
      ...write,
      key: book,
      owner: user.id,
      revision: state.revision || null,
    }),
  });
  if (res.status === 401) throw new SessionChanged();
  if (res.status === 409) throw new Conflict();
  if (res.status === 413) throw new TooLarge();
  if (!res.ok) throw new Error("Sync failed");
  const { revision, cursor } = commitSchema.parse(await res.json());
  const next = { ...state, profile: change.profile, revision };
  if (change.kind === "replace" || change.kind === "reset") {
    next.events = change.kind === "reset" ? [] : change.events;
    Object.assign(next, projectHistory(next.events));
  } else if (change.kind === "edit") {
    const e = change.event;
    next.events = [...state.events, e];
    next.daily = { ...state.daily };
    tally(next.daily, e, !state.progress[e.wordId]);
    next.progress = {
      ...state.progress,
      [e.wordId]: schedule(state.progress[e.wordId], e),
    };
  }
  await cacheStudy(
    library.scope,
    next,
    cursor,
    change.kind === "replace" || change.kind === "reset" ? null : library.cursor,
  );
  return { ...library, state: next, cursor };
}
