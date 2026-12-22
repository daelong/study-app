import type { Dataset, Vocab } from "./schema";
import samples from "./demo.json";
export const demoExpressions = new Map(
  samples.map(([word, , line, , meaning]) => [word, { line, meaning }]),
);
export const demo: Dataset = {
  schemaVersion: 1,
  datasetId: "sample",
  title: "체험용 단어장",
  sourceSha256: "0".repeat(64),
  words: samples.map(
    ([word, meaning, exampleEn, translationKo], index): Vocab => ({
      id: String(index + 1).padStart(4, "0"),
      word,
      meaningsKo: [meaning],
      exampleEn: exampleEn.replace(/[\[\]]/g, ""),
      translationKo,
      day: 1,
      category: "일상 속 영어",
      partsOfSpeech: ["n."],
      posInferred: false,
      ipa: null,
      usage: null,
      patterns: [],
      related: [],
      examRefs: [],
      senses: [],
      detailed: false,
      sourcePage: 0,
      supplementalPage: null,
    }),
  ),
};
