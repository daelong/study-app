import grade9 from "./grade9-order.json";
import contextData from "./grade9-context.json";
import authored from "./grade9-expressions.json";
import { demoExpressions } from "./demo";
import type { Vocab } from "./schema";
import { noteLimits, termPattern, wordKey } from "./word-notes";

type Context = { meaning: string } & (
  | { range: number[]; translation?: string }
  | { frame: string; translation: string }
  | { line: string; translation: string }
);
const contexts: Record<string, Context> = contextData;
const expressions = new Map(Object.entries(authored));

function example(line: string, meaning: string, translation: string | null, marked = true) {
  const [before, phrase = "", after = ""] = marked ? line.split(/\[([^\]]+)\]/) : [line];
  return { before, phrase, after, text: before + phrase + after, meaning, translation };
}

function inContext(data: Context, text: string, translation: string | null) {
  if ("line" in data) return example(data.line, data.meaning, data.translation);
  if ("frame" in data) {
    const phrase = data.frame.startsWith("#") ? text[0].toUpperCase() + text.slice(1) : text;
    return example(data.frame.replace("#", `[${phrase}]`), data.meaning, data.translation);
  }
  // Word offsets are zero-based and end-exclusive to preserve inflections.
  const words = text.split(" ");
  const [start, end] = data.range;
  words[start] = "[" + words[start];
  words[end - 1] = words[end - 1].replace(/([.,;:?!]*)$/, "]$1");
  return example(words.join(" "), data.meaning, data.translation ?? translation);
}

export function studyExamples(w: Vocab, book: string | null) {
  const sample = !w.sourcePage && demoExpressions.get(w.word);
  if (sample) return [example(sample.line, sample.meaning, w.translationKo)];
  const current = book === grade9.bookKey;
  const custom = current && expressions.get(w.word);
  if (custom) return custom.map(([line, meaning, ko]) => example(line, meaning, ko));
  const context = (id: string, text: string, meaning: string, ko: string | null) =>
    current && contexts[id]
      ? inContext(contexts[id], text, ko)
      : example(text, meaning, ko, false);
  return [
    context(w.id, w.exampleEn ?? w.usage!, w.meaningsKo.join(" · "), w.translationKo),
    ...w.senses.map((sense, i) =>
      context(`${w.id}.${i}`, sense.exampleEn, sense.meaningKo, sense.translationKo),
    ),
  ];
}

export function matchesExpression(w: Vocab, query: string, book: string | null) {
  return studyExamples(w, book).some(
    (item) => item.text.toLowerCase().includes(query) || item.meaning.includes(query),
  );
}

// Only index the edition already available to this learner. A sentence can
// illustrate a word other than its headword, but the headword's gloss cannot.
export function noteSuggestions(words: Vocab[], book: string | null) {
  const entries = words.flatMap((w) =>
    studyExamples(w, book).map((item) => ({
      headword: wordKey(w.word),
      definition: w.meaningsKo.join(" · "),
      phrase: wordKey(item.phrase),
      text: wordKey(item.text),
      item,
    })),
  );
  return (word: string) => {
    const key = wordKey(word);
    if (!/[a-z]/.test(key)) return [];
    const match = termPattern(key);
    const direct = entries.filter(
      (e) => e.headword === key || e.phrase === key,
    );
    const matches = direct.length
      ? direct
      : entries.filter((e) => match.test(e.text));
    const seen = new Set<string>();
    return matches
      .flatMap(({ headword, definition, phrase, text, item }) => {
        if (
          seen.has(text) ||
          item.text.length > noteLimits.sentence ||
          (item.translation?.length ?? 0) > noteLimits.sentence
        )
          return [];
        seen.add(text);
        const gloss =
          headword === key ? definition : phrase === key ? item.meaning : "";
        return [
          {
            meaningKo: gloss.length <= noteLimits.meaning ? gloss : "",
            exampleEn: item.text,
            translationKo: item.translation ?? "",
          },
        ];
      })
      .slice(0, 10);
  };
}
