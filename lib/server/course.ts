import "server-only";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { bookKey, personalBook, shelfSchema } from "../books";
import order from "../grade9-order.json";
import type { serverClient } from "./supabase";

async function readCourse() {
  const raw = await readFile(path.join(process.cwd(), "lib/server/words.json"), "utf8");
  const dataset = personalBook.parse(JSON.parse(raw));
  const active = await bookKey(dataset);
  if (active !== order.bookKey) throw new Error("Course order mismatch");
  // Corrections refresh the cached text without changing the progress key.
  const contentVersion = createHash("sha256").update(raw).digest("hex");
  return { dataset, active, contentVersion };
}

let course: ReturnType<typeof readCourse> | undefined;

export async function courseCatalog(
  db: NonNullable<Awaited<ReturnType<typeof serverClient>>>,
  owner: string,
) {
  const { data, error } = await db.rpc("voca_catalog");
  if (error || !data) throw new Error("Catalog unavailable");
  if (process.env.NODE_ENV !== "production") course = undefined;
  const { dataset, active, contentVersion } = await (course ??= readCourse());
  if (data.active !== active) throw new Error("Course key mismatch");
  const catalog = shelfSchema.parse({ ...data, owner, title: dataset.title, contentVersion });
  return { catalog, dataset };
}
