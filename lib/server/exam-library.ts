import { examSet, type ExamSet } from "../ai-practice";
import { matchingPassages } from "./exam-corpus";
import stored from "./reviewed-questions.json";

const markers = ["①", "②", "③", "④"];

export function validLayout({ passage, questions, kind, references }: ExamSet) {
  const { choices } = questions[0];
  if (/[가-힣]/.test(passage)) return false;
  const words = passage.match(/[a-z]+/gi)?.length ?? 0;
  if (words < (kind === "어법 빈칸" ? 12 : ["어법 오류", "메신저", "대화"].includes(kind) ? 22 : 55)
    || words > 220) return false;
  if (["어법 빈칸", "추론 빈칸", "메신저", "대화"].includes(kind))
    return passage.match(/_{3,}/g)?.length === 1;
  if (/_{3,}/.test(passage)) return false;
  if (references.some((ref) => ref.endsWith("· 문맥 어휘")))
    return /\[[a-zA-Z][^\]\n]{0,60}\]/.test(passage);
  if (kind === "순서") {
    const orders = choices.map((option) => option.replace(/[()\s–-]/g, ""));
    return passage.match(/\([ABC]\)/g)?.join("") === "(A)(B)(C)" &&
      new Set(orders).size === 4 && orders.every((order) => order.split("").sort().join("") === "ABC");
  }
  if (!["어법 오류", "문장 삽입", "흐름"].includes(kind)) return true;
  if (passage.match(/[①②③④]/g)?.join("") !== markers.join("")) return false;
  if (kind !== "어법 오류") return markers.every((mark, i) => choices[i] === mark);
  return markers.every((mark, i) => passage.includes(mark + "[" + choices[i] + "]"));
}

export const reviewedSet = examSet.refine(validLayout).refine((item) =>
  matchingPassages(item.kind).some(({ questions }) =>
    questions.every((q, i) => q.reference === item.references[i]),
  ),
);
export const reviewed = reviewedSet.array().parse(stored);

export function mergeReviewed(sets: ExamSet[]) {
  const merged = [...reviewed];
  const seen = new Set(merged.map((s) => s.passage));
  for (const item of sets) {
    if (seen.has(item.passage)) continue;
    merged.push(item);
    seen.add(item.passage);
  }
  return merged;
}
