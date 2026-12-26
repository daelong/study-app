import { expect, test } from "vitest";
import groups from "../../lib/server/reading/passages.json";
import sample from "../../app/reading/sample.json";
import { demo } from "../../lib/demo";
import grade9 from "../../lib/grade9-order.json";
import { hasReading, markedPassage, passageWords, readingTargets, targetRanges } from "../../lib/reading";
import { readingLines } from "../../lib/text-selection";
import { emptyProfile } from "../../lib/schema";
import { cloudRecord } from "../../lib/cloud-schema";
import { readBackup } from "../../lib/engine";

test("each group starts with its own translated passage and two four-choice questions", () => {
  expect(groups.map((item) => item.day)).toEqual(
    Array.from({ length: 150 }, (_, i) => i + 1),
  );
  const lessons = groups.map((item) => item.passages[0]);
  expect(new Set(lessons.map((item) => item.passage)).size).toBe(150);
  for (const item of [...lessons, sample]) {
    expect(item.passage.trim().split(/\s+/).length).toBeGreaterThanOrEqual(70);
    expect(item.translation).toMatch(/[가-힣]/);
    expect(item.questions).toHaveLength(2);
    for (const q of item.questions) {
      expect(q.prompt).toContain("?");
      expect(q.choices).toHaveLength(4);
      expect(new Set(q.choices).size).toBe(4);
      expect(q.choices[q.answer]).toBeTruthy();
      expect(q.explanation).toMatch(/[가-힣]/);
      if (q.type === "문맥 어휘")
        expect(item.passage.toLowerCase()).toContain(q.prompt.split("‘")[1].split("’")[0]);
      if (q.type === "빈칸 추론") expect(item.passage).toContain("___");
    }
  }
});

test("each quoted context target is underlined once across the shared passage", () => {
  let count = 0;
  for (const { day, passages } of groups) {
    for (const [index, { passage, translation, questions }] of passages.entries()) {
      const expected = questions.filter((q) => q.type === "문맥 어휘")
        .flatMap((q) => Array.from(q.prompt.matchAll(/‘([^’]+)’/g), (m) => m[1].toLowerCase()));
      const targets = readingTargets(questions);
      const actual = readingLines(day, passage, translation, index).flatMap(({ text }) =>
        targetRanges(text, targets).map(({ start, end }) => text.slice(start, end).toLowerCase()));
      expect(actual.sort()).toEqual(expected.sort());
      count += actual.length;
    }
  }
  expect(count).toBe(646);
});

test("underline complete phrases and preserve offsets after AI markup is removed", () => {
  const targets = readingTargets([{ prompt: "‘fine’의 의미는?" }, { prompt: "“take off”의 의미는?" }]);
  const sentence = "Refine a fine plan and TAKE  OFF.";
  expect(targetRanges(sentence, targets).map((r) => sentence.slice(r.start, r.end))).toEqual(["fine", "TAKE  OFF"]);
  const { text, ranges } = markedPassage("First [take off], then [land] and take off.");
  expect(text).toBe("First take off, then land and take off.");
  expect(ranges.map((r) => text.slice(r.start, r.end))).toEqual(["take off", "land"]);
});

test("only the matching edition and the separate sample offer reading practice", () => {
  expect(hasReading("course", grade9.bookKey)).toBe(true);
  expect(hasReading("course", "another-edition")).toBe(false);
  expect(hasReading(demo.datasetId, null)).toBe(true);
  expect(passageWords(demo.words, 1, sample.passage).map((w) => w.word))
    .toEqual(["sketchbook", "daybreak", "meadow"]);
});

test("passage vocabulary matches complete words and phrases from that DAY", () => {
  const words = ["in advance", "van", "apply"].map((word, i) => ({
    ...demo.words[i], word, day: i === 2 ? 2 : 1,
  }));
  expect(passageWords(words, 1, "Apply IN ADVANCE.")).toEqual([words[0]]);
});

test("reading mistakes survive profile sync independently of grammar and respect backup limits", () => {
  const profile = emptyProfile();
  const record = { profile, events: [] };
  profile.settings.grammarReviewIds = [1, 2];
  expect(cloudRecord.parse(record)).toEqual(record);
  profile.settings.readingReviewIds = [2, 299, 300];
  expect(cloudRecord.parse(record)).toEqual(record);
  const backup = {
    ...record, schemaVersion: 1, datasetId: "sample",
    sourceSha256: "0".repeat(64), exportedAt: new Date(0).toISOString(),
  };
  expect(() => readBackup(backup)).toThrow();
  profile.settings.readingReviewIds = [2];
  expect(readBackup(backup).profile.settings).toEqual(profile.settings);
  for (const ids of [[0], [2, 2], [3001], [1.5]]) {
    profile.settings.readingReviewIds = ids;
    expect(cloudRecord.safeParse(record).success).toBe(false);
  }
});

test("graded answers round-trip by DAY and subject within the edition's limits", () => {
  const profile = emptyProfile();
  const record = { profile, events: [] };
  const both = { grammar: [1, 0, 2, 3, 1], reading: [1, 2] };
  profile.settings.practiceAnswers = { 1: both, 150: { reading: [0, 3] } };
  expect(cloudRecord.parse(record)).toEqual(record);
  const backup = {
    ...record, schemaVersion: 1, datasetId: "sample",
    sourceSha256: "0".repeat(64), exportedAt: new Date(0).toISOString(),
  };
  expect(() => readBackup(backup)).toThrow();
  profile.settings.practiceAnswers = { 1: both };
  expect(readBackup(backup).profile).toEqual(profile);
  for (const answers of [
    { 0: both }, { 151: both }, { 1: { grammar: [0, 1] } },
    { 1: { reading: [0] } }, { 1: { reading: [0, 4] } },
  ]) {
    const settings = { ...profile.settings, practiceAnswers: answers };
    expect(cloudRecord.safeParse({ profile: { ...profile, settings }, events: [] }).success).toBe(false);
  }
});
