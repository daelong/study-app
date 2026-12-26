// Test-only HTTP double for the external OAuth redirect, Auth and PostgREST.
// Uses the real SSR SDK, Next handlers, cookies and PKCE challenge.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { randomUUID, createHash, randomBytes } from "node:crypto";

const courseKey = JSON.parse(
  readFileSync(new URL("../lib/grade9-order.json", import.meta.url), "utf8"),
).bookKey;

const account = {
  id: randomUUID(),
  email: "learner@example.test",
  app_metadata: { provider: "google" },
  user_metadata: {},
  aud: "authenticated",
  created_at: new Date().toISOString(),
};
const challenges = new Map(),
  libraries = new Map(),
  tokens = new Map();
createServer(async (req, res) => {
  const { pathname, searchParams: q } = new URL(
    req.url,
    "http://127.0.0.1:3169",
  );
  const send = (data, code = 200) => {
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  };
  if (pathname === "/") return send({});
  if (pathname === "/auth/v1/settings")
    return send({ external: { google: true } });
  if (pathname === "/auth/v1/authorize") {
    const code = randomUUID(),
      redirect = q.get("redirect_to");
    if (
      q.get("provider") !== "google" ||
      redirect !== "http://127.0.0.1:3168/auth/callback"
    )
      return send({}, 400);
    challenges.set(code, {
      challenge: q.get("code_challenge"),
      owner: q.get("test_user") || account.id,
      course: q.get("test_course") || q.get("test_user") || account.id,
    });
    res.writeHead(302, { location: redirect + "?code=" + code });
    res.end();
    return;
  }
  let raw = "";
  // A TCP chunk can end in the middle of a Korean UTF-8 character.
  req.setEncoding("utf8");
  for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  if (pathname === "/auth/v1/token") {
    let owner, course;
    if (q.get("grant_type") === "id_token") {
      if (
        body.provider !== "google" ||
        !body.nonce ||
        body.id_token !==
          "mock." + createHash("sha256").update(body.nonce).digest("hex")
      )
        return send({ error: "bad_id_token" }, 400);
      owner = course = account.id;
    } else {
      const challenge = challenges.get(body.auth_code);
      challenges.delete(body.auth_code);
      if (
        !challenge?.challenge ||
        challenge.challenge !==
          createHash("sha256").update(body.code_verifier).digest("base64url")
      )
        return send({ error: "bad_code" }, 400);
      ({ owner, course } = challenge);
    }
    const token = randomUUID();
    const user = { ...account, id: owner };
    tokens.set(token, { user, course });
    return send({
      access_token: token,
      token_type: "bearer",
      expires_in: 3600,
      refresh_token: randomUUID(),
      user,
    });
  }
  const token = req.headers.authorization?.slice(7);
  if (!tokens.has(token)) return send({ error: "unauthorized" }, 401);
  const { user, course } = tokens.get(token);
  if (pathname === "/auth/v1/user") return send(user);
  if (pathname === "/auth/v1/logout") {
    tokens.delete(token);
    return send({});
  }
  const key = body.p_key;
  // Each test gets its own isolated instance of the single grade 9 course.
  if (!libraries.has(course))
    libraries.set(course, {
      active: courseKey,
      learners: new Map(),
    });
  const library = libraries.get(course),
    admin = user.id === course;
  if (!library.learners.has(user.id))
    library.learners.set(user.id, {
      records: new Map(),
      secrets: new Map(),
      seq: 0,
    });
  const learner = library.learners.get(user.id);
  const { records, secrets } = learner;
  const catalog = () => {
    const active = library.active;
    if (active && !secrets.has(active))
      secrets.set(active, randomBytes(32).toString("hex"));
    return {
      admin,
      course: "grade9",
      active,
      secret: secrets.get(active) ?? null,
      revision: records.get(active)?.revision ?? null,
    };
  };
  if (pathname === "/rest/v1/rpc/voca_catalog") {
    if (Object.keys(body).length) return send({ code: "PT400" }, 400);
    return send(catalog());
  }
  if (key !== library.active) return send({ code: "PT409" }, 409);
  const existing = records.get(key);
  if (pathname === "/rest/v1/rpc/voca_changes") {
    if (!existing) return send(null);
    if (body.p_target && existing.revision !== body.p_target)
      return send({ restart: true });
    if (existing.revision === body.p_since) return send({ unchanged: true });
    const start = existing.ids.indexOf(body.p_after) + 1;
    const end = Math.min(start + 500, existing.events.length);
    return send({
      revision: existing.revision,
      profile: body.p_target ? null : existing.profile,
      cursor: existing.ids[end - 1] ?? "0",
      replace: start === 0,
      more: end < existing.events.length,
      packed: existing.events.slice(start, end),
    });
  }
  const pair = pathname === "/rest/v1/rpc/commit_voca_reading_pair";
  const practice = pair || pathname === "/rest/v1/rpc/commit_voca_practice";
  const word = pathname === "/rest/v1/rpc/commit_voca_word";
  const preferences = pathname === "/rest/v1/rpc/commit_voca_settings";
  if (practice || word || preferences || pathname === "/rest/v1/rpc/commit_voca_study") {
    if ((existing?.revision ?? null) !== body.p_expected)
      return send({ code: "PT409" }, 409);
    const revision = randomUUID();
    const profile = existing?.profile ?? {
      settings: { goal: 20, speed: 1, startDay: null, theme: "system" },
      sessions: {}, active: null, bookmarks: [],
    };
    if (preferences) {
      const change = body.p_change;
      if (!change || "p_profile" in body || "p_events" in body || "profile" in change)
        return send({ code: "PT400" }, 400);
      const { kind, changes, original } = change;
      const { settings } = profile;
      const { ids = [], events = [] } = existing ?? {};
      if (kind === "settings") {
        Object.assign(settings, changes);
        if ("goal" in changes || "startDay" in changes) {
          delete profile.sessions.new;
          if (profile.active === "new") profile.active = null;
        }
      } else if (kind === "note") {
        const notes = settings.wordNotes ?? [];
        const prior = notes.find((note) => note.word === original);
        if (original !== null && !prior) return send({ code: "PT409" }, 409);
        if (prior && changes?.rating && Object.keys(changes).length === 1) {
          prior.rating = changes.rating;
        } else {
          settings.wordNotes = notes.filter((note) => note !== prior);
          if (changes !== null) settings.wordNotes.unshift({ ...prior, ...changes });
        }
      } else if (kind === "reset") {
        Object.assign(settings, {
          practiceAnswers: {}, practiceNext: {}, grammarReviewIds: [], readingReviewIds: [],
        });
        profile.sessions = {};
        profile.active = null;
        profile.bookmarks = [];
        ids.length = events.length = 0;
      } else return send({ code: "PT400" }, 400);
      records.set(key, { revision, ids, profile, events });
      return send({ revision, cursor: ids.at(-1) ?? "0" });
    }
    if (word) {
      const change = body.p_change;
      if (!change || "p_profile" in body || "profile" in change)
        return send({ code: "PT400" }, 400);
      const { ids = [], events = [] } = existing ?? {};
      const { sessions } = profile;
      const { kind, mode, sessionId, studyDate, queue, wordId } = change;
      if (kind === "start") {
        sessions[mode] = {
          id: sessionId, mode, studyDate, queue, ratedIds: [], cursor: 0, revealed: false,
        };
        profile.active = mode;
      } else if (kind === "resume") {
        if (sessions[mode]?.id !== sessionId) return send({ code: "PT409" }, 409);
        profile.active = mode;
      } else if (kind === "bookmark") {
        profile.bookmarks = profile.bookmarks.filter((id) => id !== wordId);
        if (change.marked) profile.bookmarks.push(wordId);
      } else if (kind === "rating") {
        const { event, cursor, discard } = change;
        if (!Array.isArray(event) || event.length !== 4) return send({ code: "PT400" }, 400);
        const [sid, number] = event;
        const id = String(number).padStart(4, "0");
        const session = Object.values(sessions).find((item) => item.id === sid);
        if (events.some(([s, n]) => s === sid && n === number))
          return send({ code: "PT409" }, 409);
        if (session) {
          if (!session.queue.includes(id) || cursor === null) return send({ code: "PT400" }, 400);
          session.ratedIds.push(id);
          session.cursor = cursor;
          session.revealed = false;
          for (const stale of discard) delete sessions[stale];
        } else if (cursor !== null || discard.length) return send({ code: "PT400" }, 400);
        events.push(event);
        ids.push(String((learner.seq += 3)));
      } else return send({ code: "PT400" }, 400);
      records.set(key, { revision, ids, profile, events });
      return send({ revision, cursor: ids.at(-1) ?? "0" });
    }
    if (practice) {
      if ("p_profile" in body || typeof body.p_correct !== "boolean" ||
        (pair && typeof body.p_second_correct !== "boolean"))
        return send({ code: "PT400" }, 400);
      const { settings } = profile;
      const subject = pair ? "reading" : body.p_subject;
      function grade(n, pick, correct) {
        const day = Math.ceil(n / 20), i = (n - 1) % 20;
        const width = subject === "grammar" ? 5 : 2;
        const id = i < width
          ? (day - 1) * width + i + 1
          : 150 * width + (day - 1) * (20 - width) + i - width + 1;
        const queue = subject + "ReviewIds";
        settings[queue] = (settings[queue] ?? []).filter((item) => item !== id);
        if (!correct) settings[queue].push(id);
        if (body.p_review) return;
        settings.practiceAnswers ??= {};
        settings.practiceNext ??= {};
        const group = settings.practiceAnswers[day] ??= {};
        group[subject] = Object.assign(Array(20).fill(null), group[subject]);
        group[subject][i] = pick;
        settings.practiceNext[subject] = n % 3000 + 1;
      }
      grade(body.p_number, body.p_pick, body.p_correct);
      if (pair) grade(body.p_number + 1, body.p_second_pick, body.p_second_correct);
      const { ids = [], events = [] } = existing ?? {};
      records.set(key, { revision, ids, profile, events });
      return send({ revision, cursor: ids.at(-1) ?? "0" });
    }
    const ids = [
      ...(body.p_replace ? [] : (existing?.ids ?? [])),
      ...body.p_events.map(() => String((learner.seq += 3))),
    ];
    records.set(key, {
      revision,
      ids,
      profile: body.p_profile,
      events: body.p_replace
        ? body.p_events
        : [...(existing?.events ?? []), ...body.p_events],
    });
    return send({ revision, cursor: ids.at(-1) ?? "0" });
  }
  send({ error: "unexpected request" }, 404);
}).listen(3169, "127.0.0.1");
