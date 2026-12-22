import { initial } from "../../lib/db";
import { projectRatings } from "../../lib/ratings";
import { expect, test, vi } from "vitest";
import { emptyLibrary, saveLibrary } from "../../lib/cloud";
import {
  writeSchema,
  cloudRecord,
  cursorSchema,
  packEvent,
  unpackEvent,
} from "../../lib/cloud-schema";
import { emptyProfile } from "../../lib/schema";
import {
  openSession,
  rate,
  replaceSession,
  projectHistory,
  studyDate,
} from "../../lib/engine";

const day = "2026-12-18";
test("sync cursors keep full SQL bigint precision and reject invalid offsets", () => {
  for (const valid of ["0", "37", "9007199254740993", "9223372036854775807"])
    expect(cursorSchema.parse(valid)).toBe(valid);
  for (const bad of [
    "",
    "09",
    "-1",
    "2.5",
    "1e3",
    "9223372036854775808",
    "10000000000000000000",
    1,
  ])
    expect(cursorSchema.safeParse(bad).success).toBe(false);
});
const open = openSession(
  emptyProfile(),
  "new",
  ["0001", "0002"],
  day,
  "a".repeat(32),
);
const first = rate(
  { ...open.sessions.new!, revealed: true },
  "good",
  Date.parse("2026-12-17T15:00:00.000Z"),
)!;
const profile = replaceSession(open, first.session);
const edit = {
  owner: "6c505734-8dce-4b9b-ad9b-36737ee2e030",
  key: "a".repeat(64),
  revision: null,
  kind: "edit",
  profile,
  event: first.event,
};

test("allow only review state, never a word list, in a cloud write", () => {
  expect(writeSchema.safeParse(edit).success).toBe(true);
  expect(writeSchema.safeParse({ ...edit, words: [] }).success).toBe(false);
  const parsed = writeSchema.parse({
    ...edit,
    profile: { ...profile, words: ["private"] },
  });
  expect(parsed).toHaveProperty("profile");
  expect(parsed).not.toHaveProperty("profile.words");
  expect(
    writeSchema.safeParse({ ...edit, key: "raw dataset title" }).success,
  ).toBe(false);
});

test("practice sends only the graded item even with a full review queue", async () => {
  const revision = "e740a27f-3c20-42a0-a035-12c0c8f8e507";
  const library = {
    ...emptyLibrary, book: edit.key, user: { id: edit.owner, email: "student@example.com" },
    state: { ...initial, profile, revision }, cursor: "20",
  };
  const next = emptyProfile();
  next.settings.readingReviewIds = Array.from({ length: 3000 }, (_, i) => i + 1);
  const request = vi.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({ revision: edit.owner, cursor: "20" }),
  );
  try {
    const item = { kind: "practice", subject: "reading", number: 3000, pick: 3, review: true } as const;
    const result = await saveLibrary(library, { ...item, profile: next });
    expect(request).toHaveBeenCalledTimes(1);
    const [url, init] = request.mock.calls[0];
    expect(url).toBe("/api/study");
    const body = JSON.parse(String(init?.body));
    expect(body).toEqual({ ...item, key: edit.key, owner: edit.owner, revision });
    expect(writeSchema.parse(body)).toEqual(body);
    expect(result.state.profile).toEqual(next);
    expect(result.state.events).toBe(library.state.events);
    expect(result.cursor).toBe("20");
    expect(result.state.revision).toBe(edit.owner);
  } finally {
    request.mockRestore();
  }
});

test("two reading choices share one request without the rest of the profile", async () => {
  const library = {
    ...emptyLibrary, book: edit.key, user: { id: edit.owner, email: "student@example.com" },
    state: { ...initial, profile, revision: edit.owner }, cursor: "3",
  };
  const item = {
    kind: "practice", subject: "reading", number: 2988, pick: 2, secondPick: 0, review: false,
  } as const;
  const request = vi.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({ revision: edit.owner, cursor: "3" }),
  );
  try {
    await saveLibrary(library, { ...item, profile });
    expect(request).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(request.mock.calls[0][1]?.body));
    expect(body).toEqual({ ...item, owner: edit.owner, key: edit.key, revision: edit.owner });
    expect(writeSchema.parse(body)).toEqual(body);
    expect(writeSchema.safeParse({ ...body, subject: "grammar" }).success).toBe(false);
  } finally {
    request.mockRestore();
  }
});

test("a word rating carries only its event, cursor and invalidated sessions, even after a rebase", async () => {
  const hard = openSession(open, "hard", ["0002"], day, "b".repeat(32));
  const current = openSession(hard, "day", ["0001", "0002"], day, "c".repeat(32));
  const { event } = rate(current.sessions.day!, "hard", Date.parse(first.event.reviewedAt))!;
  const switched = { ...current, active: "new" as const };
  const library = {
    ...emptyLibrary, book: edit.key, user: { id: edit.owner, email: "student@example.com" },
  };
  const request = vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
    Response.json({ revision: edit.owner, cursor: "1" }),
  );
  try {
    for (const [before, cursor, discard] of [
      [current, 1, ["new", "hard"]],
      [switched, 1, []],
      [open, null, []],
    ] as const) {
      const state = { ...initial, revision: edit.owner, profile: before };
      const next = projectRatings(state, [event]);
      const saved = await saveLibrary({ ...library, state }, { kind: "edit", profile: next.profile, event });
      const body = JSON.parse(String(request.mock.calls.at(-1)?.[1]?.body));
      expect(body).toEqual({
        kind: "rating", event, cursor, discard, key: edit.key, owner: edit.owner, revision: state.revision,
      });
      expect(writeSchema.parse(body)).toEqual(body);
      expect(saved.state).toEqual(next);
    }
  } finally {
    request.mockRestore();
  }
});

test("settings and personal notes accept only the fields of their own action", () => {
  const version = { owner: edit.owner, key: edit.key, revision: null };
  for (const action of [
    { kind: "settings", changes: { startDay: null } },
    { kind: "note", original: "plan", changes: { meaningKo: "계획" } },
    { kind: "note", original: "plan", changes: null },
    { kind: "reset" },
  ]) {
    const body = { ...version, ...action };
    expect(writeSchema.parse(body)).toEqual(body);
    expect(writeSchema.safeParse({ ...body, profile }).success).toBe(false);
  }
  for (const action of [
    { kind: "settings", changes: {} },
    { kind: "settings", changes: { goal: 50 } },
    { kind: "settings", changes: { theme: "dark", practiceAnswers: {} } },
    { kind: "note", original: null, changes: { word: "plan" } },
    { kind: "note", original: null, changes: null },
    { kind: "note", original: "plan", changes: {} },
    { kind: "note", original: "plan", changes: { goal: 10 } },
    { kind: "reset", events: [] },
  ]) {
    expect(writeSchema.safeParse({ ...version, ...action }).success).toBe(false);
  }
});

test("reset clears local history with a small request and restore still replaces the record", async () => {
  const version = { owner: edit.owner, key: edit.key, revision: edit.owner };
  const events = [first.event];
  const library = {
    ...emptyLibrary, book: edit.key, user: { id: edit.owner, email: "student@example.com" },
    state: { ...initial, profile, events, ...projectHistory(events), revision: version.revision },
    cursor: "1",
  };
  const request = vi.spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(Response.json({ revision: version.revision, cursor: "0" }))
    .mockResolvedValueOnce(Response.json({ revision: version.revision, cursor: "1" }));
  try {
    const next = emptyProfile();
    const reset = await saveLibrary(library, { kind: "reset", profile: next });
    expect(JSON.parse(String(request.mock.calls[0][1]?.body))).toEqual({ ...version, kind: "reset" });
    expect(reset.cursor).toBe("0");
    expect(reset.state).toEqual({ ...initial, profile: next, revision: version.revision });
    const restored = await saveLibrary(reset, { kind: "replace", profile, events });
    expect(JSON.parse(String(request.mock.calls[1][1]?.body))).toEqual({
      ...version, kind: "replace", profile, events: [packEvent(first.event)],
    });
    expect(restored.state).toEqual(library.state);
  } finally {
    request.mockRestore();
  }
});

test("cloud ratings require the active session, card identifier and Seoul date", () => {
  for (const patch of [
    { sessionId: "b".repeat(32) },
    { wordId: "0002" },
    { studyDate: "2026-12-17" },
    { id: "unrelated" },
  ]) {
    expect(
      writeSchema.safeParse({ ...edit, event: { ...edit.event, ...patch } })
        .success,
    ).toBe(false);
  }
  expect(writeSchema.safeParse({ ...edit, profile: open }).success).toBe(false);
});

test("restore cannot drop or duplicate the session's ratings", () => {
  const data = { profile, events: [first.event] };
  expect(cloudRecord.safeParse(data).success).toBe(true);
  expect(cloudRecord.safeParse({ ...data, events: [] }).success).toBe(false);
  expect(
    cloudRecord.safeParse({ ...data, events: [first.event, first.event] })
      .success,
  ).toBe(false);
  expect(
    cloudRecord.safeParse({ ...data, profile: { ...profile, active: "day" } })
      .success,
  ).toBe(false);
});

test("packed study log preserves id, Seoul midnight, all ratings and millisecond precision", () => {
  for (const rating of ["good", "again", "hard"] as const) {
    for (const reviewedAt of [
      "2026-12-17T14:59:59.999Z",
      "2026-12-17T15:00:00.000Z",
    ]) {
      const event = {
        ...first.event,
        rating,
        reviewedAt,
        studyDate: studyDate(Date.parse(reviewedAt)),
      };
      expect(unpackEvent.parse(packEvent(event))).toEqual(event);
    }
  }
});
test("reject malformed compact ratings and preserve backup validation", () => {
  const session = first.event.sessionId;
  for (const fields of [
    [session, 0, 1, 2],
    [session, 3001, 2, 1],
    ["x", 1, 2, 4],
    [session, 1, 3, 5],
    [session, 1, 0, Date.now() + 0.5],
  ]) {
    expect(unpackEvent.safeParse(fields).success).toBe(false);
  }
  const { owner, key, revision } = edit;
  const packed = packEvent(first.event);
  const data = {
    owner,
    key,
    revision,
    profile,
    kind: "replace",
    events: [packed],
  };
  expect(writeSchema.parse(data)).toMatchObject({ events: [first.event] });
  expect(
    writeSchema.safeParse({ ...data, events: [packed, packed] }).success,
  ).toBe(false);
});
test("day totals distinguish first exposures, retries and later reviews", () => {
  const event = first.event;
  const later = {
    ...event,
    studyDate: "2026-12-19",
    reviewedAt: "2026-12-18T15:00:00.000Z",
  };
  const { progress, daily } = projectHistory([
    event,
    { ...event, rating: "again" },
    later,
  ]);
  expect(daily).toEqual({
    "2026-12-18": { fresh: 1, reviews: 1 },
    "2026-12-19": { fresh: 0, reviews: 1 },
  });
  expect(progress[event.wordId]).toMatchObject({
    attempts: 3,
    lapses: 1,
    reviewStreak: 1,
  });
});

test("replaying pending ratings after midnight keeps the original date, profile and grade order", () => {
  const second = rate(
    first.session,
    "hard",
    Date.parse("2026-12-18T14:59:59.999Z"),
  )!;
  const state = { ...initial, profile: open };
  const restored = projectRatings(state, [first.event, second.event]);
  expect(restored.profile.sessions.new?.ratedIds).toEqual(["0001", "0002"]);
  expect(restored.events).toEqual([first.event, second.event]);
  expect(restored.daily).toEqual({ [day]: { fresh: 2, reviews: 0 } });
  expect(restored.progress["0002"]?.lastRating).toBe("hard");
  expect(state.events).toEqual([]);
  expect(state.profile.sessions.new?.ratedIds).toEqual([]);
  expect(cloudRecord.safeParse(restored).success).toBe(true);
});

test("history sync cannot silently skip the active session validation", () => {
  const background = { ...edit, kind: "history" };
  expect(writeSchema.safeParse(background).success).toBe(false);
  const switched = openSession(open, "day", ["0002"], day, "f".repeat(32));
  const merged = projectRatings({ ...initial, profile: switched }, [
    first.event,
  ]);
  expect(merged.profile.active).toBe("day");
  expect(merged.profile.sessions.new?.ratedIds).toEqual(["0001"]);
  expect(
    writeSchema.safeParse({ ...background, profile: merged.profile }).success,
  ).toBe(true);
  expect(
    writeSchema.safeParse({ ...background, profile: switched }).success,
  ).toBe(false);
  expect(cloudRecord.safeParse(merged).success).toBe(true);
});
