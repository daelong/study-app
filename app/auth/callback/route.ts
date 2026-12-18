import { privateHeaders, serverClient } from "@/lib/server/supabase";
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const code = params.get("code");
  let ok = false;
  try {
    if (code && !params.has("error")) {
      const db = await serverClient(req);
      if (db) {
        const { data, error } = await db.auth.exchangeCodeForSession(code);
        ok = !error && !!data.session;
      }
    }
  } catch {
    /* Do not echo OAuth codes or provider errors to the browser. */
  }
  return new Response(null, {
    status: 303,
    headers: { ...privateHeaders, Location: ok ? "/" : "/?auth=failed" },
  });
}
