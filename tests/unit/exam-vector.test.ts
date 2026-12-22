import { expect, test, vi } from "vitest";
import { examDocuments } from "../../lib/server/exam-corpus";
import { embedExamText } from "../../lib/server/exam-embedding";
import { vectorSearch, type SearchDB } from "../../lib/server/exam-vector";

vi.mock("../../lib/server/exam-embedding", () => ({
  embeddingModel: "test-model",
  embedExamText: vi.fn(),
}));

const first = examDocuments[0], second = examDocuments[1];
const match = {
  chunk_id: first.id, parent_id: first.parentId, content_hash: first.hash, similarity: 0.98,
};
const signal = new AbortController().signal;

test("only current, allowed children reach hybrid ranking, without sending raw queries", async () => {
  vi.mocked(embedExamText).mockResolvedValueOnce([0.8, 0.6]);
  const rows = [
    { ...match, content_hash: "stale" },
    { ...match, parent_id: "old" },
    { ...match, chunk_id: second.id, parent_id: second.parentId, content_hash: second.hash },
    { ...match, similarity: null },
    match,
  ];
  const rpc = vi.fn(() => ({ abortSignal: async () => ({ data: rows, error: null }) }));
  const db = { rpc } as unknown as SearchDB;
  expect(await vectorSearch(db, "여권", [first.id], signal)).toEqual([first.id]);
  expect(rpc).toHaveBeenCalledWith("match_voca_exam", {
    p_embedding: "[0.8,0.6]", p_ids: [first.id], p_model: "test-model",
  });
});

test("model and RPC failures allow keyword fallback, request cancellation stops search", async () => {
  vi.mocked(embedExamText).mockRejectedValueOnce(new Error("missing model")).mockResolvedValueOnce([1]);
  const rpc = vi.fn(() => ({ abortSignal: async () => ({ data: null, error: "offline" }) }));
  const db = { rpc } as unknown as SearchDB;
  expect(await vectorSearch(db, "passport", [first.id], signal)).toEqual([]);
  expect(rpc).not.toHaveBeenCalled();
  expect(await vectorSearch(db, "passport", [first.id], signal)).toEqual([]);
  await expect(vectorSearch(db, "passport", [first.id], AbortSignal.abort())).rejects.toThrow();
  expect(rpc).toHaveBeenCalledTimes(1);
});
