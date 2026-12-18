"use client";
import { CloudCheck, CloudUpload, LogOut, RefreshCw } from "lucide-react";
import { useApp } from "./context";
import { mutationHeaders, type Library } from "@/lib/cloud";
import { useState } from "react";

export type AccountActions = {
  library: Library;
  auth: (action: "google" | "logout") => Promise<void>;
  refreshCloud: () => Promise<void>;
};

export function useAccountActions(notice: (text: string) => void) {
  const [pending, setPending] = useState(false);
  async function auth(action: "google" | "logout") {
    if (pending) return;
    setPending(true);
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: mutationHeaders,
        body: JSON.stringify({ action }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.error === "google_disabled")
          notice(
            "Google 로그인 설정이 아직 완료되지 않았어요. 지금은 이 기기에서 계속 학습할 수 있어요.",
          );
        else if (result.error === "not_configured")
          notice("Supabase 연결 설정을 확인해 주세요.");
        else notice("계정 연결에 실패했어요. 잠시 후 다시 시도해 주세요.");
        return;
      }
      if (action === "logout") {
        if ("BroadcastChannel" in window) {
          const channel = new BroadcastChannel("voca-account");
          channel.postMessage("signed-out");
          channel.close();
        }
        location.replace("/");
      } else location.assign(result.url);
    } catch {
      notice("계정에 연결할 수 없어요. 인터넷 연결을 확인해 주세요.");
    } finally {
      setPending(false);
    }
  }
  return { auth, pending };
}

export function GoogleButton({
  onClick,
  disabled,
  compact = false,
}: {
  onClick: () => void;
  disabled: boolean;
  compact?: boolean;
}) {
  return (
    <button
      className={compact ? "google compact-login" : "google secondary"}
      onClick={onClick}
      disabled={disabled}
    >
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.93 3.27-4.77 3.27-8.09Z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.99.66-2.25 1.06-3.71 1.06a6.6 6.6 0 0 1-6.16-4.55H2.16v2.84A11 11 0 0 0 12 23Z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.16a11 11 0 0 0 0 9.86z"
        />
        <path
          fill="#EA4335"
          d="M12 5.36a5.97 5.97 0 0 1 4.21 1.65l3.15-3.15A10.54 10.54 0 0 0 12 1a11 11 0 0 0-9.84 6.07l3.68 2.84A6.6 6.6 0 0 1 12 5.36Z"
        />
      </svg>
      {compact ? "로그인" : "Google로 로그인"}
    </button>
  );
}

export function AccountPanel() {
  const {
    account: { library, auth, refreshCloud },
    busy,
    save,
    notice,
  } = useApp();
  const { user, local, book } = library;
  const localData =
    local.events.length > 0 ||
    local.profile.bookmarks.length > 0 ||
    !!local.profile.active;
  const transfer = async () => {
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
        profile: local.profile,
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
            {book
              ? "학습 기록과 설정은 계정에 저장돼요. 다른 기기에서도 같은 단어장 파일을 가져오면 이어서 학습할 수 있어요."
              : "샘플은 이 브라우저에서만 저장돼요. 개인 단어장을 가져오면 기록이 동기화돼요."}
          </p>
          {book && (
            <button disabled={busy} className="action" onClick={refreshCloud}>
              <RefreshCw />
              최신 기록 불러오기
            </button>
          )}
          {book && localData && (
            <button disabled={busy} className="action" onClick={transfer}>
              <CloudUpload />
              비로그인 기록 복사하기
            </button>
          )}
        </>
      ) : (
        <>
          <p>
            로그인하면 진도와 즐겨찾기, 학습 설정을 기기 간에 동기화해요. 단어장
            원문은 기기에만 보관해요.
          </p>
          <GoogleButton disabled={busy} onClick={() => auth("google")} />
        </>
      )}
    </section>
  );
}
