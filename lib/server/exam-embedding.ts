import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Tokenizer } from "@huggingface/tokenizers";
import { InferenceSession, Tensor } from "onnxruntime-node";

export const embeddingModel = "multilingual-minilm-l12-v2-q8:2c4055b1:mean128-v1";
const folder = join(process.cwd(), "models/exam");
let runtime: ReturnType<typeof loadModel> | undefined;

async function loadModel() {
  const tokenizer = new Tokenizer(
    JSON.parse(await readFile(join(folder, "tokenizer.json"), "utf8")),
    JSON.parse(await readFile(join(folder, "tokenizer_config.json"), "utf8")),
  );
  const session = await InferenceSession.create(join(folder, "model_quantized.onnx"), {
    executionProviders: ["cpu"], intraOpNumThreads: 1, interOpNumThreads: 1,
  });
  return { tokenizer, session };
}

export async function embedExamText(text: string) {
  runtime ??= loadModel().catch((error) => {
    runtime = undefined;
    throw error;
  });
  const { tokenizer, session } = await runtime;
  const { ids } = tokenizer.encode(text);
  // Keep the final separator when truncating. One sequence, no padding.
  if (ids.length > 128) ids.splice(127, ids.length - 128);
  const shape = [1, ids.length];
  const { last_hidden_state: hidden } = await session.run({
    input_ids: new Tensor("int64", BigInt64Array.from(ids, BigInt), shape),
    attention_mask: new Tensor("int64", new BigInt64Array(ids.length).fill(1n), shape),
    token_type_ids: new Tensor("int64", new BigInt64Array(ids.length), shape),
  });
  // MiniLM mean pooling followed by L2 normalization (the divisor cancels).
  if (hidden.type !== "float32" || hidden.dims.join(",") !== `1,${ids.length},384`)
    throw new Error("Unexpected MiniLM output");
  const values = hidden.data as Float32Array;
  const vector = Array<number>(384).fill(0);
  for (let i = 0; i < values.length; i++) vector[i % 384] += values[i];
  const norm = Math.hypot(...vector);
  if (!norm || !Number.isFinite(norm)) throw new Error("Invalid embedding");
  return vector.map((n) => Math.fround(n / norm));
}
