import { z } from "zod";
import { eventSchema, profileSchema } from "./schema";
import { readBackup, studyDate } from "./engine";

export const keySchema = z.string().regex(/^[0-9a-f]{64}$/);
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
const base = {
  key: keySchema,
  owner: z.uuid(),
  revision: z.uuid().nullable(),
  profile: recordProfile,
};
export const writeSchema = z
  .discriminatedUnion("kind", [
    z.strictObject({
      ...base,
      kind: z.literal("edit"),
      event: recordEvent.optional(),
    }),
    z.strictObject({
      ...base,
      kind: z.literal("replace"),
      events: z.array(recordEvent),
    }),
  ])
  .refine((write) => {
    if (write.kind === "replace") return cloudRecord.safeParse(write).success;
    const e = write.event;
    if (!e) return true;
    const active = write.profile.active;
    const session = active && write.profile.sessions[active];
    return (
      session?.id === e.sessionId &&
      session.studyDate === e.studyDate &&
      session.ratedIds.at(-1) === e.wordId
    );
  });
