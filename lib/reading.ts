import grade9 from "./grade9-order.json";
import type { StudyWord } from "./engine";

export function hasReading(datasetId: string, book: string | null) {
  return datasetId === "sample" || book === grade9.bookKey;
}

// Only use English quoted in the questions, never the choices or answer key.
export function readingTargets(questions: readonly { prompt: string }[]) {
  const targets = new Set<string>();
  for (const { prompt } of questions) {
    for (const [, phrase] of prompt.matchAll(/[‘“"']([a-z0-9]+(?:[-'’\s]+[a-z0-9]+)*)[’”"']/gi)) {
      if (/[a-z]/i.test(phrase)) targets.add(phrase.toLowerCase().replaceAll("’", "'"));
    }
  }
  return [...targets];
}

export function targetRanges(text: string, targets: readonly string[]) {
  if (!targets.length) return [];
  const alternatives = targets
    .map((t) => t.replace(/[.*+?^{}$()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"))
    .sort((a, b) => b.length - a.length);
  const pattern = new RegExp("(?<![a-z0-9'-])(?:" + alternatives.join("|") + ")(?![a-z0-9'-])", "gi");
  return Array.from(text.replaceAll("’", "'").matchAll(pattern), (m) => ({
    start: m.index, end: m.index + m[0].length,
  }));
}

// AI vocabulary questions mark the intended occurrence explicitly, even if
// the same word appears in other sentences. Strip only the display markup.
export function markedPassage(passage: string) {
  const ranges: { start: number; end: number }[] = [];
  const text = passage.replace(/\[([a-zA-Z][^\]\n]{0,60})\]/g, (_, term: string, offset: number) => {
    const start = offset - 2 * ranges.length;
    ranges.push({ start, end: start + term.length });
    return term;
  });
  return { text, ranges };
}

export function inPassage(passage: string, term: string) {
  const text = " " + passage.toLowerCase().replace(/[^a-z'-]+/g, " ") + " ";
  return text.includes(" " + term.toLowerCase() + " ");
}

export function passageWords(words: StudyWord[], day: number, passage: string) {
  return words.filter((w) => w.day === day && inPassage(passage, w.word));
}
