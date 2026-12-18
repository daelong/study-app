import { useRef, useState } from "react";
import {
  FileUp,
  CirclePlay,
  LockKeyhole,
  CircleHelp,
  ChevronDown,
  LoaderCircle,
} from "lucide-react";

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
          d="M211 153h18m-9-9v18"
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
  busy,
  importData,
  sample,
}: {
  busy: boolean;
  importData: (file: File) => void;
  accountEmail?: string;
  sample: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  return (
    <main className="welcome">
      <div className="intro">
        <section
          className={"panel import " + (dragging ? "dragging" : "")}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!busy && e.dataTransfer.files[0])
              importData(e.dataTransfer.files[0]);
          }}
        >
          <Illustration />
          <h1>단어장 가져오기</h1>
          {accountEmail && (
            <p className="accent mt-2 text-sm">{accountEmail}</p>
          )}
          <p className="intro-copy">
            준비한 <strong>voca3000.json</strong> 파일을 선택하고
            <br />
            오늘의 영어 학습을 시작하세요.
          </p>
          <div className="grid gap-3">
            <FileButton onFile={importData} busy={busy}>
              {busy ? (
                <>
                  <LoaderCircle className="animate-spin" />
                  불러오는 중
                </>
              ) : (
                <>
                  <FileUp />
                  JSON 파일 선택
                </>
              )}
            </FileButton>
            <button disabled={busy} className="secondary" onClick={sample}>
              <CirclePlay />
              샘플 단어 10개로 체험하기
            </button>
          </div>
          <p className="privacy">
            <LockKeyhole size={15} />
            {accountEmail
              ? "단어장은 이 기기에, 진도는 계정에 저장돼요."
              : "로그인하면 학습 기록을 동기화할 수 있어요."}
          </p>
        </section>
        <details className="help">
          <summary>
            <CircleHelp size={17} />
            단어장 파일은 어떻게 준비하나요?
            <ChevronDown size={16} />
          </summary>
          <ol className="panel list-decimal text-left">
            <li>
              PC에서 프로젝트의 변환 스크립트로 원본 PDF를 변환하세요. 실행
              방법은 README에 있어요.
            </li>
            <li>
              private-output 폴더의 voca3000.json을 휴대폰 파일 앱에 저장하세요.
            </li>
            <li>
              위에서 JSON 파일 선택을 눌러 가져오세요. PDF는 직접 열 수 없어요.
            </li>
          </ol>
        </details>
      </div>
    </main>
  );
}
