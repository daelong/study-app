import { z } from "zod";
import { wordNotes } from "./word-notes";
import { daySize, questionCount } from "./practice";

const value = z.string().trim().min(1);
const ko = value.regex(/[가-힣]/);
const en = value.regex(/[a-z]/i);
export const wordId = z
  .string()
  .regex(/^\d{4}$/)
  .refine((s) => Number(s) > 0 && Number(s) <= 3000);
const day = z.int().min(1).max(150);
const datasetId = z.string().regex(/^[a-zA-Z0-9_:.-]{1,150}$/);
const sha = z.string().regex(/^[a-f0-9]{64}$/);
const word = z
  .object({
    id: wordId,
    day,
    category: value,
    word: en,
    partsOfSpeech: z.array(value),
    posInferred: z.boolean(),
    ipa: value.nullable(),
    meaningsKo: z
      .array(value)
      .nonempty()
      .refine((a) => /[가-힣]/.test(a.join(""))),
    exampleEn: en.nullable(),
    translationKo: ko.nullable(),
    usage: en.nullable(),
    patterns: z.array(value),
    related: z.array(value),
    examRefs: z.array(value),
    senses: z.array(
      z.object({ meaningKo: ko, exampleEn: en, translationKo: ko.nullable() }),
    ),
    detailed: z.boolean(),
    sourcePage: z.int().min(11).max(417),
    supplementalPage: z.int().min(418).max(437).nullable(),
  })
  .refine(
    (w) =>
      Boolean(w.exampleEn || w.usage) &&
      Boolean(w.senses.length) === Boolean(w.supplementalPage),
  );
export type Vocab = z.infer<typeof word>;
export const datasetSchema = z
  .object({
    schemaVersion: z.literal(1),
    datasetId,
    title: value,
    sourceSha256: sha,
    words: z.array(word).length(3000),
  })
  .refine(
    (d) =>
      d.words.every(
        (w, i) => Number(w.id) === i + 1 && w.day === Math.floor(i / 20) + 1,
      ) && d.words.filter((w) => w.senses.length).length === 60,
  );
export type Dataset = z.infer<typeof datasetSchema>;

export const modes = [
  "new",
  "review",
  "retry",
  "hard",
  "weak",
  "day",
  "bookmark",
] as const;
const mode = z.enum(modes);
export type Mode = z.infer<typeof mode>;
export const ratingLabels = { again: "다시", hard: "애매함", good: "암기함" };
const rating = z.enum(["again", "hard", "good"]);
export type Rating = z.infer<typeof rating>;
export const eventSchema = z.object({
  id: value,
  wordId,
  rating,
  reviewedAt: z.iso.datetime(),
  studyDate: z.iso.date(),
  sessionId: value,
});
export type ReviewEvent = z.infer<typeof eventSchema>;

export const uniqueIds = z
  .array(wordId)
  .max(3000)
  .refine((ids) => new Set(ids).size === ids.length);
const session = z
  .object({
    id: value,
    studyDate: z.iso.date(),
    mode,
    queue: uniqueIds,
    cursor: z.int().nonnegative(),
    ratedIds: uniqueIds,
    revealed: z.boolean(),
  })
  .refine((s) => {
    const ids = new Set(s.queue);
    return s.cursor < s.queue.length && s.ratedIds.every((id) => ids.has(id));
  });
export type Session = z.infer<typeof session>;
export const goals = [10, 20, 30, 40, 60] as const;
export const speeds = [0.8, 1, 1.2] as const;
const practiceDay = z.string().regex(/^[1-9]\d{0,2}$/).refine((key) => Number(key) <= 150);
const choice = z.int().min(0).max(3);
const dayPicks = z.array(choice.nullable()).length(daySize);
const reviewIds = z.array(z.int().min(1).max(questionCount)).max(questionCount)
  .refine((ids) => new Set(ids).size === ids.length);
const settings = z.object({
  theme: z.enum(["system", "light", "dark"]),
  goal: z.literal(goals),
  speed: z.literal(speeds),
  startDay: day.nullable(),
  wordNotes: wordNotes.optional(),
  practiceNext: z.partialRecord(z.enum(["grammar", "reading"]), z.int().min(1).max(questionCount)).optional(),
  practiceAnswers: z.record(practiceDay, z.object({
    grammar: z.union([dayPicks, z.array(choice).length(5)]).optional(),
    reading: z.union([dayPicks, z.array(choice).length(2)]).optional(),
  })).optional(),
  grammarReviewIds: reviewIds.optional(),
  readingReviewIds: reviewIds.optional(),
});
export type Settings = z.infer<typeof settings>;
export type Preferences = Pick<Settings, "theme" | "goal" | "speed" | "startDay">;
export const profileSchema = z.object({
  settings,
  bookmarks: uniqueIds,
  active: mode.nullable(),
  sessions: z.partialRecord(mode, session),
});
export type Profile = z.infer<typeof profileSchema>;
export const backupSchema = z.object({
  schemaVersion: z.literal(1),
  datasetId,
  sourceSha256: sha,
  exportedAt: z.iso.datetime(),
  profile: profileSchema,
  events: z.array(eventSchema),
});
export type Backup = z.infer<typeof backupSchema>;
export const defaultSettings: Settings = {
  goal: 20,
  speed: 1,
  startDay: null,
  theme: "system",
};
export function emptyProfile(): Profile {
  return {
    settings: { ...defaultSettings },
    active: null,
    sessions: {},
    bookmarks: [],
  };
}
