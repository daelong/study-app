import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";

// Download once at build time. Runtime searches never contact Hugging Face.
const base = "https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/resolve/2c4055b12046f11709e9df2c122e59ffbdc2f900/";
const files = {
  "tokenizer.json": "b60b6b43406a48bf3638526314f3d232d97058bc93472ff2de930d43686fa441",
  "tokenizer_config.json": "3f5961b9ac86288cccdb97f32fb848d6187c78e1603958c53f3ea1f296b7d8a2",
  "onnx/model_quantized.onnx": "66fc00f5f29afcaff34092e1bdd20008ca3918265a82fb9695a551e510cc4ebc",
};
const digest = (data) => createHash("sha256").update(data).digest("hex");
await mkdir("models/exam", { recursive: true });
for (const [file, expected] of Object.entries(files)) {
  const path = join("models/exam", basename(file));
  const cached = await readFile(path).catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
  if (cached && digest(cached) === expected) continue;
  console.log("Downloading", file);
  const response = await fetch(base + file, { signal: AbortSignal.timeout(180_000) });
  if (!response.ok) throw new Error(`${file} download failed (${response.status})`);
  const data = Buffer.from(await response.arrayBuffer());
  if (digest(data) !== expected) throw new Error(`${file} checksum mismatch`);
  await writeFile(path, data);
}
