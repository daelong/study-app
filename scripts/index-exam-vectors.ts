import { mkdir, writeFile } from "node:fs/promises";
import { examDocuments } from "../lib/server/exam-corpus";
import { embedExamText, embeddingModel } from "../lib/server/exam-embedding";

async function main() {
  if (examDocuments.length !== 80 || new Set(examDocuments.map((d) => d.id)).size !== 80)
    throw new Error("Expected 80 distinct exam questions");
  const rows = [];
  for (const { id, parentId, text, hash } of examDocuments) {
    const vector = await embedExamText(text);
    const fields = [id, parentId, embeddingModel, hash].map((s) => `'${s.replaceAll("'", "''")}'`);
    rows.push(`(${fields.join(",")},'[${vector.map((v) => v.toPrecision(9)).join(",")}]'::extensions.vector)`);
  }
  const sql = `insert into voca_private.exam_vectors as d (chunk_id,parent_id,model,content_hash,embedding)
values
${rows.join(",\n")}
on conflict (chunk_id) do update set
  parent_id=excluded.parent_id, model=excluded.model,
  content_hash=excluded.content_hash, embedding=excluded.embedding
where (d.parent_id,d.model,d.content_hash) is distinct from
      (excluded.parent_id,excluded.model,excluded.content_hash);
`;
  await mkdir("tmp", { recursive: true });
  await writeFile("tmp/exam-vectors.sql", sql);
  console.log(`Prepared ${rows.length} embeddings for ${embeddingModel} in tmp/exam-vectors.sql`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
