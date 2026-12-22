import { expect, test } from "vitest";
import lessons from "../../app/grammar/lessons.json";
import sample from "../../app/grammar/sample.json";
import passages from "../../app/reading/passages.json";
import samplePassage from "../../app/reading/sample.json";
import { updateReviewIds } from "../../lib/practice";
import { emptyProfile } from "../../lib/schema";
import { cloudRecord } from "../../lib/cloud-schema";
import { readBackup } from "../../lib/engine";

test("grammar has 150 DAYs with examples, annotated reading excerpts and 750 unique items", () => {
  expect(lessons).toHaveLength(150);
  const sentences = new Set<string>();
  for (const item of [...lessons, sample]) {
    const reading = item === sample ? samplePassage : passages[item.day - 1];
    expect(item.day).toBe(reading.day);
    expect(item.example).toMatch(/^[^\[\]]*\[[^\[\]]+\][^\[\]]*$/);
    expect(item.exampleKo).toMatch(/[가-힣]/);
    expect(reading.passage).toContain(item.parts.map((part) => part.text).join(" "));
    expect(item.parts.map((part) => part.role)).toContain("동사");
    for (const text of [item.title, item.rule, item.translation, item.note])
      expect(text).toMatch(/[가-힣]/);
    expect(item.questions).toHaveLength(5);
    item.questions.forEach((q, i) => {
      expect(q.id).toBe((item.day - 1) * 5 + i + 1);
      expect(q.prompt.split("_____")).toHaveLength(2);
      expect(q.choices).toHaveLength(4);
      expect(new Set(q.choices).size).toBe(4);
      expect(q.choices[q.answer]).toBeTruthy();
      expect(q.reason).toMatch(/[가-힣]/);
      expect(q.translation).toMatch(/[가-힣]/);
      sentences.add(q.prompt.replace("_____", q.choices[q.answer]));
    });
  }
  expect(sentences.size).toBe(755);
  expect(lessons.flatMap((day) => day.questions.map((q) => q.id)))
    .toEqual(Array.from({ length: 750 }, (_, i) => i + 1));
});

test("review keeps other days, drops correct retries and rotates mistakes without duplicates", () => {
  const [a, b] = lessons[0].questions;
  const misses = updateReviewIds([750, a.id], [a, b], [(a.answer + 1) % 4, (b.answer + 1) % 4]);
  expect(misses).toEqual([750, a.id, b.id]);
  expect(updateReviewIds(misses, [a], [(a.answer + 1) % 4])).toEqual([750, b.id, a.id]);
  expect(updateReviewIds(misses, [a, b], [a.answer, b.answer])).toEqual([750]);
});

test("grammar review IDs round-trip with the profile and respect edition limits", () => {
  const profile = emptyProfile();
  const record = { profile, events: [] };
  expect(cloudRecord.parse(record)).toEqual(record);
  profile.settings.grammarReviewIds = [1, 750];
  expect(cloudRecord.parse(record)).toEqual(record);
  const backup = {
    ...record, schemaVersion: 1, datasetId: "sample",
    sourceSha256: "0".repeat(64), exportedAt: new Date(0).toISOString(),
  };
  expect(() => readBackup(backup)).toThrow();
  profile.settings.grammarReviewIds = [1, 5];
  expect(readBackup(backup).profile.settings.grammarReviewIds).toEqual([1, 5]);
  for (const ids of [[0], [1, 1], [3001], [1.5]]) {
    profile.settings.grammarReviewIds = ids;
    expect(cloudRecord.safeParse(record).success).toBe(false);
  }
});
