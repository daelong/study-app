import { test, expect } from "vitest";
import { readingLines, tokens } from "../../lib/text-selection";
import lessons from "../../app/reading/passages.json";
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

test("all reading passages retain their exact English and have per-sentence translations", () => {
  for (const lesson of [sample, ...lessons]) {
    const lines = readingLines(lesson.day, lesson.passage, lesson.translation);
    expect(lines.map((line) => line.text + (line.space ?? "")).join("")).toBe(
      lesson.passage,
    );
    for (const line of lines) expect(line.translation).toMatch(/[가-힣]/);
  }
  const section = (day: number) => {
    const item = lessons[day - 1];
    return readingLines(day, item.passage, item.translation);
  };
  expect(section(23)[1].translation).toContain("설계자");
  expect(section(14).at(-1)?.translation).toContain("두 번째 표지판");
  expect(section(33)[2].translation).toContain("상세 설명");
});
