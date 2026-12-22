import { createHash } from "node:crypto";
import type { ExamRequest } from "../ai-practice";
import passages from "./grade9-passages.json";
import { notes } from "./grade9-notes";

const paperIds = {
  "2025 국가직 나": "2025-national-na",
  "2025 지방직 B": "2025-local-b",
  "2026 국가직 가": "2026-national-ga",
  "2026 지방직 D": "2026-local-d",
};

export const examPassages = (Object.keys(passages) as (keyof typeof notes)[]).flatMap(
  (paper) => passages[paper].map(({ numbers, ...parent }) => ({
    id: `${paperIds[paper]}:p${numbers[0]}`,
    paper,
    ...parent,
    questions: numbers.map((number) => {
      const [skill, clue, tags] = notes[paper][number - 1];
      return {
        id: `${paperIds[paper]}:${number}`,
        number, reference: `${paper}형 ${number}번 · ${skill}`, skill, clue, tags,
      };
    }),
  })),
);

export function matchingPassages(kind: ExamRequest["kind"]) {
  return examPassages.filter(({ questions }) =>
    kind === "공통 지문 2문제"
      ? questions.length === 2
      : questions.length === 1 && questions[0].skill === kind,
  );
}

export const examDocuments = examPassages.flatMap(({ id: parentId, genre, summary, questions }) =>
  questions.map(({ id, skill, clue, tags }) => {
    const text = [skill, clue, tags, genre, summary].join(" ");
    const hash = createHash("sha256").update(text).digest("hex");
    return { id, parentId, text, hash };
  }),
);
