import {
  forgetRating,
  pendingRatings,
  storeRating,
  type PendingRating,
} from "./cloud-cache";
import {
  type Library,
  emptyLibrary,
  refresh,
  saveLibrary,
  SessionChanged,
} from "./cloud";
import { Conflict } from "./db";
import type { Rating, ReviewEvent } from "./schema";
import { projectRatings, ratedProfile } from "./ratings";

export type SyncView = {
  library: Library;
  waiting: number;
  retrying: boolean;
};

export class LocalWriteError extends Error {}
export class SyncPending extends Error {}

// A single writer lives above the route tree. The UI reads the local projection,
// while each request uses only the last acknowledged revision and one grade.
export class RatingSync {
  private confirmed = emptyLibrary;
  private visible = emptyLibrary;
  private rows: PendingRating[] = [];
  private saved = new Map<string, Rating>();
  private worker?: Promise<void>;
  private timer?: ReturnType<typeof setTimeout>;
  private failures = 0;
  private stopped = false;
  private journalAvailable = false;
  private generation = 0;

  constructor(
    private update: (view: SyncView) => void,
    private notice: (message: string) => void,
  ) {}

  get library() {
    return this.visible;
  }
  get waiting() {
    return this.rows.length;
  }
  get canQueue() {
    return this.journalAvailable;
  }

  private publish() {
    if (!this.stopped)
      this.update({
        library: this.visible,
        waiting: this.waiting,
        retrying: this.failures > 0,
      });
  }

  // Also used after a reload or an ambiguous result (e.g. a lost response).
  private rebase(library: Library) {
    this.saved = new Map(library.state.events.map((e) => [e.id, e.rating]));
    const seen = new Set<string>();
    const unseen: ReviewEvent[] = [];
    for (const { event } of this.rows) {
      if (this.saved.has(event.id) || seen.has(event.id)) continue;
      seen.add(event.id);
      unseen.push(event);
    }
    this.confirmed = library;
    this.visible = { ...library, state: projectRatings(library.state, unseen) };
  }

  async load(library: Library) {
    if (this.waiting) throw new SyncPending();
    const version = ++this.generation;
    const { scope } = library;
    let rows: PendingRating[] = [];
    let available = false;
    if (scope) {
      try {
        rows = await pendingRatings(scope);
        available = true;
      } catch {
        this.notice(
          "기기 저장소를 열 수 없어 서버 저장을 확인한 후에만 이동해요. 브라우저 저장 권한을 확인해 주세요.",
        );
      }
    }
    if (version !== this.generation || this.stopped) return;
    this.journalAvailable = available;
    this.rows = rows;
    this.rebase(library);
    this.publish();
    this.retry();
  }

  // A regular edit or refresh cannot replace a view with unsent work.
  adopt(library: Library) {
    if (this.waiting) throw new SyncPending();
    if (library.state.events !== this.confirmed.state.events) {
      this.saved = new Map(library.state.events.map((e) => [e.id, e.rating]));
    }
    this.confirmed = this.visible = library;
    this.publish();
  }

  async enqueue(event: ReviewEvent) {
    const scope = this.confirmed.scope;
    if (!scope || !this.canQueue) throw new LocalWriteError();
    // No optimistic advance before the local transaction actually commits.
    let row: PendingRating;
    try {
      row = await storeRating(scope, event);
    } catch {
      throw new LocalWriteError();
    }
    if (this.stopped) return;
    this.rows.push(row);
    // A conflict may have refreshed the same session during the IDB write.
    const state = this.visible.state;
    if (!this.saved.has(event.id))
      this.visible = { ...this.visible, state: projectRatings(state, [event]) };
    this.publish();
    if (!this.timer) this.retry();
  }

  retry = () => {
    if (this.stopped || this.worker || !this.waiting) return;
    clearTimeout(this.timer);
    this.timer = undefined;
    this.worker = this.drain().finally(() => {
      this.worker = undefined;
      if (!this.stopped && this.waiting && !this.timer) this.retry();
    });
  };

  // Serialize settings, session changes, restore and reset with queued grades.
  async flush() {
    if (this.waiting && !this.failures) await this.worker;
    if (this.waiting) throw new SyncPending();
    return this.confirmed;
  }

  private async drain() {
    while (!this.stopped && this.rows.length) {
      const { seq, event } = this.rows[0];
      const scope = this.confirmed.scope!;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        const { state } = this.confirmed;
        const saved = this.saved.get(event.id);
        if (!saved) {
          const profile = ratedProfile(state, event);
          try {
            this.confirmed = await saveLibrary(
              this.confirmed,
              { kind: "edit", profile, event },
              controller.signal,
            );
            this.saved.set(event.id, event.rating);
          } catch (error) {
            if (!(error instanceof Conflict)) throw error;
            const latest = await refresh(this.confirmed, controller.signal);
            if (latest.state.revision === state.revision) throw error;
            this.rebase(latest);
            this.publish();
            continue;
          }
        } else if (saved !== event.rating) {
          this.notice(
            "같은 카드를 다른 기기에서 먼저 평가해 먼저 저장된 결과를 유지했어요.",
          );
        }
        // If the page closes between commit and delete, the event ID above
        // acknowledges the recovered entry without a second server write.
        await forgetRating(scope, seq);
        this.rows.shift();
        this.failures = 0;
        if (!this.waiting) {
          // Keep the visible session identity so reviewing a previous card
          // isn't interrupted when the last background request finishes.
          this.visible = this.confirmed = {
            ...this.confirmed,
            state: {
              ...this.visible.state,
              revision: this.confirmed.state.revision,
            },
          };
        }
        this.publish();
      } catch (error) {
        if (this.stopped) return;
        if (error instanceof SessionChanged) {
          this.stop();
          location.reload();
          return;
        }
        this.failures++;
        this.publish();
        this.timer = setTimeout(
          this.retry,
          Math.min(30000, 1000 * 2 ** (this.failures - 1)),
        );
        return;
      } finally {
        clearTimeout(timeout);
      }
    }
  }

  start() {
    this.stopped = false;
    this.retry();
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.timer);
  }
}
