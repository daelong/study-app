import { expect, test } from "vitest";
import {
  addDays,
  studyDate,
  sessionCounts,
  openSession,
  rate,
  pending,
  complete,
  readBackup,
  studyOrder,
  newQueue,
  nextLesson,
  summary,
  replay,
} from "../../lib/engine";
import {
  emptyProfile,
  defaultSettings,
  datasetSchema,
  type Rating,
  type ReviewEvent,
  type Session,
} from "../../lib/schema";
import { demo } from "../../lib/demo";
import grade9 from "../../lib/grade9-order.json";

const today = "2026-12-17";
const now = Date.parse(today + "T14:59:59.999Z");
function event(rating: Rating, n = 0, wordId = "0001"): ReviewEvent {
  const studyDate = addDays(today, n);
  return {
    id: n + ":" + wordId,
    sessionId: String(n),
    wordId,
    studyDate,
    rating,
    reviewedAt: studyDate + "T08:00:00.000Z",
  };
}
test("Seoul midnight, month and year rollover", () => {
  expect(studyDate(now)).toBe(today);
  expect(studyDate(now + 1)).toBe("2026-12-18");
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
});
test("review intervals, mastery, lapse and reset", () => {
  const events: ReviewEvent[] = [];
  let offset = 0;
  for (const interval of [3, 7, 14, 30, 30]) {
    events.push(event("good", offset));
    offset += interval;
    expect(replay(events)["0001"]).toMatchObject({
      dueAt: addDays(today, offset),
      intervalDays: interval,
      state: interval === 30 ? "mastered" : "review",
    });
  }
  const p = replay(events);
  expect(summary(p, events, addDays(today, offset)).due).toEqual(["0001"]);
  for (const r of ["again", "hard"] as const) {
    expect(replay([...events, event(r, offset)])["0001"]).toMatchObject({
      state: "learning",
      reviewStreak: 0,
      intervalDays: 1,
    });
  }
});
test("same-day practice cannot inflate streak or new count", () => {
  const list = [
    event("good"),
    event("good"),
    event("again", 0, "0002"),
    event("hard", 0, "0003"),
  ];
  const progress = replay(list);
  expect(progress["0001"]?.reviewStreak).toBe(1);
  expect(summary(progress, list, today)).toMatchObject({
    fresh: 3,
    reviews: 1,
    due: [],
    retry: ["0002"],
    weak: ["0002", "0003"],
  });
  expect(summary(progress, list, addDays(today, 3))).toMatchObject({
    fresh: 0,
    reviews: 0,
    due: ["0002", "0003", "0001"],
  });
  expect(
    replay([...list, event("good", 0, "0002")])["0002"]?.intervalDays,
  ).toBe(1);
});
test("hard list survives midnight and only includes the latest unresolved ratings", () => {
  const list = [
    event("hard"),
    event("again", 0, "0002"),
    event("hard", 0, "0003"),
  ];
  const nextDay = addDays(today, 1);
  expect(summary(replay(list), list, nextDay).hard).toEqual(["0001", "0003"]);
  list.push(
    event("good", 1),
    event("again", 1, "0003"),
    event("hard", 1, "0002"),
  );
  const stats = summary(replay(list), list, nextDay);
  expect(stats.hard).toEqual(["0002"]);
  expect(stats.retry).toEqual(["0003"]);
});
test("new study summaries show two grades and retain historical again ratings", () => {
  const session = openSession(
    emptyProfile(),
    "new",
    ["0001", "0002"],
    today,
    "0",
  ).sessions.new!;
  const list = [event("hard"), event("good", 1)];
  expect(sessionCounts(session, list)).toEqual([
    { rating: "hard", count: 1 },
    { rating: "good", count: 0 },
  ]);
  expect(
    sessionCounts(session, [...list, event("again", 0, "0002")])[0],
  ).toEqual({ rating: "again", count: 1 });
});
test("empty, skipped, already rated, hidden and last cards", () => {
  const profile = emptyProfile();
  expect(openSession(profile, "new", [], today, "a")).toBe(profile);
  const next = openSession(
    profile,
    "new",
    ["0001", "0002", "0003"],
    today,
    "a",
  );
  const s = next.sessions.new!;
  expect(rate(s, "good", now)?.event.rating).toBe("good");
  expect(rate(s, "hard", now)?.session.cursor).toBe(1);
  expect(rate({ ...s, revealed: true }, "good", now + 1)).toBeNull();
  const second = rate(
    { ...s, cursor: 1, revealed: true },
    "hard",
    now,
  )!.session;
  expect(second.cursor).toBe(2);
  expect(second.revealed).toBe(false);
  expect(
    rate({ ...second, cursor: 1, revealed: true }, "good", now),
  ).toBeNull();
  const third = rate({ ...second, revealed: true }, "again", now)!.session;
  expect(third.cursor).toBe(0);
  expect(complete(third)).toBe(false);
  expect(
    complete(rate({ ...third, revealed: true }, "good", now)!.session),
  ).toBe(true);
});
test("independent retry session can resume until midnight", () => {
  const ongoing: Session = {
    mode: "retry",
    studyDate: today,
    queue: ["0001", "0002"],
    cursor: 1,
    ratedIds: ["0001"],
    revealed: true,
    id: "retry-attempt",
  };
  const profile = { ...emptyProfile(), sessions: { retry: ongoing } };
  expect(pending(profile, "retry", addDays(today, 1))).toBeUndefined();
  expect(
    openSession(profile, "retry", ["0002"], today, "new").sessions.retry,
  ).toEqual(ongoing);
});
test("exam references rank words stably and regroup days without changing the source", () => {
  const source = Array.from({ length: 22 }, (_, i) => ({
    ...demo.words[0],
    id: String(i + 1).padStart(4, "0"),
    day: 1 + Math.floor(i / 20),
  }));
  source[19].examRefs = ["국25-01"];
  source[20].examRefs = ["지26-04"];
  source[21].examRefs = ["국25-01", "지26-04"];
  const words = studyOrder(source);
  expect(source[21]).toMatchObject({ id: "0022", day: 2 });
  expect(words[0]).toMatchObject({ id: "0022", day: 1 });
  expect(words[19].day).toBe(1);
  expect(words[20]).toMatchObject({ id: "0018", day: 2 });
  const progress = replay([event("good", -1, "0022")]);
  const plan = nextLesson(words, progress, emptyProfile(), today, 0);
  expect(plan.queue.slice(0, 3)).toEqual(["0020", "0021", "0001"]);
  expect(plan.word?.id).toBe("0020");
  expect(
    newQueue(words, progress, { ...defaultSettings, startDay: 2 }, 0)[0],
  ).toBe("0018");
});
test("only the matching edition ranks unmarked words and keeps basic words last", () => {
  const ids = Object.values(grade9.groups).flat();
  expect(new Set(ids).size).toBe(2801);
  expect(ids).toHaveLength(2801);
  expect(ids.every((id) => Number.isInteger(id) && id >= 1 && id <= 3000)).toBe(true);
  const source = [1, 2, 33, 151, 1201, 1203, 2742].map((id) => ({
    ...demo.words[0],
    id: String(id).padStart(4, "0"),
    examRefs: id === 151 ? ["국25-02"] : [],
  }));
  const ordered = studyOrder(source, grade9.bookKey);
  expect(ordered.map((w) => [w.id, w.studyGroup])).toEqual([
    ["0151", "기출 확인"],
    ["1203", "최빈출 단어"],
    ["1201", "빈출 단어"],
    ["2742", "빈출 숙어"],
    ["0033", "출제 예상 어휘"],
    ["0002", "출제 예상 어휘"],
    ["0001", "출제 예상 어휘"],
  ]);
  expect(ordered.slice(1).every((w) => !w.examRefs.length)).toBe(true);
  expect(studyOrder(source, "other")[1]).toMatchObject({
    id: "0001",
    studyGroup: undefined,
  });
});
test("DAY practice only resumes when the entire selection still matches", () => {
  const ids = ["0001", "0002"];
  const profile = openSession(emptyProfile(), "day", ids, today, "old");
  expect(openSession(profile, "day", [...ids], today, "new").sessions.day?.id).toBe("old");
  const changed = openSession(profile, "day", ["0001", "0003"], today, "new");
  expect(changed.sessions.day?.queue).toEqual(["0001", "0003"]);
});
test("an existing lesson keeps its queue and previews the saved card by ID", () => {
  const queue = ["0001", "0002"];
  const profile = openSession(emptyProfile(), "new", queue, today, "0");
  profile.sessions.new!.cursor = 1;
  const words = studyOrder([
    demo.words[0],
    { ...demo.words[1], examRefs: ["국25-01"] },
  ]);
  const plan = nextLesson(words, {}, profile, today, 0);
  expect(plan.queue).toEqual(["0001", "0002"]);
  expect(plan.word?.id).toBe("0002");
});
test("new queue crosses day boundaries, wraps and ends", () => {
  const words = Array.from({ length: 45 }, (_, i) => ({
    ...demo.words[0],
    id: String(i + 1).padStart(4, "0"),
    day: 1 + Math.floor(i / 20),
  }));
  const p = replay([event("again")]);
  expect(newQueue(words, p, { ...defaultSettings, goal: 30 }, 1).at(-1)).toBe(
    "0030",
  );
  expect(
    newQueue(words, p, { ...defaultSettings, startDay: 3 }, 0).slice(4, 6),
  ).toEqual(["0045", "0002"]);
  expect(
    newQueue(
      words,
      replay(words.map((w) => event("good", 0, w.id))),
      defaultSettings,
      0,
    ),
  ).toEqual([]);
});
test("only an explicit start opens the next set, skipping learned words and respecting a short last set", () => {
  const words = Array.from({ length: 23 }, (_, i) => ({
    ...demo.words[0],
    id: String(i + 1).padStart(4, "0"),
    day: Math.floor(i / 20) + 1,
  }));
  const ids = words.map((w) => w.id);
  const profile = emptyProfile();
  profile.settings.goal = 10;
  const first = openSession(profile, "new", ids.slice(0, 10), today, "first");
  first.sessions.new!.ratedIds = ids.slice(0, 10);
  const log = ids.slice(0, 10).map((id) => event("good", 0, id));
  log.push(event("hard", -1, "0014"));
  const plan = nextLesson(words, replay(log), first, today, 10);
  expect(plan.goalMet).toBe(true);
  expect(plan.queue).toHaveLength(10);
  expect(plan.queue).not.toContain("0014");
  expect(plan.word?.id).toBe("0011");
  expect(first.sessions.new?.id).toBe("first");
  expect(complete(first.sessions.new!)).toBe(true);
  const extra = openSession(first, "new", plan.queue, today, "extra");
  expect(extra.sessions.new?.id).toBe("extra");
  expect(extra.settings.goal).toBe(10);
  extra.sessions.new!.ratedIds = [...plan.queue];
  const progress = replay([
    ...log,
    ...plan.queue.map((id) => event("good", 0, id)),
  ]);
  expect(nextLesson(words, progress, extra, today, 20).queue).toEqual([
    "0022",
    "0023",
  ]);
  const all = replay(ids.map((id) => event("good", 0, id)));
  const finished = nextLesson(words, all, extra, today, 23);
  expect(finished.queue).toEqual([]);
  expect(finished.word).toBeUndefined();
});
test("backups validate membership, uniqueness and dates", () => {
  const profile = openSession(emptyProfile(), "new", ["0001"], today, "0");
  profile.sessions.new!.ratedIds = ["0001"];
  const data = {
    ...demo,
    profile,
    events: [event("good")],
    exportedAt: new Date(now).toISOString(),
  };
  expect(readBackup(data).events).toEqual(data.events);
  expect(() => readBackup({ ...data, events: [] })).toThrow();
  expect(() =>
    readBackup({ ...data, events: [...data.events, ...data.events] }),
  ).toThrow();
  expect(() =>
    readBackup({
      ...data,
      events: [{ ...data.events[0], studyDate: "2026-01-01" }],
    }),
  ).toThrow();
});
test("import rejects wrong counts, broken references, duplicate IDs and invalid day", () => {
  const words = Array.from({ length: 3000 }, (_, i) => ({
    ...demo.words[0],
    sourcePage: 11,
    id: String(i + 1).padStart(4, "0"),
    day: Math.floor(i / 20) + 1,
    senses:
      i < 60
        ? [{ meaningKo: "샘플", exampleEn: "A sample", translationKo: null }]
        : [],
    supplementalPage: i < 60 ? 418 : null,
  }));
  const data = { ...demo, words };
  expect(datasetSchema.safeParse(data).success).toBe(true);
  expect(datasetSchema.safeParse(demo).success).toBe(false);
  for (const patch of [
    { id: "0002" },
    { day: 2 },
    { senses: [] },
    { exampleEn: null },
    { meaningsKo: [] },
  ]) {
    expect(
      datasetSchema.safeParse({
        ...data,
        words: [{ ...words[0], ...patch }, ...words.slice(1)],
      }).success,
    ).toBe(false);
  }
});
