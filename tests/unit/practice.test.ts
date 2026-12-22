import { expect, test } from "vitest";
import { grammarQuestions } from "../../app/grammar/bank";
import { readingQuestions } from "../../app/reading/bank";
import { cloudRecord } from "../../lib/cloud-schema";
import { readBackup } from "../../lib/engine";
import {
  daySize, nextUnanswered, positionOf, practiceDays, questionCount,
  questionId, questionPosition, recordAnswer, type Question,
} from "../../lib/practice";
import { emptyProfile } from "../../lib/schema";

function valid(q: Question) {
  return q.prompt && q.type && /[가-힣]/.test(q.explanation) &&
    q.choices.length === 4 && new Set(q.choices).size === 4 &&
    q.choices.every((c) => c.trim()) && Number.isInteger(q.answer) && !!q.choices[q.answer];
}

test("3,000 questions per subject have answers, explanations and stable original IDs", () => {
  const grammar = new Set<string>();
  const reading = new Map<string, number>();
  for (let group = 1; group <= practiceDays; group++) {
    const exercises = grammarQuestions(group, false);
    const texts = readingQuestions(group, false);
    expect(exercises).toHaveLength(daySize);
    expect(texts).toHaveLength(daySize);
    expect(exercises.every((q) => valid(q) && q.translation && q.prompt.includes("_____"))).toBe(true);
    expect(texts.every((q) => valid(q) && q.passageKo && q.passage)).toBe(true);
    for (const q of exercises) grammar.add(q.prompt.replace("_____", q.choices[q.answer]));
    for (const [i, q] of texts.entries()) {
      reading.set(q.passage, (reading.get(q.passage) ?? 0) + 1);
      if (q.parts === 2) {
        const other = texts[i + (q.part === 1 ? 1 : -1)];
        // These starts must match commit_voca_reading_pair in Supabase.
        if (q.part === 1) expect([1, 6, 8]).toContain(i + 1);
        expect(other.passage).toBe(q.passage);
        expect(other.prompt).not.toBe(q.prompt);
      }
      if (i === 2) expect(q.passage.toLowerCase()).toContain(q.prompt.split(/[‘’]/)[1].toLowerCase());
    }
  }
  expect(grammar.size).toBe(3000);
  expect([...reading.values()].filter((n) => n === 2)).toHaveLength(450);
  expect([...reading.values()].filter((n) => n === 1)).toHaveLength(2100);
  expect(grammarQuestions(1, true)).toHaveLength(20);
  expect(readingQuestions(1, true)).toHaveLength(20);
});

test.each(["grammar", "reading"] as const)("%s review IDs retain their original meaning", (subject) => {
  const width = subject === "grammar" ? 5 : 2;
  const ids = new Set<number>();
  for (let n = 1; n <= questionCount; n++) {
    const { day, index } = positionOf(n);
    const id = questionId(subject, day, index);
    if (index < width) expect(id).toBe((day - 1) * width + index + 1);
    expect(questionPosition(subject, id)).toEqual({ day, index });
    ids.add(id);
  }
  expect(ids.size).toBe(3000);
  expect(Math.min(...ids)).toBe(1);
  expect(Math.max(...ids)).toBe(3000);
});

test("resuming advances across groups, preserves earlier grades and wraps to skipped questions", () => {
  const profile = emptyProfile();
  profile.settings.practiceAnswers = { 1: { grammar: [1, 0, 1, 1, 3], reading: [0, 1] } };
  expect(nextUnanswered(profile.settings, "grammar", 3000)).toBe(6);
  let saved = recordAnswer(profile.settings, "grammar", 20, 2, 1, false, 3000);
  expect(saved.practiceAnswers?.[1].grammar?.slice(0, 5)).toEqual([1, 0, 1, 1, 3]);
  expect(nextUnanswered(saved, "grammar", 3000)).toBe(21);
  expect(nextUnanswered(saved, "reading", 3000)).toBe(3);
  expect(saved.grammarReviewIds).toEqual([765]);
  saved = recordAnswer(saved, "grammar", 20, 2, 2, true, 3000);
  expect(saved.grammarReviewIds).toEqual([]);
  expect(saved.practiceAnswers?.[1].grammar?.[19]).toBe(1);
  saved = recordAnswer(saved, "grammar", 3000, 1, 3, false, 3000);
  expect(nextUnanswered(saved, "grammar", 3000)).toBe(6);
  expect(saved.grammarReviewIds).toEqual([3000]);
  expect(cloudRecord.parse({ profile: { ...profile, settings: saved }, events: [] }).profile.settings).toEqual(saved);
});

test("full queues and grades fit in the profile, sample backups accept only their own new items", () => {
  const profile = emptyProfile();
  const backup = {
    profile, events: [], schemaVersion: 1, datasetId: "sample",
    sourceSha256: "0".repeat(64), exportedAt: new Date(0).toISOString(),
  };
  profile.settings = recordAnswer(profile.settings, "reading", 20, 3, 0, false, 20);
  expect(readBackup(backup).profile).toEqual(profile);
  profile.settings.readingReviewIds = [319];
  expect(() => readBackup(backup)).toThrow();
  const all = Array.from({ length: 3000 }, (_, i) => i + 1);
  const picks = Array(20).fill(2);
  profile.settings = {
    ...profile.settings, grammarReviewIds: all, readingReviewIds: all,
    practiceAnswers: Object.fromEntries(Array.from({ length: 150 }, (_, i) =>
      [i + 1, { grammar: picks, reading: picks }])),
  };
  expect(nextUnanswered(profile.settings, "reading", 3000)).toBeNull();
  expect(nextUnanswered(profile.settings, "grammar", 3000)).toBeNull();
  expect(cloudRecord.safeParse({ profile, events: [] }).success).toBe(true);
  expect(Buffer.byteLength(JSON.stringify(profile))).toBeLessThan(400000);
});
