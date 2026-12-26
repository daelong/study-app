import { z } from "zod";

export function wordKey(text: string) {
  return text
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .replaceAll("’", "'")
    .toLowerCase();
}

export function termPattern(word: string) {
  const term = wordKey(word).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![a-z0-9'-])${term}(?![a-z0-9'-])`);
}

export const noteLimits = { word: 100, meaning: 200, sentence: 400 };
const field = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((s) => !s.includes("\0") && s.isWellFormed());
export const exampleRequest = z.strictObject({
  word: field(noteLimits.word).regex(/[a-z]/i),
  meaningKo: field(noteLimits.meaning),
});
export const generatedExample = z.strictObject({
  meaningKo: field(noteLimits.meaning).regex(/[가-힣]/),
  exampleEn: field(noteLimits.sentence)
    .regex(/[a-z].*\s+.*[a-z]/i)
    .refine((s) => !/[가-힣]/.test(s)),
  translationKo: field(noteLimits.sentence).regex(/[가-힣]/),
});
export const meaningRequest = z.strictObject({
  action: z.literal("meaning"),
  word: exampleRequest.shape.word,
  exampleEn: field(noteLimits.sentence),
});
export const suggestedMeaning = generatedExample.pick({ meaningKo: true });
export const translationRequest = z.strictObject({
  action: z.literal("translate"),
  text: field(noteLimits.sentence).regex(/[a-z]/i),
});
export const translatedText = generatedExample.pick({ translationKo: true });

// Review metadata is shown for this preview only, never in the study profile.
export const reviewedExample = generatedExample.extend({
  review: z.strictObject({
    changed: z.array(generatedExample.keyof()),
    references: z.array(z.string().max(80)).min(1).max(2),
    styleOnly: z.boolean(),
  }),
});
export type ReviewedExample = z.infer<typeof reviewedExample>;

export const wordNote = exampleRequest
  .extend({
    exampleEn: field(noteLimits.sentence),
    translationKo: field(noteLimits.sentence),
    rating: z.enum(["hard", "good", "unrated"]).optional(),
  })
  .refine((n) => !n.translationKo || n.exampleEn);
export type WordNote = z.infer<typeof wordNote>;

// Leave room in the 400 KB study profile for the course queues and bookmarks.
export const wordNotes = z
  .array(wordNote)
  .refine(
    (notes) =>
      new Set(notes.map((note) => wordKey(note.word))).size === notes.length &&
      new TextEncoder().encode(JSON.stringify(notes, null, 1)).length <=
        100_000,
  );
