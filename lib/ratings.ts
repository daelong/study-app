import { rate, replaceSession, schedule, tally } from "./engine";
import type { Profile, ReviewEvent, Session } from "./schema";
import type { Snapshot } from "./db";

// Replay at the original tap time, even after midnight. Only touch this
// session, never restore a stale copy of settings, bookmarks or another deck.
export function ratedProfile(
  state: Pick<Snapshot, "profile" | "progress">,
  event: ReviewEvent,
  evaluated?: Session,
): Profile {
  const { profile, progress } = state;
  const session = Object.values(profile.sessions).find(
    (s) => s?.id === event.sessionId,
  );
  if (!session) return profile;
  const id = event.wordId;
  let next: Profile;
  if (evaluated) {
    next = replaceSession(profile, evaluated);
  } else {
    const result = rate(
      { ...session, cursor: session.queue.indexOf(id) },
      event.rating,
      Date.parse(event.reviewedAt),
    );
    if (!result || result.event.id !== event.id)
      throw new Error("Invalid pending rating");
    next = replaceSession(profile, result.session);
  }
  if (session.mode !== profile.active) return next;
  if (
    session.mode !== "new" &&
    !progress[id] &&
    next.sessions.new?.queue.includes(id)
  ) {
    delete next.sessions.new;
  }
  if (
    session.mode !== "hard" &&
    (progress[id]?.lastRating === "hard") !== (event.rating === "hard")
  ) {
    delete next.sessions.hard;
  }
  return next;
}

// Copy the log and the progress maps once per batch when recovering a backlog.
export function projectRatings(
  state: Snapshot,
  events: ReviewEvent[],
): Snapshot {
  if (!events.length) return state;
  const next = {
    ...state,
    events: [...state.events],
    progress: { ...state.progress },
    daily: { ...state.daily },
  };
  for (const event of events) {
    next.profile = ratedProfile(next, event);
    const prior = next.progress[event.wordId];
    tally(next.daily, event, !prior);
    next.progress[event.wordId] = schedule(prior, event);
    next.events.push(event);
  }
  return next;
}
