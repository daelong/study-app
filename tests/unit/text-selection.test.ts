import { test, expect } from "vitest";
import { readingLines, tokens } from "../../lib/text-selection";
import groups from "../../lib/server/reading/passages.json";
import sample from "../../app/reading/sample.json";

test("keeps apostrophes, hyphens, repeated occurrences and original character offsets", () => {
  const text = "It’s a two-hour wait, isn't it? Wait!";
  const words = tokens(text);
  expect(words.map((w) => w.text)).toEqual([
    "It’s",
    "a",
    "two-hour",
    "wait",
    "isn't",
    "it",
    "Wait",
  ]);
  expect(words.map((w) => text.slice(w.start, w.end))).toEqual(
    words.map((w) => w.text),
  );
  expect(tokens("___...")).toEqual([]);
});

test("preserves every passage and the original sentence translations", () => {
  for (const { day, passages } of [{ day: sample.day, passages: [sample] }, ...groups]) {
    for (const [index, { passage, translation }] of passages.entries()) {
      const lines = readingLines(day, passage, translation, index);
      expect(lines.map((line) => line.text + (line.space ?? "")).join("")).toBe(passage);
      if (index === 0) {
        for (const line of lines) expect(line.translation).toMatch(/[가-힣]/);
      }
    }
  }
  const section = (day: number) => {
    const item = groups[day - 1].passages[0];
    return readingLines(day, item.passage, item.translation, 0);
  };
  expect(section(23)[1].translation).toContain("설계자");
  expect(section(14).at(-1)?.translation).toContain("두 번째 표지판");
  expect(section(33)[2].translation).toContain("상세 설명");
});

test("additional passages do not reuse the original passage's sentence order", () => {
  const lines = readingLines(8, "One. Two.", "하나. 둘.", 1);
  expect(lines.map((line) => line.translation)).toEqual(["하나.", "둘."]);
  const reordered = readingLines(8, "(A) Two. (B) One.", "하나. 둘.", 1);
  expect(reordered.every((line) => line.translation === undefined)).toBe(true);
});
