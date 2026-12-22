import { daySize } from "../../../lib/practice";

export const relatedQuestionCount = 5;

export const chapters: { title: string; start: number; end: number }[] = [
  { title: "문장 성분과 5형식", start: 1, end: 7 },
  { title: "품사와 구·절", start: 8, end: 15 },
  { title: "주어와 동사의 수 일치", start: 16, end: 19 },
  { title: "시제와 수동태", start: 20, end: 30 },
  { title: "to부정사와 동명사", start: 31, end: 41 },
  { title: "준동사의 쓰임과 형태", start: 42, end: 49 },
  { title: "분사와 분사구문", start: 50, end: 60 },
  { title: "관계대명사와 관계부사", start: 61, end: 75 },
  { title: "전치사와 접속사", start: 76, end: 85 },
  { title: "명사절과 간접의문문", start: 86, end: 90 },
  { title: "조동사", start: 91, end: 95 },
  { title: "가정법과 요구·제안", start: 96, end: 105 },
  { title: "비교·도치·강조·병렬", start: 106, end: 120 },
  { title: "실전 종합 점검", start: 121, end: 150 },
];

export function practiceStart(day: number) {
  return (day - 1) * daySize + 1;
}
