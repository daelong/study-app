import { vectorSearch, type SearchDB } from "./exam-vector";
import type { Options } from "./ollama-chat";

export type SearchOptions = Options & { db: SearchDB };

// Cosine similarity and lexical scores use different scales. Give each
// question one vote per list using its one-based rank (RRF, k = 60).
export function fuseRanks(lexical: string[], semantic: string[]) {
  const scores = new Map<string, number>();
  for (const list of [lexical, semantic]) {
    let rank = 0;
    for (const id of new Set(list)) {
      scores.set(id, (scores.get(id) ?? 0) + 1 / (60 + ++rank));
    }
  }
  return [...scores].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

export async function hybridSearch(
  query: string,
  allowed: string[],
  lexical: string[],
  { db, signal }: SearchOptions,
) {
  const semantic = (await vectorSearch(db, query, allowed, signal))
    .filter((id) => allowed.includes(id));
  return {
    ids: fuseRanks(lexical, semantic),
    hasVector: semantic.length > 0,
  };
}
