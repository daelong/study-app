"use client";
import {
  SlidersHorizontal,
  Database,
  FileDown,
  ArchiveRestore,
  Download,
  Trash2,
  ChevronDown,
  ChevronRight,
  Info,
} from "lucide-react";
import { AccountPanel } from "@/components/account";
import { useApp } from "@/components/context";
import { FileButton } from "@/components/welcome";
import {
  goals,
  speeds,
  emptyProfile,
  type Preferences as PreferenceValues,
  type Backup,
} from "@/lib/schema";
import { dayLabel, readBackup } from "@/lib/engine";

function download(name: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export default function Preferences() {
  const {
    account,
    profile,
    dataset,
    events,
    today,
    notice,
    busy,
    save,
    leave,
  } = useApp();
  const { settings } = profile;
  const sample = dataset.datasetId === "sample";
  function update(change: Partial<PreferenceValues>) {
    if (
      Object.entries(change).every(
        ([key, v]) => settings[key as keyof PreferenceValues] === v,
      )
    )
      return;
    const next = {
      ...profile,
      settings: { ...settings, ...change },
      sessions: { ...profile.sessions },
    };
    if ("goal" in change || "startDay" in change) {
      delete next.sessions.new;
      if (next.active === "new") next.active = null;
    }
    void save({ kind: "settings", changes: change, profile: next });
  }
  function backup() {
    const data: Backup = {
      schemaVersion: 1,
      profile,
      events,
      exportedAt: new Date().toISOString(),
      datasetId: dataset.datasetId,
      sourceSha256: dataset.sourceSha256,
    };
    download("voca-" + today + ".backup.json", data);
  }
  async function restore(file: File) {
    try {
      const data = readBackup(JSON.parse(await file.text()));
      if (
        data.datasetId !== dataset.datasetId ||
        data.sourceSha256 !== dataset.sourceSha256
      ) {
        notice("현재 단어장과 다른 판본의 백업이에요.");
        return;
      }
      if (
        !confirm(
          data.exportedAt.slice(0, 10) +
            (account.library.book
              ? " 백업으로 모든 기기에 동기화되는 계정 진도"
              : " 백업으로 현재 진도") +
            ", 설정, 학습 기록, 문법·독해 채점 결과와 오답, 즐겨찾기와 모르는 단어를 덮어쓸까요?",
        )
      )
        return;
      if (
        await save({
          kind: "replace",
          profile: data.profile,
          events: data.events,
        })
      )
        notice("학습 기록과 설정을 복원했어요.");
    } catch {
      notice(
        "올바른 진도 백업 파일이 아니에요. .backup.json 파일을 확인해 주세요.",
      );
    }
  }
  async function reset() {
    if (
      !confirm(
        (account.library.book
          ? "모든 기기에 동기화되는 계정 진도입니다. "
          : "") +
          "현재 단어장의 진도를 초기화할까요? 세션, 통계, 복습 기록, 문법·독해 채점 결과와 오답, 즐겨찾기가 모두 삭제돼요. 단어장, 모르는 단어와 설정은 유지돼요.",
      )
    )
      return;
    if (
      await save({
        kind: "reset",
        profile: {
          ...emptyProfile(),
          settings: { ...settings, practiceAnswers: {}, practiceNext: {}, grammarReviewIds: [], readingReviewIds: [] },
        },
      })
    )
      notice("진도를 초기화했어요.");
  }
  return (
    <main className="page space-y-5">
      <h1 className="heading">설정</h1>
      <AccountPanel />
      <section className="panel pad settings">
        <h2>
          <SlidersHorizontal />
          학습 설정
        </h2>
        <fieldset>
          <legend>하루 신규 단어 목표</legend>
          <div className="seg">
            {goals.map((goal) => (
              <button
                key={goal}
                aria-pressed={goal === settings.goal}
                onClick={() => update({ goal })}
              >
                {goal}개
              </button>
            ))}
          </div>
          {sample && (
            <p className="muted text-sm mt-2">
              체험 중에는 최대 10개까지 학습할 수 있어요.
            </p>
          )}
        </fieldset>
        <label className="row">
          학습 시작 순서
          <select
            value={settings.startDay ?? 0}
            onChange={(e) =>
              update({ startDay: Number(e.target.value) || null })
            }
          >
            <option value="0">{sample ? "원본 순서" : "기출 우선"}</option>
            {Array.from(
              { length: Math.ceil(dataset.words.length / 20) },
              (_, i) => (
                <option key={i} value={i + 1}>
                  {dayLabel(i + 1)}부터
                </option>
              ),
            )}
          </select>
        </label>
        <fieldset>
          <legend>화면 테마</legend>
          <div className="seg">
            {(["system", "light", "dark"] as const).map((theme, i) => (
              <button
                key={theme}
                aria-pressed={theme === settings.theme}
                onClick={() => update({ theme })}
              >
                {["시스템", "밝게", "어둡게"][i]}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>발음 속도</legend>
          <div className="seg">
            {speeds.map((speed) => (
              <button
                key={speed}
                aria-pressed={settings.speed === speed}
                onClick={() => update({ speed })}
              >
                {speed.toFixed(1)}배
              </button>
            ))}
          </div>
          <p className="muted text-sm mt-3">
            단어와 예문은 기기에 설치된 영어 음성으로 읽어 줘요. 소리가 안
            들리면 미디어 음량을 확인해 주세요. 일부 기기에서는 무음 모드를 꺼야
            들릴 수 있어요.
          </p>
        </fieldset>
      </section>
      <section className="panel pad settings">
        <h2>
          <Database />
          데이터 관리
        </h2>
        <div className="mt-3">
          {!sample && account.library.admin && (
            <button
              className="action"
              onClick={() => download("voca3000.json", dataset)}
            >
              <FileDown />
              단어장 내보내기
              <ChevronRight />
            </button>
          )}
          <button className="action" onClick={backup}>
            <Download />
            진도 백업
            <ChevronRight />
          </button>
          <FileButton className="action" onFile={restore} busy={busy}>
            <ArchiveRestore />
            진도 복원
            <ChevronRight />
          </FileButton>
          <button className="action danger" onClick={reset}>
            <Trash2 />
            진도 초기화
            <ChevronRight />
          </button>
        </div>
        <p className="muted text-sm mt-3">
          {account.library.book
            ? "모르는 단어는 백업에 포함되고 진도를 초기화해도 남아요. 변경 내용은 같은 계정의 모든 기기에 반영돼요."
            : "샘플 기록은 이 브라우저에만 저장돼요."}
        </p>
        {sample && (
          <button className="textbtn" onClick={leave}>
            체험 종료
          </button>
        )}
      </section>
      <details className="panel pad info">
        <summary>
          <Info size={20} />
          자료 안내
          <ChevronDown size={18} />
        </summary>
        <p>
          {dataset.title} · {dataset.words.length.toLocaleString()}개
        </p>
        {sample ? (
          <p>체험용으로 작성한 별도 자료예요.</p>
        ) : (
          <p>
            * 품사는 자동 추정값이에요. 일부 발음과 용례도 참고용이며 전체
            내용을 사전과 대조한 자료는 아니에요. 기출은 확인한 회차만 표시하며
            빈도나 출제 확률을 뜻하지 않아요.
          </p>
        )}
        <p>
          ‘암기함’을 서로 다른 날에 연속으로 선택하면 3일, 7일, 14일, 30일
          간격으로 복습해요. 네 번째부터 암기 완료로 표시돼요. ‘애매함’을
          선택하면 ‘복습’의 ‘애매한 단어’에 모이고 다음 날 복습해요.
        </p>
      </details>
    </main>
  );
}
