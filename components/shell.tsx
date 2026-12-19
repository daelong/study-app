"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  House,
  Settings,
  RotateCcw,
  Sun,
  Moon,
  X,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";
import {
  datasetSchema,
  type Dataset,
  type Mode,
  type Profile,
} from "@/lib/schema";
import { Conflict, uid } from "@/lib/db";
import { sameBook } from "@/lib/books";
import {
  emptyLibrary,
  openLibrary,
  saveLibrary,
  refresh,
  syncBooks,
  AdminRequired,
  BookConflict,
  BookTooLarge,
  type LibraryChange,
  SessionChanged,
  TooLarge,
} from "@/lib/cloud";
import { GoogleButton } from "./google-button";
import { useAccountActions } from "./account";
import { studyDate, summary, openSession } from "@/lib/engine";
import { demo } from "@/lib/demo";
import { App } from "./context";
import { Welcome } from "./welcome";

const nav = [
  ["/", "홈", House],
  ["/review", "복습", RotateCcw],
  ["/words", "단어장", BookOpen],
  ["/settings", "설정", Settings],
] as const;

export function Brand() {
  return (
    <span className="brand">
      <svg width="36" height="36" viewBox="0 0 48 48" aria-hidden="true">
        <rect
          x="2"
          y="8"
          width="31"
          height="36"
          rx="8"
          fill="#80d4c4"
          transform="rotate(-13 17 26)"
        />
        <rect
          x="10"
          y="4"
          width="35"
          height="39"
          rx="9"
          fill="#1c887a"
          transform="rotate(6 28 22)"
        />
        <path
          d="m20 16 7 15 9-15"
          fill="none"
          stroke="white"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      VOCA <span>3000</span>
    </span>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const [library, setLibrary] = useState(emptyLibrary);
  const { state, user, book } = library;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [message, notice] = useState("");
  const [saving, setBusy] = useState(false);
  const { auth, pending } = useAccountActions(notice);
  const busy = saving || pending;
  const lock = useRef(false);
  const [today, setToday] = useState(() => studyDate());
  const [color, setColor] = useState<"light" | "dark" | "system">("system");
  const [systemDark, setDark] = useState(false);
  const router = useRouter(),
    path = usePathname();
  const { profile, progress, dataset, events } = state;
  const theme = dataset ? profile.settings.theme : color;
  const dark = theme === "system" ? systemDark : theme === "dark";
  const stats = useMemo(
    () => summary(progress, events, today),
    [progress, events, today],
  );

  useEffect(() => {
    let live = true;
    const params = new URLSearchParams(location.search);
    const channel =
      "BroadcastChannel" in window
        ? new BroadcastChannel("voca-account")
        : null;
    if (channel) channel.onmessage = () => location.replace("/");
    function show(e: PageTransitionEvent) {
      if (e.persisted) location.reload();
    }
    window.addEventListener("pageshow", show);
    openLibrary()
      .then((data) => {
        if (live) {
          if (params.get("auth") === "failed") {
            notice(
              "Google 로그인이 취소됐거나 만료됐어요. 다시 시도해 주세요.",
            );
            history.replaceState(history.state, "", location.pathname);
          }
          setLibrary(data);
          setReady(true);
        }
      })
      .catch(() => setFailed(true));
    const media = matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      setDark(media.matches);
      setToday(studyDate());
    }
    sync();
    media.addEventListener("change", sync);
    const timer = setInterval(sync, 10000);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      live = false;
      channel?.close();
      window.removeEventListener("pageshow", show);
      clearInterval(timer);
      media.removeEventListener("change", sync);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => notice(""), 5500);
      return () => clearTimeout(timer);
    }
  }, [message]);
  const save = useCallback(
    async (change: LibraryChange) => {
      if (lock.current) return false;
      lock.current = true;
      setBusy(true);
      try {
        setLibrary(await saveLibrary(library, change));
        return true;
      } catch (error) {
        if (error instanceof Conflict) {
          try {
            setLibrary(await openLibrary());
            notice(
              book
                ? "다른 기기에서 저장한 최신 기록을 불러왔어요. 다시 시도해 주세요."
                : "다른 탭의 기록을 불러왔어요. 다시 시도해 주세요.",
            );
          } catch {
            setFailed(true);
          }
        } else if (error instanceof SessionChanged) {
          location.reload();
        } else if (error instanceof AdminRequired) {
          notice("관리자만 공용 단어장을 등록할 수 있어요.");
          setLibrary({ ...library, admin: false });
        } else if (error instanceof BookConflict) {
          notice(
            "같은 식별자로 등록한 단어장과 내용이 달라요. 기존 단어장과 진도는 유지했어요.",
          );
        } else if (error instanceof BookTooLarge) {
          notice("등록할 단어장이 너무 커요. 4MB 이하의 JSON을 선택해 주세요.");
        } else if (error instanceof TooLarge) {
          notice(
            "백업이 너무 커서 복원할 수 없어요. 4MB 이하 파일을 선택해 주세요.",
          );
        } else if (book || (user && change.kind === "activate")) {
          notice(
            "서버에 저장하지 못했어요. 연결을 확인한 후 다시 시도해 주세요.",
          );
        } else {
          notice(
            "저장하지 못했어요. 브라우저 저장 공간을 확인하고 다시 시도해 주세요.",
          );
        }
        return false;
      } finally {
        lock.current = false;
        setBusy(false);
      }
    },
    [library, book, user],
  );

  const checkCloud = useCallback(
    async (manual = false) => {
      if (lock.current || !user || document.hidden) return;
      try {
        // Never replace the current deck under a card the learner is rating.
        const updated =
          manual || !book ? await syncBooks(library) : await refresh(library);
        if (updated !== library) {
          setLibrary((current) =>
            current === library && !lock.current ? updated : current,
          );
        }
        if (manual) notice("9급 공무원 과정과 내 진도를 확인했어요.");
      } catch (error) {
        if (error instanceof SessionChanged || error instanceof Conflict)
          location.reload();
        else notice("동기화에 실패했어요. 네트워크 연결을 확인해 주세요.");
      }
    },
    [book, library, user],
  );
  useEffect(() => {
    if (!ready || !library.enabled) return;
    function check() {
      if (document.hidden) return;
      if (user && (book || !dataset)) {
        void checkCloud();
        return;
      }
      fetch("/api/account", { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) return;
          const access = await response.json();
          if ((access.user?.id ?? null) !== (user?.id ?? null))
            location.reload();
        })
        .catch(() => {});
    }
    window.addEventListener("focus", check);
    const timer = user ? setInterval(check, 60000) : undefined;
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [book, checkCloud, library.enabled, ready, user, dataset]);

  useEffect(() => {
    if (dataset && path !== "/study") router.prefetch("/study");
  }, [dataset, path, router]);

  const edit = (value: Profile) => save({ kind: "edit", profile: value });
  const start = async (mode: Mode, queue: string[]) => {
    if (busy) return;
    const next = openSession(profile, mode, queue, studyDate(), uid());
    if (next === profile) {
      notice("학습할 단어가 없어요.");
      return;
    }
    const resuming =
      profile.active === mode && next.sessions[mode] === profile.sessions[mode];
    if (resuming || (await edit(next))) router.push("/study");
  };
  async function activate(data: Dataset | null) {
    const selectedTheme = dataset ? profile.settings.theme : color;
    if (await save({ kind: "activate", dataset: data, theme: selectedTheme })) {
      setColor(selectedTheme);
      router.replace("/");
      notice(
        user && data && data.datasetId !== "sample"
          ? "9급 공무원 과정에 단어장을 등록했어요."
          : "",
      );
    }
  }
  const importData = async (file: File) => {
    if (lock.current || !library.admin) return;
    setBusy(true);
    try {
      if (
        file.size > 32 * 1024 * 1024 ||
        !file.name.toLowerCase().endsWith(".json")
      )
        throw new Error();
      const raw = JSON.parse(await file.text());
      if (raw?.schemaVersion !== 1) {
        notice(
          "지원하지 않는 파일 버전이에요. 변환기로 버전 1 파일을 만들어 주세요.",
        );
        return;
      }
      const parsed = datasetSchema.safeParse(raw);
      if (
        !parsed.success ||
        parsed.data.datasetId === "sample" ||
        (user && parsed.data.title.length > 300)
      ) {
        notice(
          "단어장 형식이 맞지 않아요. 150 DAY, 3,000개가 검증된 JSON을 선택해 주세요.",
        );
        return;
      }
      if (
        (!dataset || !sameBook(dataset, parsed.data)) &&
        !confirm(
          `‘${parsed.data.title}’을 9급 공무원 과정에 등록할까요? 모든 로그인 회원에게 적용됩니다. 판본이 바뀌면 새 진도로 시작하며 이전 판본의 기록은 보관돼요.`,
        )
      )
        return;
      await activate(parsed.data);
    } catch {
      notice(
        "파일을 읽지 못했어요. 변환한 voca3000.json 파일을 선택해 주세요.",
      );
    } finally {
      setBusy(false);
    }
  };
  function bookmark(id: string) {
    const list = profile.bookmarks;
    void edit({
      ...profile,
      bookmarks: list.includes(id)
        ? list.filter((x) => x !== id)
        : [...list, id],
    });
  }
  const toggle = () => {
    const next = dark ? "light" : "dark";
    if (dataset)
      void edit({ ...profile, settings: { ...profile.settings, theme: next } });
    else setColor(next);
  };
  const study = path === "/study" && !!dataset;
  return (
    <div className="shell" data-theme={dark ? "dark" : "light"}>
      {!study && (
        <header className="top">
          <div className="top-inner">
            <Link href="/" aria-label="VOCA 3000 홈">
              <Brand />
            </Link>
            {dataset && (
              <nav aria-label="주 메뉴">
                {nav.map(([url, name, Icon]) => (
                  <Link
                    key={url}
                    href={url}
                    aria-current={path === url ? "page" : undefined}
                  >
                    <Icon size={22} />
                    {name}
                  </Link>
                ))}
              </nav>
            )}
            <div className="top-actions">
              {ready &&
                (user ? (
                  dataset ? (
                    <Link
                      href="/settings"
                      className="account-avatar"
                      title={user.email}
                      aria-label="내 계정"
                    >
                      {user.email.slice(0, 1).toUpperCase()}
                    </Link>
                  ) : (
                    <button
                      className="textbtn"
                      onClick={() => auth("logout")}
                      disabled={busy}
                    >
                      로그아웃
                    </button>
                  )
                ) : (
                  <GoogleButton
                    compact
                    disabled={busy}
                    onClick={() => auth("google")}
                  />
                ))}
              <button
                type="button"
                className="icon theme"
                aria-label={dark ? "밝은 테마로 전환" : "어두운 테마로 전환"}
                onClick={toggle}
              >
                {dark ? <Sun /> : <Moon />}
              </button>
            </div>
          </div>
        </header>
      )}
      {failed ? (
        <div className="center empty">
          <TriangleAlert />
          <p>
            기록을 불러오지 못했어요. 인터넷 연결과 브라우저의 사이트 데이터
            저장 권한을 확인해 주세요.
          </p>
          <button className="primary" onClick={() => location.reload()}>
            다시 시도
          </button>
        </div>
      ) : !ready ? (
        <div className="center empty" role="status">
          <LoaderCircle className="animate-spin" />
          단어장을 확인하고 있어요
        </div>
      ) : !dataset ? (
        <Welcome
          accountEmail={user?.email}
          admin={library.admin}
          login={() => auth("google")}
          busy={busy}
          importData={importData}
          sample={() => activate(demo)}
        />
      ) : (
        <App.Provider
          key={book ?? "local"}
          value={{
            ...state,
            account: {
              library,
              auth,
              refreshCloud: () => checkCloud(true),
            },
            dataset,
            today,
            stats,
            busy,
            save,
            edit,
            start,
            bookmark,
            notice,
            importData,
            leave: () => activate(null),
          }}
        >
          {!study && dataset.datasetId === "sample" && (
            <div className="trial">
              샘플 단어 10개로 체험 중{" "}
              <button onClick={() => activate(null)}>체험 종료</button>
            </div>
          )}
          {book &&
            library.matchingGuest &&
            !state.revision &&
            path === "/" &&
            (library.local.events.length > 0 ||
              library.local.profile.bookmarks.length > 0 ||
              library.local.profile.active) && (
              <Link href="/settings" className="trial block p-3">
                이 기기에 비로그인 기록이 있어요. 설정에서 계정으로 복사하기 ›
              </Link>
            )}
          {children}
        </App.Provider>
      )}
      {message && (
        <aside role="status" className="toast">
          {message}
          <button
            aria-label="알림 닫기"
            className="icon"
            onClick={() => notice("")}
          >
            <X size={18} />
          </button>
        </aside>
      )}
    </div>
  );
}
