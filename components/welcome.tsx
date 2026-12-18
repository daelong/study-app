import { GoogleButton } from "./google-button";
import { useRef } from "react";
import { FileUp, CirclePlay, LockKeyhole, LoaderCircle } from "lucide-react";

function Illustration() {
  return (
    <svg className="art" viewBox="0 0 300 200" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="back" x2=".85" y2="1">
          <stop stopColor="#36b6a1" />
          <stop offset="1" stopColor="#13776e" />
        </linearGradient>
        <linearGradient id="front" x1=".12" y1=".08" x2=".65" y2="1">
          <stop stopColor="#65d6bb" />
          <stop offset="1" stopColor="#26a591" />
        </linearGradient>
        <linearGradient id="paper" x1="0" y1="0" x2=".35" y2="1">
          <stop stopColor="white" />
          <stop offset="1" stopColor="#edf5f9" />
        </linearGradient>
        <filter id="shadow" x="-40%" y="-40%" width="180%" height="200%">
          <feDropShadow
            dx="0"
            dy="5"
            stdDeviation="6"
            floodColor="#064d52"
            floodOpacity=".16"
          />
        </filter>
        <filter id="soft">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <path id="spark" d="M0 -13Q2 -2 11 0Q2 2 0 13Q-2 2 -11 0Q-2 -2 0 -13" />
      </defs>
      <ellipse
        cx="151"
        cy="177"
        rx="94"
        ry="6"
        fill="#178777"
        fillOpacity=".17"
        filter="url(#soft)"
      />
      <path
        d="M82 154C1 150 19 100 44 112C61 120 39 137 25 109C10 76 65 54 108 56M214 57C279 49 294 115 240 132"
        stroke="#88cfc2"
        strokeWidth="1.7"
        strokeDasharray="4 6"
        strokeLinecap="round"
      />
      <use href="#spark" transform="translate(53 53)" fill="#ffbc42" />
      <use
        href="#spark"
        transform="translate(243 35) scale(.72)"
        fill="#37b49e"
      />
      <use
        href="#spark"
        transform="translate(261 122) scale(.72)"
        fill="#ffbc42"
      />
      <circle cx="76" cy="25" r="3" fill="#7cdbc7" />
      <circle cx="267" cy="73" r="3" fill="#b7d2ff" />
      <g filter="url(#shadow)">
        <path
          d="M63 77Q61 62 76 62H118L136 75H212Q226 75 226 89V161Q226 173 211 173H87Q74 173 73 159Z"
          fill="url(#back)"
        />
        <g transform="rotate(14 169 99)">
          <rect x="123" y="34" width="97" height="106" rx="11" fill="#779ee3" />
          <rect x="124" y="32" width="97" height="106" rx="11" fill="#9cbeff" />
          <path
            d="M188 51h18m-18 11h18"
            stroke="#e1ecff"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
        <g transform="rotate(-10 133 85)" filter="url(#shadow)">
          <rect x="87" y="22" width="103" height="125" rx="12" fill="#cbe3e2" />
          <rect
            x="87"
            y="19"
            width="103"
            height="125"
            rx="12"
            fill="url(#paper)"
            stroke="#d3e5e6"
          />
          <path d="M161 19h14v24l-7-5-7 5z" fill="#ffbd4d" />
          <text
            x="138"
            y="81"
            textAnchor="middle"
            fill="#1e8277"
            fontSize="43"
            fontWeight="800"
            letterSpacing="-2"
            fontFamily="Arial, sans-serif"
          >
            Aa
          </text>
          <path
            d="M111 94h54m-54 10h36"
            stroke="#cadedd"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M72 105Q73 97 82 97H127Q131 97 136 103L141 109H225Q238 109 235 122L226 162Q224 174 210 174H85Q71 174 72 161Z"
          fill="url(#front)"
          stroke="#73dac4"
          strokeWidth="1.5"
        />
        <path
          d="M141 137h19"
          stroke="#b5efe0"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
      <g filter="url(#shadow)">
        <circle cx="220" cy="153" r="24" fill="#fff" />
        <path
          d="m210 153 7 7 13-14"
          stroke="#21887a"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function FileButton({
  onFile,
  busy = false,
  children,
  className = "primary",
}: {
  onFile: (file: File) => void;
  busy?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        hidden
        type="file"
        accept=".json,application/json"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onFile(f);
        }}
      />
      <button
        className={className}
        disabled={busy}
        onClick={() => ref.current?.click()}
      >
        {children}
      </button>
    </>
  );
}
export function Welcome({
  accountEmail,
  admin,
  login,
  busy,
  importData,
  sample,
}: {
  busy: boolean;
  admin: boolean;
  login: () => void;
  importData: (file: File) => void;
  accountEmail?: string;
  sample: () => void;
}) {
  return (
    <main className="welcome">
      <div className="intro">
        <section className="panel import">
          <Illustration />
          <h1>9급 공무원 영어</h1>
          {accountEmail ? (
            <>
              <p className="intro-copy">
                {admin
                  ? "모든 회원이 공부할 3,000단어를 등록하세요."
                  : "관리자가 첫 단어장을 준비하고 있어요."}
              </p>
              {admin ? (
                <FileButton busy={busy} onFile={importData}>
                  {busy ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <FileUp />
                  )}{" "}
                  JSON 파일로 등록하기
                </FileButton>
              ) : (
                <button className="secondary" onClick={() => location.reload()}>
                  다시 확인하기
                </button>
              )}
            </>
          ) : (
            <>
              <p className="intro-copy">
                하루 <strong>20개</strong>씩, 150일 동안
                <br />
                핵심 영단어 3,000개를 익혀요.
              </p>
              <div className="grid gap-3">
                <GoogleButton onClick={login} disabled={busy} primary />
                <button className="secondary" disabled={busy} onClick={sample}>
                  <CirclePlay />
                  샘플 단어 10개로 체험하기
                </button>
              </div>
              <p className="privacy">
                <LockKeyhole size={15} />
                로그인하면 내 진도를 이어서 공부할 수 있어요.
              </p>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
