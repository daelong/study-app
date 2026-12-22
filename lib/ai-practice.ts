import { z } from "zod";

export const examKinds = {
  grammar: ["어법 빈칸", "어법 오류"],
  reading: [
    "공통 지문 2문제", "주제", "이메일", "내용 일치", "내용 불일치",
    "추론 빈칸", "문장 삽입", "순서", "흐름", "메신저", "대화",
  ],
} as const;

const subject = z.enum(["grammar", "reading"]);
const kind = z.enum([...examKinds.grammar, ...examKinds.reading]);
function validKind(input: { subject: "grammar" | "reading"; kind: string }) {
  return examKinds[input.subject].some((k) => k === input.kind);
}

export const examRequest = z.strictObject({
  owner: z.uuid(),
  subject,
  kind,
  topic: z.string().trim().max(80).default(""),
  admin: z.boolean().default(false),
}).refine(validKind);
export type ExamRequest = z.infer<typeof examRequest>;

const korean = z.string().trim().min(4).regex(/[가-힣]/);
export const examDraft = z.strictObject({
  passage: z.string().trim().min(25).max(2600).regex(/[a-zA-Z]{3}/),
  translation: korean.max(2400),
  questions: z.array(z.strictObject({
    prompt: korean.max(350),
    choices: z.array(z.string().trim().min(1).max(300)).length(4)
      .refine((options) => new Set(options.map((s) => s.toLowerCase().replace(/\s+/g, " "))).size === 4),
    answer: z.int().min(0).max(3),
    explanation: korean.min(12).max(900),
  })).min(1).max(2),
});

export const examSet = examDraft.extend({
  subject,
  kind,
  references: z.array(z.string().trim().min(1).max(90)).min(1).max(2),
}).refine(validKind).refine(({ kind, questions, references }) =>
  questions.length === (kind === "공통 지문 2문제" ? 2 : 1) &&
  references.length === questions.length &&
  new Set(questions.map((q) => q.prompt)).size === questions.length,
);

export type ExamSet = z.infer<typeof examSet>;
