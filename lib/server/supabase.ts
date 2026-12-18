import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

// Only Route Handlers use this client. Each request can persist refreshed cookies.
export function config() {
  const url = process.env.SUPABASE_URL?.trim(),
    key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) return null;
  if (!key.startsWith("sb_publishable_"))
    throw new Error("Only Supabase publishable keys are supported");
  return { url: url.replace(/\/$/, ""), key };
}

export async function serverClient(req: Request) {
  const cfg = config();
  if (!cfg) return null;
  const jar = await cookies();
  const secure = (process.env.APP_ORIGIN || req.url).startsWith("https:");
  return createServerClient(cfg.url, cfg.key, {
    cookieOptions: { path: "/", secure, httpOnly: true, sameSite: "lax" },
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        for (const { name, value, options } of values)
          jar.set(name, value, {
            ...options,
            secure,
            httpOnly: true,
            sameSite: "lax",
            path: "/",
          });
      },
    },
  });
}

export const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Cookie",
  "Referrer-Policy": "no-referrer",
};
export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: privateHeaders });
}
export function validOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || req.headers.get("x-voca-request") !== "1") return false;
  if (process.env.APP_ORIGIN)
    return origin === new URL(process.env.APP_ORIGIN).origin;
  const url = new URL(req.url);
  return origin === url.protocol + "//" + (req.headers.get("host") ?? url.host);
}

export async function identity(req: Request) {
  const db = await serverClient(req);
  if (!db) return { db: null, user: null };
  const { data, error } = await db.auth.getUser();
  if (
    error &&
    error.name !== "AuthSessionMissingError" &&
    ![400, 401, 403].includes(error.status ?? 0)
  )
    throw error;
  return {
    db,
    user: data.user
      ? { id: data.user.id, email: data.user.email ?? "Google 계정" }
      : null,
  };
}
