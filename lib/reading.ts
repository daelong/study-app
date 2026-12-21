import grade9 from "./grade9-order.json";
import type { StudyWord } from "./engine";

export function hasReading(datasetId: string, book: string | null) {
  return datasetId === "sample" || book === grade9.bookKey;
}

export function inPassage(passage: string, term: string) {
  const text = " " + passage.toLowerCase().replace(/[^a-z'-]+/g, " ") + " ";
  return text.includes(" " + term.toLowerCase() + " ");
}

export function passageWords(words: StudyWord[], day: number, passage: string) {
  return words.filter((w) => w.day === day && inPassage(passage, w.word));
}
