import { expect, test } from "vitest";
import { demo } from "../../lib/demo";
import { matchesExpression, studyExamples } from "../../lib/expressions";
import contexts from "../../lib/grade9-context.json";
import expressions from "../../lib/grade9-expressions.json";
import grade9 from "../../lib/grade9-order.json";

const word = {
  ...demo.words[0],
  id: "0003",
  word: "take",
  sourcePage: 11,
  meaningsKo: ["가지다"],
  exampleEn: "You can take [two] books.",
  translationKo: null,
};

test("all 3,000 primary entries have either a context or a set of expressions", () => {
  const primary = Object.keys(contexts).filter((key) => /^\d{4}$/.test(key));
  expect(primary.length + Object.keys(expressions).length).toBe(3000);
  for (const data of Object.values(contexts)) {
    expect(data.meaning).toMatch(/[가-힣]/);
    if ("frame" in data) expect(data.frame.split("#")).toHaveLength(2);
    if ("range" in data) expect(data.range[1] - data.range[0]).toBeGreaterThanOrEqual(2);
  }
});

test("the same verb has a separate gloss and translation for each expression", () => {
  const items = studyExamples(word, grade9.bookKey);
  expect(items.map(({ phrase, meaning }) => [phrase, meaning])).toEqual([
    ["take a break", "휴식을 취하다"],
    ["take a bus", "버스를 타다"],
    ["take responsibility", "책임을 지다"],
    ["It takes time", "시간이 걸린다"],
  ]);
  expect(items.every((item) => item.translation && item.text.includes(item.phrase))).toBe(true);
  expect(matchesExpression(word, "take a bus", grade9.bookKey)).toBe(true);
  expect(matchesExpression(word, "책임을 지다", grade9.bookKey)).toBe(true);
});

test("an unrelated edition keeps its literal text and meanings", () => {
  expect(studyExamples(word, "other")[0]).toMatchObject({
    text: word.exampleEn,
    phrase: "",
    meaning: "가지다",
  });
  expect(matchesExpression(word, "take a bus", "other")).toBe(false);
});

test("a usage is placed in a sentence without modifying the imported word", () => {
  const entry = { ...word, id: "3000", word: "correspond to", exampleEn: null, usage: "correspond to the source figures" };
  const [item] = studyExamples(entry, grade9.bookKey);
  expect(item.text).toBe("The published figures must correspond to the source figures.");
  expect(item.phrase).toBe(entry.usage);
  expect(entry.exampleEn).toBeNull();
});

test("phrases in inflected and supplementary sentences exclude punctuation", () => {
  const entry = {
    ...word,
    id: "0001",
    word: "run",
    exampleEn: "Our team runs a weekly coding workshop.",
    senses: [{ meaningKo: "운영하다", exampleEn: "Sue runs a small store.", translationKo: null }],
  };
  expect(studyExamples(entry, grade9.bookKey).map((item) => item.phrase)).toEqual([
    "runs a weekly coding workshop",
    "runs a small store",
  ]);
});

test("all samples have a playable expression and preserve their sentence", () => {
  for (const w of demo.words) {
    const [item] = studyExamples(w, null);
    expect(item.text).toBe(w.exampleEn);
    expect(item.phrase).toContain(" ");
    expect(item.meaning).toMatch(/[가-힣]/);
  }
});
