"use client";
import {
  BookOpen,
  Plus,
  CheckCircle2,
  CloudCheck,
  CloudUpload,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { GoogleButton } from "./google-button";
import { useApp } from "./context";
import { FileButton } from "./welcome";
import { mutationHeaders, type Library } from "@/lib/cloud";
import { clearCloudCache } from "@/lib/cloud-cache";
import { useRef, useState } from "react";

export type AccountActions = {
  library: Library;
  auth: (action: "google" | "logout") => Promise<void>;
  refreshCloud: () => Promise<void>;
};

export function useAccountActions(notice: (text: string) => void) {
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  async function auth(action: "google" | "logout", credential?: string) {
    // The Google SDK keeps the callback it received when it first loaded.
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: mutationHeaders,
        body: JSON.stringify({ action, credential }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (credential !== undefined) location.replace("/?auth=failed");
        else if (result.error === "google_disabled")
          notice(
            "Google 로그인 설정이 아직 완료되지 않았어요. 지금은 이 기기에서 계속 학습할 수 있어요.",
          );
        else if (result.error === "not_configured")
          notice("Supabase 연결 설정을 확인해 주세요.");
        else notice("계정 연결에 실패했어요. 잠시 후 다시 시도해 주세요.");
        return;
      }
      if (action === "logout") {
        await clearCloudCache();
        if ("BroadcastChannel" in window) {
          const channel = new BroadcastChannel("voca-account");
          channel.postMessage("signed-out");
          channel.close();
        }
        location.replace("/");
      } else if (credential !== undefined) location.replace("/");
      else location.assign(result.url);
    } catch {
      if (credential !== undefined) location.replace("/?auth=failed");
      else notice("계정에 연결할 수 없어요. 인터넷 연결을 확인해 주세요.");
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }
  return { auth, pending };
}

export function AccountPanel() {
  const {
    account: { library, auth, refreshCloud },
    busy,
    waiting,
    save,
    notice,
    importData,
  } = useApp();
  const { user, local, book, admin, matchingGuest } = library;
  const localData =
    local.events.length > 0 ||
    local.profile.bookmarks.length > 0 ||
    !!local.profile.active;
  const transfer = async () => {
    if (!matchingGuest) return;
    if (
      !confirm(
        "비로그인 기록을 이 Google 계정으로 복사할까요? 현재 계정의 학습 기록과 설정은 복사한 내용으로 대체돼요. 기기 기록은 그대로 남아요.",
      )
    )
      return;
    if (
      await save({
        kind: "replace",
        events: local.events,
        profile: {
          ...local.profile,
          settings: {
            ...local.profile.settings,
            wordNotes: library.state.profile.settings.wordNotes,
          },
        },
      })
    )
      notice("기기 기록을 계정에 복사했어요.");
  };
  return (
    <section className="panel pad account">
      <h2>
        <CloudCheck />
        계정 및 동기화
      </h2>
      {user ? (
        <>
          <div className="row account-user">
            <strong>{user.email}</strong>
            <button
              disabled={busy}
              className="textbtn"
              onClick={() => auth("logout")}
            >
              <LogOut size={17} />
              로그아웃
            </button>
          </div>
          <p>
            9급 공무원 공용 단어장을 사용해요. 내 진도와 즐겨찾기는 계정별로
            저장해요. 로그아웃하면 캐시를 지우고 미전송 기록은 같은 계정으로
            다시 로그인할 때까지 기기에 암호화해 보관해요.
          </p>
          {waiting > 0 && (
            <p role="status">
              기기에 저장한 평가 {waiting}개가 동기화를 기다리고 있어요. 동기화
              전에 사이트 데이터를 지우지 마세요.
            </p>
          )}
          <div className="book-list">
            <div className="row">
              <h3 className="inline">
                <BookOpen size={17} />
                9급 공무원 영어
              </h3>
              {admin && (
                <FileButton
                  onFile={importData}
                  busy={busy}
                  className="textbtn accent"
                >
                  <Plus size={16} /> JSON 등록
                </FileButton>
              )}
            </div>
            <div className="book-item" aria-current="true">
              <strong className="min-w-0 truncate">
                {library.state.dataset?.title}
              </strong>
              <span className="inline shrink-0">
                <CheckCircle2 size={16} />
                학습 중
              </span>
            </div>
            {admin && (
              <p>관리자 전용 · 등록한 단어장은 모든 회원에게 적용돼요.</p>
            )}
          </div>
          {book && (
            <button disabled={busy} className="action" onClick={refreshCloud}>
              <RefreshCw />
              단어장과 최신 기록 불러오기
            </button>
          )}
          {book && matchingGuest && localData && (
            <button disabled={busy} className="action" onClick={transfer}>
              <CloudUpload />
              비로그인 기록 복사하기
            </button>
          )}
        </>
      ) : (
        <>
          <p>
            Google로 로그인하면 9급 공무원 3,000단어를 공부할 수 있어요. 샘플
            진도는 이 기기에만 남아요.
          </p>
          <GoogleButton disabled={busy} onClick={() => auth("google")} />
        </>
      )}
    </section>
  );
}
