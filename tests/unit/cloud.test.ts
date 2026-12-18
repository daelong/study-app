import { expect, test } from "vitest";
import { writeSchema, cloudRecord } from "../../lib/cloud-schema";
import { emptyProfile } from "../../lib/schema";
import { openSession, rate, replaceSession } from "../../lib/engine";

const day = "2026-12-18";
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
  expect(parsed.profile).not.toHaveProperty("words");
  expect(
    writeSchema.safeParse({ ...edit, key: "raw dataset title" }).success,
  ).toBe(false);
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
