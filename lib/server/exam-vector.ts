import { examDocuments } from "./exam-corpus";
import type { serverClient } from "./supabase";

export type SearchDB = NonNullable<Awaited<ReturnType<typeof serverClient>>>;
const documents = new Map(examDocuments.map((doc) => [doc.id, doc]));

export async function vectorSearch(
  db: SearchDB,
  query: string,
  ids: string[],
  signal: AbortSignal,
): Promise<string[]> {
  signal.throwIfAborted();
  if (!query.trim() || !ids.length) return [];
  try {
    const { embedExamText, embeddingModel } = await import("./exam-embedding");
    const vector = await embedExamText(query);
    signal.throwIfAborted();
    const { data, error } = await db.rpc("match_voca_exam", {
      p_embedding: JSON.stringify(vector),
      p_model: embeddingModel,
      p_ids: ids,
    }).abortSignal(AbortSignal.any([signal, AbortSignal.timeout(4_000)]));
    signal.throwIfAborted();
    if (error || !Array.isArray(data)) return [];
    // Reject stale rows during a rolling deploy. Text always comes from this build.
    return data.flatMap((row) => {
      const doc = documents.get(row?.chunk_id);
      return doc && ids.includes(doc.id) && doc.parentId === row.parent_id &&
        doc.hash === row.content_hash && Number.isFinite(row.similarity) ? [doc.id] : [];
    });
  } catch {
    signal.throwIfAborted();
    return [];
  }
}
