import { test, expect } from "vitest";
import { emptyProfile } from "../../lib/schema";
import { demo } from "../../lib/demo";
import { cloudRecord } from "../../lib/cloud-schema";
import { newQueue, readBackup } from "../../lib/engine";
import { noteSuggestions } from "../../lib/expressions";
import { wordNotes } from "../../lib/word-notes";

const note = {
  word: "Take a break",
  meaningKo: "휴식을 취하다",
  exampleEn: "Let's take a break after lunch.",
  translationKo: "점심을 먹고 좀 쉬자.",
};

test("the notebook survives backup and sync without changing DAY queues", () => {
  const profile = emptyProfile();
  const backup = {
    schemaVersion: 1,
    datasetId: "sample",
    sourceSha256: "0".repeat(64),
    profile,
    events: [],
    exportedAt: new Date(0).toISOString(),
  };
  expect(readBackup(backup).profile.settings.wordNotes).toBeUndefined();
  const before = newQueue(demo.words, {}, profile.settings, 0);
  for (const entry of [note, { ...note, rating: "hard" }, { ...note, rating: "good" }, { ...note, rating: "unrated" }] as const) {
    profile.settings.wordNotes = [entry];
    expect(cloudRecord.parse(backup).profile).toEqual(profile);
    expect(readBackup(backup).profile).toEqual(profile);
    expect(newQueue(demo.words, {}, profile.settings, 0)).toEqual(before);
  }
});

test("invalid, oversized, and duplicate entries cannot break a profile", () => {
  for (const notes of [
    [note, { ...note, word: " take   A BREAK " }],
    [{ ...note, word: "   " }],
    [{ ...note, word: "단어" }],
    [{ ...note, exampleEn: "" }],
    [{ ...note, rating: "again" }],
    [{ ...note, translationKo: "\u0000" }],
    [{ ...note, exampleEn: "x".repeat(401) }],
    Array.from({ length: 800 }, (_, i) => ({ ...note, word: "term" + i })),
  ])
    expect(wordNotes.safeParse(notes).success).toBe(false);
});

test("course suggestions match headwords, exact phrases or standalone tokens", () => {
  const suggest = noteSuggestions(demo.words, null);
  expect(suggest("  SKETCHBOOK ")).toEqual([
    {
      meaningKo: "스케치북",
      exampleEn: demo.words[0].exampleEn,
      translationKo: demo.words[0].translationKo,
    },
  ]);
  expect(suggest("in  my sketchbook")[0].meaningKo).toBe("내 스케치북에");
  expect(suggest("lighthouse")[0]).toMatchObject({
    meaningKo: "",
    exampleEn: demo.words[0].exampleEn,
  });
  expect(suggest("book")).toEqual([]);
  expect(suggest(".*")).toEqual([]);
  expect(suggest("new (word)")).toEqual([]);
});
