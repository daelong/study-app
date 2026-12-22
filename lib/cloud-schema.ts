import { z } from "zod";
import { eventSchema, modes, profileSchema, uniqueIds, wordId, type ReviewEvent } from "./schema";
import { readBackup, studyDate } from "./engine";
import { questionCount } from "./practice";
import { wordNote } from "./word-notes";

export const keySchema = z.string().regex(/^[0-9a-f]{64}$/);
// SQL identity is bigint. Keep it lossless even after Number.MAX_SAFE_INTEGER.
export const cursorSchema = z
  .string()
  .regex(/^(0|[1-9][0-9]{0,18})$/)
  .refine((s) => s.length < 19 || s <= "9223372036854775807");
export const commitSchema = z.object({
  revision: z.uuid(),
  cursor: cursorSchema,
});
const sessionId = /^[0-9a-f]{32}$/;
const recordProfile = profileSchema.refine(
  (p) =>
    (!p.active || p.sessions[p.active]) &&
    Object.entries(p.sessions).every(
      ([mode, s]) => s && s.mode === mode && sessionId.test(s.id),
    ),
);
const recordEvent = eventSchema.refine(
  (e) =>
    sessionId.test(e.sessionId) &&
    e.id === e.sessionId + ":" + e.wordId &&
    e.studyDate === studyDate(Date.parse(e.reviewedAt)),
);
const grades = ["again", "hard", "good"] as const;
const packedEvent = z.tuple([
  z.string().regex(sessionId),
  z.int().min(1).max(3000),
  z.int().min(0).max(2),
  z.int().min(-62135596800000).max(253402268399999),
]);
export function packEvent(e: ReviewEvent): z.infer<typeof packedEvent> {
  return [
    e.sessionId,
    Number(e.wordId),
    grades.indexOf(e.rating),
    Date.parse(e.reviewedAt),
  ];
}
export const unpackEvent = packedEvent
  .transform(([sessionId, num, grade, ms]) => {
    const wordId = String(num).padStart(4, "0");
    return {
      id: sessionId + ":" + wordId,
      wordId,
      sessionId,
      rating: grades[grade],
      studyDate: studyDate(ms),
      reviewedAt: new Date(ms).toISOString(),
    };
  })
  .pipe(recordEvent);
export const pageSchema = commitSchema.extend({
  profile: recordProfile.nullable(),
  replace: z.boolean(),
  more: z.boolean(),
  packed: z.array(unpackEvent).max(500),
});
export const cloudRecord = z
  .object({ profile: recordProfile, events: z.array(recordEvent) })
  .refine((data) => {
    try {
      readBackup({
        ...data,
        schemaVersion: 1,
        datasetId: "cloud",
        sourceSha256: "0".repeat(64),
        exportedAt: new Date(0).toISOString(),
      });
      return true;
    } catch {
      return false;
    }
  });
const version = {
  key: keySchema,
  owner: z.uuid(),
  revision: z.uuid().nullable(),
};
const base = { ...version, profile: recordProfile };
const sessionRef = { ...version, mode: z.enum(modes), sessionId: z.string().regex(sessionId) };
const preferenceChanges = profileSchema.shape.settings
  .pick({ theme: true, goal: true, speed: true, startDay: true })
  .partial().strict().refine((changes) => Object.keys(changes).length > 0);
export const writeSchema = z
  .discriminatedUnion("kind", [
    z.strictObject({ ...version, kind: z.literal("reset") }),
    z.strictObject({ ...version, kind: z.literal("settings"), changes: preferenceChanges }),
    z.strictObject({
      ...version,
      kind: z.literal("note"),
      original: wordNote.shape.word.nullable(),
      changes: z.strictObject(wordNote.shape).partial()
        .refine((changes) => Object.keys(changes).length > 0).nullable(),
    }).refine(({ original, changes }) => original !== null || wordNote.safeParse(changes).success),
    z.strictObject({
      ...sessionRef,
      kind: z.literal("start"),
      studyDate: z.iso.date(),
      queue: uniqueIds.nonempty(),
    }),
    z.strictObject({ ...sessionRef, kind: z.literal("resume") }),
    z.strictObject({ ...version, kind: z.literal("bookmark"), wordId, marked: z.boolean() }),
    z.strictObject({
      ...version,
      kind: z.literal("rating"),
      event: recordEvent,
      cursor: z.int().min(0).max(2999).nullable(),
      discard: z.array(z.enum(["new", "hard"])).max(2)
        .refine((items) => new Set(items).size === items.length),
    }).refine((write) => write.cursor !== null || !write.discard.length),
    z.strictObject({
      ...version,
      kind: z.literal("practice"),
      subject: z.enum(["grammar", "reading"]),
      number: z.int().min(1).max(questionCount),
      pick: z.int().min(0).max(3),
      secondPick: z.int().min(0).max(3).optional(),
      review: z.boolean(),
    }).refine((item) => item.secondPick === undefined || item.subject === "reading"),
    z.strictObject({
      ...base,
      kind: z.literal("edit"),
      event: recordEvent.optional(),
    }),
    // Another device may have switched sessions while a grade was offline.
    z.strictObject({ ...base, kind: z.literal("history"), event: recordEvent }),
    z.strictObject({
      ...base,
      kind: z.literal("replace"),
      events: z.array(z.union([unpackEvent, recordEvent])).max(100000),
    }),
  ])
  .refine((write) => {
    if (!("profile" in write)) return true;
    if (write.kind === "replace") return cloudRecord.safeParse(write).success;
    const e = write.event;
    if (!e) return true;
    const active = write.profile.active;
    if (write.kind === "history") {
      const prior = Object.values(write.profile.sessions).find(
        (s) => s?.id === e.sessionId,
      );
      return (
        !prior ||
        (prior.mode !== active &&
          prior.studyDate === e.studyDate &&
          prior.ratedIds.at(-1) === e.wordId)
      );
    }
    const session = active && write.profile.sessions[active];
    return (
      session?.id === e.sessionId &&
      session.studyDate === e.studyDate &&
      session.ratedIds.at(-1) === e.wordId
    );
  });
