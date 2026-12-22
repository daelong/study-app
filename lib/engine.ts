import grade9 from "./grade9-order.json";
import { daySize, questionPosition } from "./practice";
import {
  backupSchema,
  type Session,
  type Profile,
  type ReviewEvent,
  type Rating,
  type Vocab,
  type Settings,
  type Mode,
} from "./schema";

export const dayLabel = (d: number) => "DAY " + String(d).padStart(3, "0");
// Seoul has UTC+9 year round. Always use UTC operations after shifting.
export function studyDate(time = Date.now()) {
  return new Date(time + 9 * 3600000).toISOString().slice(0, 10);
}
export function addDays(date: string, n: number) {
  return new Date(Date.parse(date + "T00:00:00Z") + 86400000 * n)
    .toISOString()
    .slice(0, 10);
}
export type Progress = {
  wordId: string;
  state: "learning" | "review" | "mastered";
  intervalDays: number;
  reviewStreak: number;
  dueAt: string;
  attempts: number;
  lapses: number;
  lastRating: Rating;
  lastReviewedAt: string;
  firstDate: string;
};
export type ProgressMap = Record<string, Progress | undefined>;
export function schedule(
  previous: Progress | undefined,
  e: ReviewEvent,
): Progress {
  const success = e.rating === "good";
  const last = previous && studyDate(Date.parse(previous.lastReviewedAt));
  // One advancement per calendar day. Extra practice cannot cancel a lapse.
  const advance = !last || last < e.studyDate;
  const streak = success ? (previous?.reviewStreak ?? 0) + Number(advance) : 0;
  const intervalDays = [1, 3, 7, 14, 30][Math.min(streak, 4)];
  const base = last && last > e.studyDate ? last : e.studyDate;
  return {
    wordId: e.wordId,
    attempts: (previous?.attempts ?? 0) + 1,
    lapses: (previous?.lapses ?? 0) + Number(e.rating === "again"),
    lastRating: e.rating,
    lastReviewedAt:
      previous && Date.parse(previous.lastReviewedAt) > Date.parse(e.reviewedAt)
        ? previous.lastReviewedAt
        : e.reviewedAt,
    firstDate: previous?.firstDate ?? e.studyDate,
    reviewStreak: streak,
    intervalDays,
    dueAt: addDays(base, intervalDays),
    state: streak >= 4 ? "mastered" : streak ? "review" : "learning",
  };
}
export function replay(events: ReviewEvent[]) {
  return projectHistory(events).progress;
}
export type DailyStats = Record<string, { fresh: number; reviews: number }>;
export function tally(previous: DailyStats, e: ReviewEvent, fresh: boolean) {
  const day = previous[e.studyDate] ?? { fresh: 0, reviews: 0 };
  previous[e.studyDate] = {
    fresh: day.fresh + Number(fresh),
    reviews: day.reviews + Number(!fresh),
  };
}
export function projectHistory(events: ReviewEvent[]) {
  const progress: ProgressMap = {},
    daily: DailyStats = {};
  for (const event of events) {
    const prior = progress[event.wordId];
    tally(daily, event, !prior);
    progress[event.wordId] = schedule(prior, event);
  }
  return { progress, daily };
}
export function summary(
  progress: ProgressMap,
  events: ReviewEvent[],
  today: string,
) {
  const all = Object.values(progress).filter((p): p is Progress => !!p);
  const ordered = all.sort(
    (a, b) =>
      a.dueAt.localeCompare(b.dueAt) || a.wordId.localeCompare(b.wordId),
  );
  const todayEvents = events.filter((e) => e.studyDate === today);
  const latest = new Map(todayEvents.map((e) => [e.wordId, e.rating]));
  const fresh = all.filter((p) => p.firstDate === today).length;
  return {
    total: all.length,
    fresh,
    mastered: all.filter((p) => p.state === "mastered").length,
    due: ordered.filter((p) => p.dueAt <= today).map((p) => p.wordId),
    hard: ordered.filter((p) => p.lastRating === "hard").map((p) => p.wordId),
    next: ordered.find((p) => p.dueAt > today)?.dueAt,
    weak: Array.from(
      new Set(
        todayEvents.filter((e) => e.rating !== "good").map((e) => e.wordId),
      ),
    ),
    retry: Array.from(latest)
      .filter(([, r]) => r === "again")
      .map(([id]) => id),
    reviews: todayEvents.length - fresh,
  };
}
// These IDs belong to one edition. Recommendations never count as exam references.
const recommendations = new Map<number, { group: string; rank: number }>();
for (const [group, ids] of Object.entries(grade9.groups)) {
  for (const id of ids)
    recommendations.set(id, { group, rank: recommendations.size });
}
export type StudyWord = Vocab & { studyGroup?: string };
export function studyOrder(words: Vocab[], book?: string | null): StudyWord[] {
  const ranked = book === grade9.bookKey;
  return words
    .map((word) => {
      const refs = word.examRefs.length;
      const pick =
        ranked && !refs ? recommendations.get(Number(word.id)) : undefined;
      return {
        word,
        rank: pick?.rank ?? -refs,
        studyGroup: refs ? "기출 확인" : pick?.group,
      };
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ word, studyGroup }, index) => ({
      ...word,
      day: Math.floor(index / 20) + 1,
      studyGroup,
    }));
}
export function newQueue(
  words: Vocab[],
  progress: ProgressMap,
  settings: Settings,
  fresh: number,
) {
  const start = ((settings.startDay ?? 1) - 1) * 20;
  const ordered = start
    ? [...words.slice(start), ...words.slice(0, start)]
    : words;
  return ordered
    .filter((w) => !progress[w.id])
    .slice(0, Math.max(0, settings.goal - fresh))
    .map((w) => w.id);
}
// Older sessions may contain the retired "again" grade.
export function sessionCounts(session: Session, events: ReviewEvent[]) {
  const counts = { again: 0, hard: 0, good: 0 };
  for (const e of events) {
    if (e.sessionId === session.id) counts[e.rating]++;
  }
  return (["again", "hard", "good"] as const)
    .filter((r) => r !== "again" || counts.again > 0)
    .map((rating) => ({ rating, count: counts[rating] }));
}
export const complete = (s: Session) =>
  s.queue.length > 0 && s.queue.length === s.ratedIds.length;
export function pending(profile: Profile, mode: Mode, today: string) {
  const session = profile.sessions[mode];
  return session && session.studyDate === today && !complete(session)
    ? session
    : undefined;
}
// Planning the next set is read-only. Only the learner's explicit start
// action creates a new session and replaces the completed one.
export function nextLesson(
  words: StudyWord[],
  progress: ProgressMap,
  profile: Profile,
  today: string,
  fresh: number,
) {
  const current = pending(profile, "new", today);
  const goalMet = fresh >= Math.min(profile.settings.goal, words.length);
  const queue =
    current?.queue ??
    newQueue(words, progress, profile.settings, goalMet ? 0 : fresh);
  const id = queue[current?.cursor ?? 0];
  const word = words.find((w) => w.id === id);
  return { queue, current, goalMet, word };
}
export function openSession(
  profile: Profile,
  mode: Mode,
  queue: string[],
  today: string,
  id: string,
): Profile {
  const previous = pending(profile, mode, today);
  const resume =
    previous &&
    (mode !== "day" ||
      (previous.queue.length === queue.length &&
        previous.queue.every((wordId, i) => wordId === queue[i])));
  const s = resume
    ? previous
    : {
        mode,
        queue,
        studyDate: today,
        id,
        ratedIds: [],
        cursor: 0,
        revealed: false,
      };
  if (!s.queue.length) return profile;
  return {
    ...profile,
    active: mode,
    sessions: { ...profile.sessions, [mode]: s },
  };
}
export function replaceSession(profile: Profile, s: Session): Profile {
  return { ...profile, sessions: { ...profile.sessions, [s.mode]: s } };
}
export function rate(s: Session, rating: Rating, now = Date.now()) {
  const wordId = s.queue[s.cursor];
  if (!wordId || s.ratedIds.includes(wordId) || s.studyDate !== studyDate(now))
    return null;
  const event: ReviewEvent = {
    wordId,
    id: s.id + ":" + wordId,
    sessionId: s.id,
    studyDate: s.studyDate,
    reviewedAt: new Date(now).toISOString(),
    rating,
  };
  const ratedIds = [...s.ratedIds, wordId];
  const done = new Set(ratedIds);
  let cursor = s.cursor;
  if (done.size < s.queue.length) {
    do {
      cursor = (cursor + 1) % s.queue.length;
    } while (done.has(s.queue[cursor]));
  }
  return { event, session: { ...s, ratedIds, cursor, revealed: false } };
}
export function readBackup(input: unknown) {
  const data = backupSchema.parse(input);
  const fail = () => {
    throw new Error("Invalid backup");
  };
  const limit = data.datasetId === "sample" ? 10 : 3000;
  const validId = (id: string) => Number(id) <= limit;
  if (
    !data.profile.bookmarks.every(validId) ||
    (limit === 10 && data.profile.settings.grammarReviewIds?.some((id) => questionPosition("grammar", id).day !== 1)) ||
    (limit === 10 && data.profile.settings.readingReviewIds?.some((id) => questionPosition("reading", id).day !== 1)) ||
    (limit === 10 && Object.values(data.profile.settings.practiceNext ?? {}).some((n) => n > daySize)) ||
    (limit === 10 && Object.keys(data.profile.settings.practiceAnswers ?? {}).some((d) => d !== "1")) ||
    (data.profile.settings.startDay ?? 1) > Math.ceil(limit / 20)
  )
    fail();
  const ids = new Map<string, Set<string>>();
  const dates = new Map<string, string>();
  for (const e of data.events) {
    if (
      !validId(e.wordId) ||
      (dates.has(e.sessionId) && dates.get(e.sessionId) !== e.studyDate)
    )
      fail();
    dates.set(e.sessionId, e.studyDate);
    if (
      e.id !== e.sessionId + ":" + e.wordId ||
      e.studyDate !== studyDate(Date.parse(e.reviewedAt))
    )
      fail();
    const seen = ids.get(e.sessionId) ?? new Set<string>();
    if (seen.has(e.wordId)) fail();
    seen.add(e.wordId);
    ids.set(e.sessionId, seen);
  }
  const { sessions, active } = data.profile;
  if (active && !sessions[active]) fail();
  const sessionIds = new Set<string>();
  for (const [mode, s] of Object.entries(sessions)) {
    if (!s) continue;
    if (
      sessionIds.has(s.id) ||
      !s.queue.every(validId) ||
      (dates.has(s.id) && dates.get(s.id) !== s.studyDate)
    )
      fail();
    sessionIds.add(s.id);
    const seen = ids.get(s.id);
    if (
      s.mode !== mode ||
      (seen?.size ?? 0) !== s.ratedIds.length ||
      !s.ratedIds.every((id) => seen?.has(id))
    )
      fail();
  }
  return data;
}
