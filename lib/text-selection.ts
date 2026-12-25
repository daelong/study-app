export type TextSource = {
  text: string;
  translation?: string | null;
  heading?: boolean;
  phrase?: string;
  phraseStart?: number;
  meaning?: string;
};

export type TextPick = TextSource & { start: number; end: number };

// Offsets refer to the original string, including punctuation and whitespace.
export function tokens(text: string) {
  return Array.from(
    text.matchAll(/[a-z0-9]+(?:[-'’][a-z0-9]+)*/gi),
    (match) => ({
      text: match[0],
      start: match.index,
      end: match.index + match[0].length,
    }),
  );
}

// Some reading exercises reorder paragraphs, insert a sentence in the answer,
// or combine two sentences in Korean. Keep the visible question order.
const passageOverrides: Record<number, (string | number)[]> = {
  8: [
    "결국 학술 대회는 원래 장소에서 열린다.",
    "처음에는 수리에 한 달이 걸릴 것으로 예상했지만 대강당은 이미 사용할 수 있다.",
    1,
    2,
    3,
  ],
  14: [0, 1, 2, 3, 5],
  23: [0, 3, 4, 5, 1, 2],
  27: [0, 1, 2, 3, 5, 6],
  33: [
    0,
    "이 문제를 해결하려고 직원들은 색인의 전문 용어를 일상어로 바꿨다.",
    "각 전시물의 상세 설명에는 원래 용어를 남겼다.",
    3,
    1,
  ],
};

export function readingLines(
  day: number,
  passage: string,
  translation: string,
  passageIndex: number,
) {
  const split = (s: string) => s.split(/(?<=[.!?])\s+/);
  const lines = split(passage);
  const korean = split(translation);
  // Only the original passage in each group uses the hand-aligned translations.
  const mapping = passageIndex === 0 ? passageOverrides[day] : undefined;
  const aligned = mapping
    ? mapping.length === lines.length
    : korean.length === lines.length && !(passageIndex > 0 && passage.includes("(A)"));
  const spaces = [...passage.matchAll(/(?<=[.!?])\s+/g)];
  return lines.map((text, index) => {
    const mapped = mapping?.[index] ?? index;
    return {
      text,
      translation: !aligned
        ? undefined
        : typeof mapped === "number"
          ? korean[mapped]
          : mapped,
      space: spaces[index]?.[0],
    };
  });
}
