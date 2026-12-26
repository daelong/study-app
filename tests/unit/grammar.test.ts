import { expect, test } from "vitest";
import { grammarQuestions } from "../../app/grammar/bank";
import { chapters, practiceStart } from "../../app/grammar/concepts/catalog";
import explanations from "../../app/grammar/concepts/explanations.json";
import lessons from "../../lib/server/grammar/lessons.json";
import questions from "../../lib/server/grammar/questions.json";
import related from "../../lib/server/grammar/related.json";
import sample from "../../app/grammar/sample.json";
import passages from "../../lib/server/reading/passages.json";
import samplePassage from "../../app/reading/sample.json";
import { positionOf, updateReviewIds } from "../../lib/practice";
import { emptyProfile } from "../../lib/schema";
import { cloudRecord } from "../../lib/cloud-schema";
import { readBackup } from "../../lib/engine";

test("grammar JSON has 3,000 questions in the saved practice order", () => {
  expect(questions.map((item) => item.number)).toEqual(Array.from({ length: 3000 }, (_, i) => i + 1));
});

test("each mixed grammar item has its own review rule and the original lesson links stay intact", () => {
  const numbers = related.flatMap((entry) => entry.numbers).sort((a, b) => a - b);
  expect(numbers).toEqual(questions.filter((_, i) => i % 20 >= 5).map((q) => q.number));
  for (const { day } of lessons) {
    for (const q of grammarQuestions(day, false)) {
      const point = q.lesson ?? q.point;
      expect(point?.title).toMatch(/[가-힣]/);
      expect(point?.rule).toMatch(/[가-힣]/);
      if (point?.day) expect(lessons[point.day - 1].title).toBe(point.title);
    }
  }
  const trial = grammarQuestions(1, true);
  expect(trial[5].point?.day).toBe(16);
  expect(trial[6].point?.title).toBe("완료 수동태");
  expect(trial[11].point?.rule).toContain("one");
});

test("grammar has 150 DAYs with examples, annotated reading excerpts and 750 unique items", () => {
  expect(lessons).toHaveLength(150);
  const sentences = new Set<string>();
  const linked = lessons.map((item) => grammarQuestions(item.day, false)[0].lesson!);
  for (const item of [...linked, sample]) {
    const group = passages[item.day - 1];
    const reading = item === sample ? samplePassage : group.passages[0];
    expect(item.day).toBe(item === sample ? samplePassage.day : group.day);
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
  expect(linked.flatMap((day) => day.questions.map((q) => q.id)))
    .toEqual(Array.from({ length: 750 }, (_, i) => i + 1));
});

test("each concept explanation discusses the highlighted words in its example", () => {
  expect(explanations).toHaveLength(lessons.length);
  for (const [i, lesson] of lessons.entries()) {
    const focus = lesson.example.split(/[\[\]]/)[1].toLowerCase().match(/[a-z]+/g)!;
    const words = explanations[i].toLowerCase().match(/[a-z]+/g);
    expect(focus.some((word) => words?.includes(word)), lesson.title).toBe(true);
  }
});

test("concept chapters cover every lesson once and link to its five practice questions", () => {
  const days = chapters.flatMap(({ start, end }) =>
    Array.from({ length: end - start + 1 }, (_, i) => start + i),
  );
  expect(days).toEqual(lessons.map((lesson) => lesson.day));
  for (const lesson of lessons) {
    const number = practiceStart(lesson.day);
    const { day, index } = positionOf(number);
    const items = grammarQuestions(day, false).slice(index, index + 5);
    expect(items.map((q) => q.prompt)).toEqual(questions.slice(number - 1, number + 4).map((q) => q.prompt));
    expect(items.every((q) => q.lesson?.day === lesson.day)).toBe(true);
  }
});

test("review keeps other days, drops correct retries and rotates mistakes without duplicates", () => {
  const [a, b] = grammarQuestions(1, false)[0].lesson!.questions;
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
