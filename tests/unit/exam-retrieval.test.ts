import { expect, test, vi } from "vitest";
import { retrieveExamNotes } from "../../lib/server/exam-retrieval";
import type { SearchDB } from "../../lib/server/exam-vector";
import { notes } from "../../lib/server/grade9-notes";
import papers from "../../lib/server/grade9-terms.json";
import { fuseRanks } from "../../lib/server/hybrid-search";

vi.mock("../../lib/server/exam-vector", () => ({ vectorSearch: async () => [] }));
const options = { key: "", signal: new AbortController().signal, db: {} as SearchDB };

test("reciprocal rank fusion promotes common child IDs, deduplicates and breaks ties stably", () => {
  expect(fuseRanks(["a", "b", "c"], ["d", "c", "c", "b"])).toEqual(["b", "c", "a", "d"]);
  expect(fuseRanks(["a", "b"], [])).toEqual(["a", "b"]);
  expect(fuseRanks([], ["c", "d"])).toEqual(["c", "d"]);
});

test("all four papers have 20 aligned notes and the correct booklet's final answers", () => {
  const answers = {
    "2025 국가직 나": "21112243233444244334",
    "2025 지방직 B": "24312441334234122421",
    "2026 국가직 가": "23112433321144423124",
    "2026 지방직 D": "11224431313434324233",
  };
  expect(Object.keys(papers)).toEqual(Object.keys(answers));
  for (const paper of Object.keys(answers) as Array<keyof typeof papers>) {
    expect(papers[paper].terms).toHaveLength(20);
    expect(papers[paper].answers).toBe(answers[paper]);
    expect(notes[paper]).toHaveLength(20);
    for (const [skill, clue, tags] of notes[paper]) {
      expect(skill).toBeTruthy();
      expect(clue.length).toBeGreaterThan(10);
      expect(tags).toMatch(/[a-z]/);
      expect(tags).toMatch(/[가-힣]/);
    }
  }
});

test.each([
  ["address", "(문제를) 다루다, 해결하다", "2025 국가직 나형 11번", "시의회"],
  ["address", "주소", "2025 지방직 B형 7번", "우편"],
  [" COMPLY   WITH ", "준수하다", "2026 지방직 D형 10번", "도서관"],
  ["be eligible for", "~을 받을 자격이 있다", "2026 지방직 D형 7번", "제외"],
  ["waive", "", "2025 지방직 B형 12번", "면제"],
  ["nevertheless", "그럼에도 불구하고", "2025 지방직 B형 17번", "대조"],
  ["strain", "부담", "2026 국가직 가형 9번", "수도"],
  ["hospitable", "", "2026 국가직 가형 1번", "기후"],
  ["dispatcher", "출동하다", "2026 지방직 D형 5번", "구급차"],
])(
  "retrieves a source and only an authored clue for %s / %s",
  async (word, meaning, source, clue) => {
    const { data: match } = await retrieveExamNotes(word, meaning, options);
    if (!match) throw new Error("Expected lexical fallback");
    expect(match.styleOnly).toBe(false);
    expect(match.notes.length).toBeLessThanOrEqual(2);
    expect(match.notes).toContainEqual({
      reference: expect.stringContaining(source),
      clue: expect.stringContaining(clue),
    });
    if (word === "address") expect(match.notes).toHaveLength(1);
  },
);

test("unmatched words get a clearly labelled pattern instead of a false contextual hit", async () => {
  for (const term of ["photosynthesis", "be", "the"]) {
    expect((await retrieveExamNotes(term, "", options)).data?.styleOnly).toBe(true);
  }
});
