import { z } from "zod";
import { datasetSchema, type Dataset } from "./schema";
import { keySchema } from "./cloud-schema";

export const bookLimit = 4_000_000;
export const personalBook = datasetSchema.refine(
  (data) => data.datasetId !== "sample" && data.title.length <= 300,
);
export const bookRequest = z.strictObject({
  owner: z.uuid(),
  dataset: personalBook,
});
export const shelfSchema = z.object({
  owner: z.uuid(),
  course: z.literal("grade9"),
  admin: z.boolean(),
  active: keySchema.nullable(),
  secret: keySchema.nullable(),
  revision: z.uuid().nullable(),
  title: z.string().min(1).max(300).nullable(),
});

// Keep the pre-existing progress key stable across upgrades and devices.
export async function bookKey(dataset: Dataset) {
  const bytes = new TextEncoder().encode(
    JSON.stringify([
      dataset.schemaVersion,
      dataset.datasetId,
      dataset.sourceSha256,
    ]),
  );
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}

export function sameBook(a: Dataset | null, b: Dataset | null) {
  return (
    !!a &&
    !!b &&
    a.datasetId === b.datasetId &&
    a.sourceSha256 === b.sourceSha256 &&
    a.schemaVersion === b.schemaVersion
  );
}
