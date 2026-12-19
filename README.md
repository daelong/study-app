# VOCA 3000

9급 공무원 영어 한 과정을 제공하는 모바일 단어장입니다. Google로 로그인하면 관리자가 지정한 3,000단어가 자동으로 열립니다. 회원은 개인 진도와 즐겨찾기를 관리합니다. 로그인 전에는 별도 제작한 10개 카드로 체험할 수 있습니다.

## 바로 실행하기

Node.js 24.x와 npm을 사용합니다. nvm을 쓰는 경우 프로젝트 루트에서 `nvm install`과 `nvm use`로 버전을 맞출 수 있습니다. Python은 로컬 PDF 변환과 배포 전 검사에만 필요합니다.

```bash
npm ci
npm run dev
```

[로컬 앱](http://127.0.0.1:3000/)에서 Google로 로그인하고 **오늘 학습 시작**을 선택하세요. Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Pretendard, Lucide, Zod, IndexedDB와 idb를 사용합니다. 개발과 빌드는 Webpack으로 설정했습니다.

## 9급 공무원 과정과 관리자

- 로그인한 모든 회원에게 현재 판본 한 권이 제공됩니다. 기기별로 단어장 파일을 준비할 필요가 없습니다. 계정별 동기화에는 인터넷 연결이 필요합니다.
- 등록 권한은 `voca_private.admins`에 명시한 Supabase Auth 사용자 ID로 확인합니다. 신규 인스턴스에서는 프로젝트 운영자가 Google 로그인을 마친 관리자의 ID를 확인한 후 SQL Editor에서 아래 명령으로 지정합니다. 첫 가입자에게 자동으로 권한을 부여하지 않습니다.
- 첫 등록은 관리자 홈의 **JSON 파일로 등록하기**, 이후에는 **설정 → 계정 및 동기화 → JSON 등록**을 사용하세요. 파일 형식은 버전 1, 150 DAY에 각 20개, 보충 60개입니다. 요청 크기는 4,000,000바이트까지입니다. 배포 전 회원에게 제공할 수 있는 자료인지 확인하세요.
- 등록 확인 후 모든 로그인 회원에게 새 판본이 적용됩니다. 기존 화면은 다시 열거나 다음 동기화 시 갱신됩니다. 이전 판본에는 더 이상 기록을 쓸 수 없습니다. 같은 식별자로 내용을 바꾸면 거부합니다. 다른 판본은 별도 진도로 시작하며 이전 판본과 진도는 보존합니다. 관리자에게는 이전 JSON을 다시 등록해 해당 판본으로 돌아갈 수 있는 권한이 있습니다.
- 기존 개인 단어장은 자동 공개되지 않습니다. 이 프로젝트는 원본 파일과 대조해 확인한 등록자 한 명과 지정한 판본 한 권만 초기 설정했습니다. 비로그인 개인 단어장 등록은 종료했습니다. 기존 기기의 자료와 과정 판본이 일치하면 설정에서 이전 기기 진도를 복사할 수 있습니다.

```sql
-- 실제 관리자의 UUID로 바꿔 실행합니다.
insert into voca_private.admins(user_id)
select id from auth.users
where id = '<관리자 UUID>'::uuid and email_confirmed_at is not null
  and raw_app_meta_data->>'provider'='google'
on conflict do nothing;
```

### 저장 구조

| 데이터 | 저장 위치 |
|---|---|
| 관리자, 단일 과정, 판본별 원문 | `voca_private.admins`, `course`, `editions` |
| 계정과 판본별 설정, 세션, 즐겨찾기, 동기화 위치 | `public.voca_study_profiles` |
| 세션별 평가 시각, 단어 번호, 평가 점수, 순서 | `voca_private.ratings` |
| 구 버전 개인 교재 및 평가 이력 보관본 | `public.voca_books`, `voca_active_books`, `voca_review_events` |
| 단어장과 학습 기록의 암호화된 기기 사본 | 별도 IndexedDB `voca-cloud-cache` |
| 서버 확인을 기다리는 평가 | IndexedDB `voca-study-outbox`에 계정과 판본별로 암호화해 보관 |
| 샘플 체험 기록 | 브라우저 IndexedDB의 demo 영역 |
| Google 로그인 세션 | Supabase Auth와 Next.js 서버가 읽는 HttpOnly 쿠키 |

평가 1건마다 새 행과 인덱스를 만들던 방식을 세션당 한 행에 순서, 단어 번호, 평가 코드, 밀리초 시각을 모으는 방식으로 변경했습니다. 세션을 번갈아 풀어도 원래 순서로 읽습니다. 보관 기한을 두지 않으므로 상세 기록은 계속 증가합니다. 브라우저에서는 단어별 최신 상태와 날짜별 신규·복습 집계를 계산하고 한 건 평가 시 해당 단어와 날짜만 갱신합니다. 기기 캐시는 500건 단위로 암호화해 일반 평가 시 마지막 묶음만 다시 씁니다.

### 연속 평가와 백그라운드 저장

- 로그인한 사용자가 ‘암기함’이나 ‘애매함’을 누르면 기기의 암호화된 대기 목록에 평가를 먼저 기록합니다. 기기 저장이 끝나면 진도와 복습 목록을 갱신하고 바로 다음 평가를 받습니다. 마지막 카드도 같은 방식으로 처리합니다.
- 앱이 열려 있는 동안 서버에는 한 번에 하나씩 순서대로 보냅니다. 서버에서 저장이 확인된 항목만 기기 대기 목록에서 지웁니다. 요청이 실패하면 재시도 간격을 1초부터 최대 30초까지 늘립니다. 연결이 복구되거나 앱을 다시 열면 남은 평가를 전송합니다.
- 서버 응답이 유실되면 최신 기록과 세션·단어 식별자를 대조합니다. 같은 세션의 같은 단어는 한 번만 반영하며 두 기기의 평가가 다르면 서버에 먼저 저장된 결과를 유지하고 알립니다. 날짜는 원래 평가한 시각을 따릅니다.
- 로그아웃해도 미전송 항목은 암호화해 보존합니다. 같은 브라우저에서 같은 계정과 판본을 열면 동기화를 재개합니다. **전송 전에 사이트 데이터를 삭제하거나 기기 저장소가 초기화되면 미전송 기록을 잃을 수 있습니다.** 기기 저장에 실패하면 카드를 유지합니다. 저장소를 열 수 없는 환경에서는 서버 응답을 기다린 뒤에 이동합니다.
- 설정 변경과 새 학습 시작, 진도 초기화·복원은 대기 중인 평가를 전송한 후에 처리합니다. 동기화가 지연될 때는 설정에서 ‘진도 백업’으로 이 기기에서 평가한 내역까지 내려받을 수 있습니다.

### 데이터 전송량 절약

- 로그인한 기기는 단어장을 처음 열 때 원문을 내려받습니다. 직접 등록한 기기는 업로드한 내용을 재사용합니다. 다음 접속 때는 계정과 단어장 목록, 최신 진도 버전을 한 번에 확인합니다. 캐시가 유효하고 변경 사항이 없으면 단어장 원문과 학습 이력 다운로드를 생략합니다.
- 단어장별로 서버가 마지막으로 확인한 평가 번호를 저장합니다. 다른 기기에서 학습하면 현재 학습 설정과 세션을 갱신하고, 그 번호 이후의 평가만 내려받습니다. 최초 동기화와 대량 복원은 한 번에 최대 500건씩 받습니다. 도중에 진도가 변경되면 일관된 버전으로 다시 조회합니다.
- 다른 기기에서 초기화하거나 진도 백업을 복원하면 예전 평가 번호가 무효화되고 서버 기록으로 교체됩니다. 앱을 다시 열 때에는 로그인과 판본 확인에 인터넷 연결이 필요합니다.
- 브라우저에 남는 단어장과 진도 사본은 사용자와 단어장별 키로 AES-GCM 암호화합니다. 복호화 키는 로그인 확인 후 서버에서 받아 메모리에서만 사용합니다. 앱에서 로그아웃하면 계정 캐시를 지웁니다. 캐시 손상, 브라우저 저장 공간 부족, 로그아웃 후 재접속 시에는 서버에서 필요한 자료를 다시 받습니다. 서버의 원본과 비로그인 자료는 유지됩니다.
- 무료 한도에는 인증과 버전 확인, 다른 프로젝트의 트래픽도 영향을 줍니다. [조직 사용량](https://supabase.com/dashboard/org/zhlddnvxzwfijghvnyix/usage)에서 Egress와 Database Size를 확인하세요.

### 대시보드에서 데이터 확인하기

[사용자 목록](https://supabase.com/dashboard/project/gofxlhcjxcamfuoupwtb/auth/users)과 [Table Editor](https://supabase.com/dashboard/project/gofxlhcjxcamfuoupwtb/editor)에서 계정 및 진도 정보를 확인합니다. SQL Editor에서 아래 쿼리로 원문과 사용자 ID를 출력하지 않고 사용량을 확인할 수 있습니다.

```sql
select c.slug, jsonb_array_length(e.dataset->'words') as words
from voca_private.course c join voca_private.editions e using(dataset_key);

select count(*) as sessions, coalesce(sum(cardinality(words)),0) as ratings,
       pg_size_pretty(pg_total_relation_size('voca_private.ratings')) as total_size
from voca_private.ratings;
```

### 운영 환경 구성

이 프로젝트의 Supabase Cloud 인스턴스는 [voca-3000](https://supabase.com/dashboard/project/gofxlhcjxcamfuoupwtb)입니다. 이미 적용한 마이그레이션은 중복 실행하지 마세요.

1. 다른 인스턴스를 사용할 때만 `supabase/migrations/`의 SQL을 순서대로 적용합니다. `supabase/tests/rls.sql`은 SQL Editor에서 실행하는 트랜잭션 테스트입니다. 두 개의 임시 사용자를 이용하고 마지막에 롤백합니다.
2. 루트의 `.env.example`을 참고해 `.env.local`에 `SUPABASE_URL`과 `SUPABASE_PUBLISHABLE_KEY`를 설정합니다. 대시보드의 Connect에서 URL과 `sb_publishable_` 키를 확인할 수 있습니다. 서비스 역할 키는 사용하지 않습니다. Vercel에도 같은 변수와 고정 사이트 주소 `APP_ORIGIN`을 설정하고 다시 빌드합니다. 개발 환경은 APP_ORIGIN을 비워 둘 수 있습니다.
3. [Google Cloud 클라이언트](https://console.cloud.google.com/auth/clients?project=voca-3000)에서 웹 애플리케이션을 사용합니다. Google의 승인된 리디렉션 URI는 `https://gofxlhcjxcamfuoupwtb.supabase.co/auth/v1/callback`입니다. OAuth 클라이언트 ID와 보안 비밀번호는 [Supabase Google 공급자 설정](https://supabase.com/dashboard/project/gofxlhcjxcamfuoupwtb/auth/providers)에만 등록합니다. [Google 로그인 공식 안내](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
4. [Supabase URL 설정](https://supabase.com/dashboard/project/gofxlhcjxcamfuoupwtb/auth/url-configuration)에 앱의 반환 경로 `http://127.0.0.1:3000/auth/callback`, `http://localhost:3000/auth/callback` 및 실제 배포 주소의 `/auth/callback`을 각각 등록하세요. 배포 후 Site URL은 실제 고정 도메인으로 지정합니다. Google의 승인된 URI와 Supabase가 앱으로 돌아오는 경로는 서로 다릅니다.

### 서버 API와 확장

- `/api/account`는 Google OAuth 시작, 로그인 상태 확인과 현재 기기 로그아웃을 처리합니다. `/auth/callback`에서 PKCE 코드를 교환합니다. 인증 정보를 로그나 URL에 직접 기록하지 마세요.
- `/api/study`는 로그인 검증 후 조회와 변경 요청을 처리합니다. 일반 평가는 한 번에 한 이벤트만 보냅니다. Postgres 함수가 예상 버전을 확인하고 세션과 이력을 원자적으로 저장합니다. 소유자는 데이터베이스의 `auth.uid()`로 정하며 테이블 직접 접근을 차단합니다. 노출된 함수는 호출자 권한으로 동작하며 비공개 함수가 계정과 활성 판본을 확인합니다. [Supabase RLS 안내](https://supabase.com/docs/guides/database/postgres/row-level-security)
- `/api/account`와 `/api/books`에 `X-Voca-Catalog: 1`을 보내면 단어장 원문을 제외한 목록과 동기화 정보를 받습니다. 원문이 필요할 때만 `GET /api/books?key=…`를 사용합니다. 관리자 등록은 POST로 처리합니다. 응답과 `cache_secret`은 로그나 공개 저장소에 기록하지 마세요.
- `GET /api/study`는 `after`로 해당 사용자와 판본의 마지막 평가 위치를 문자열로 받고, `since`로 진도 버전을 확인합니다. 후속 페이지의 `target`은 처음 받은 버전입니다. `commit_voca_study`가 저장한 버전과 평가 번호를 한 트랜잭션에서 반환합니다.
- 향후 AI 기능을 추가할 때는 서버 라우트에서 `lib/server/supabase.ts`의 사용자 검증을 재사용하고 계정별 사용량 제한을 적용하세요. AI 비밀 키는 서버 환경 변수에만 저장합니다. 현재 AI 호출은 없습니다.

## 원본 PDF 변환

이미 `private-output/voca3000.json`과 `private-output/validation-report.json`이 있고 보고서의 `valid`가 `true`라면 변환 단계는 건너뛰세요. 변환기는 지정한 864쪽짜리 Flexcil 판본 전용입니다. 원본 PDF 경로는 한글 이름과 공백을 포함해 따옴표로 감싸세요. 원본 위치는 자유롭게 지정할 수 있습니다.

Python 3.12로 확인한 macOS 및 Linux 명령입니다.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r scripts/requirements.txt
python scripts/extract_vocab.py --input "private-source/원본.pdf" --output "private-output/voca3000.json" --report "private-output/validation-report.json"
```

Windows PowerShell에서는 `py -3.12 -m venv .venv` 후 `.venv\Scripts\Activate.ps1`을 실행하고 위의 pip 설치와 변환 명령을 사용합니다. 예시의 `private-source/원본.pdf`를 실제 경로로 바꾸세요.

- 실제 페이지 11~417의 본문과 418~437의 보충만 처리합니다. 표지와 안내, 가림용 복제본은 제외합니다. PDF는 수정하지 않습니다.
- 열 좌표와 글자 크기로 뜻, 품사, IPA, 문법, 연계 어휘, 예문, 해석, 용례, 기출 표시를 분리하고 모든 본문 행을 원래 텍스트 추출 순서와 대조합니다. 보충은 번호, 표제어, DAY, 본문 페이지와 뜻별 순서를 검사합니다.
- 검증에 실패하면 종료 코드 1과 오류 보고서를 남깁니다. 이전에 성공한 JSON은 덮어쓰지 않습니다. 최근 보고서의 성공 여부와 원본 SHA-256을 확인하세요.
- 보고서에는 스키마 버전, 원본 해시, 일별 수량, 결손·중복 번호, 줄바꿈이 있는 번호와 필드별 집계가 있습니다. 단어장 JSON은 UTF-8이며 ID를 네 자리 문자열로 보존합니다.

### 제공된 판본의 확인 결과

| 검사 | 결과 |
|---|---|
| 본문 | 0001~3000, 누락·중복 0개, DAY 001~150 각 20개 |
| 뜻별 보충 | 본문 60개에 예문 180개 연결 |
| 내용 | 한국어 뜻 누락 0개, 영어 예문 또는 용례 누락 0개 |
| 상세 해설 | 448개 중 상세 표시 344개, 기출 회차가 대신 표시된 항목 104개 |
| 기출 표시 | 표제어 199개 |
| 원문 용례 | 2,552개. 구문도 있어 예문과 구분 |
| 참고 필드 | 추정 품사 1,894개, IPA 미기재 338개 |
| 원본 대조 | 본문 3,000행 자동 대조, 줄바꿈 312행. 경계와 긴 숙어 등을 포함한 32개 표본을 화면으로 확인 |

검사한 표본 번호는 0001, 0004, 0005, 0053, 0073, 0199, 0200, 0201, 0207, 0453, 0499, 0849, 1199, 1200, 1201, 1499, 1500, 1501, 1797, 2044, 2199, 2200, 2201, 2345, 2699, 2700, 2701, 2741, 2937, 2995, 2999, 3000입니다.

원문에 없는 IPA와 해석을 생성하지 않습니다. 별표가 붙은 품사는 추정값입니다. 기출은 확인한 회차만 나타냅니다. 검사는 원본과의 구조 및 내용 일치 여부를 다루며 사전적 정확성 전체를 보증하지 않습니다.

## 휴대폰으로 학습하기

휴대폰에서 앱을 열고 Google로 로그인하세요. 설정에서 **단어장과 최신 기록 불러오기**로 직접 갱신할 수 있습니다. 두 기기에서 동시에 수정하면 먼저 저장된 기록을 다시 불러옵니다.

### 사용법과 복습 규칙

- 홈은 오늘 처음 평가한 고유 단어 수, 복습 대기, 전체 학습량, 암기 완료, 날짜별 신규 수와 복습 횟수를 구분합니다. 하루 목표는 10·20·30·40·60개입니다. 선택 DAY부터 시작하면 끝 번호 뒤에 앞쪽 미학습 단어로 돌아갑니다.
- 오늘 목표를 채우면 완료 화면에서 멈춥니다. 완료 화면이나 홈에서 **다음 20개 학습하기**를 눌러야 추가 학습이 시작됩니다. 추가 학습은 설정한 하루 목표량만큼 미학습 단어를 뽑으며, 남은 단어가 더 적으면 그 개수만큼 표시합니다. 중간에 나가면 **추가 학습 이어하기**로 돌아올 수 있습니다. 목표를 초과한 단어는 오늘 실적에 포함하며 다음 날 목표량은 그대로입니다.
- 카드를 탭하거나 단어에 포커스를 두고 Space를 누르면 뜻이 열리고 닫힙니다. 스피커는 설치된 로컬 영어 음성 중 미국 영어를 우선 사용합니다. 브라우저에서 사용할 수 있는 영어 음성이 없으면 안내가 나옵니다.
- 하단의 ‘이전’은 평가 없이 앞 카드를 보여줍니다. 오른쪽 스와이프나 왼쪽 방향키로도 돌아갑니다. 이미 평가한 카드에서는 기존 선택을 다시 누르면 중복 저장 없이 앞으로 이동합니다.
- 앞면이나 뒷면에서 ‘애매함’ 또는 ‘암기함’을 누르면 바로 다음 카드로 이동합니다. 왼쪽 스와이프와 오른쪽 방향키는 미평가 단어를 ‘암기함’으로 기록합니다. 별표는 즐겨찾기입니다. 자세히 보기에서 문법·연계 어휘와 뜻별 예문 등을 봅니다.
- ‘애매함’은 다음 날 복습합니다. 마지막 평가가 ‘애매함’인 단어는 날짜가 바뀌어도 복습 탭의 ‘애매한 단어’와 단어장의 ‘애매함’ 필터에 남습니다. 다시 학습해서 ‘암기함’을 선택하면 목록에서 빠집니다. ‘암기함’을 서로 다른 날짜에 연속 선택하면 3·7·14·30일 간격으로 복습합니다. 네 번째부터 암기 완료이며 이후에도 복습 대상입니다.
- 서울 자정을 기준으로 당일 신규 목표를 새로 계산합니다. 같은 날 다시 연습해도 연속 성공은 추가로 오르지 않습니다. 당일 첫 평가 이후 같은 단어의 추가 평가는 복습 횟수로 셉니다. 복습은 기한이 오래된 순서입니다.
- 학습 모드별로 당일 학습 순서와 진행 위치를 저장합니다. 뜻을 열고 닫는 상태는 현재 탭에서만 기억합니다. 서버 동기화 중에도 다음 카드를 연속으로 평가할 수 있습니다. 연결에 문제가 생기면 화면에 남은 건수와 재시도 버튼이 표시됩니다. 목표량이나 시작 DAY를 변경하면 미학습 단어로 신규 큐를 다시 구성합니다. 다른 DAY를 선택하면 해당 DAY로 전환합니다. 평가 이력은 보존됩니다.
- 단어장은 모든 DAY의 단어를 20개씩 보여 줍니다. 번호, 영어, 한국어 뜻으로 검색하고 전체·미학습·학습 중·애매함·즐겨찾기로 필터링할 수 있습니다. 특정 DAY를 연습하려면 **복습 → DAY별 학습하기**에서 선택합니다.

## 백업과 주의 사항

체험 기록은 기기나 주소에 따라 다르며 사이트 데이터 삭제 시 사라집니다. 정식 과정에는 로그인과 네트워크가 필요합니다.

**설정 → 진도 백업**으로 저장하고 같은 판본에서 **진도 복원**으로 `.backup.json`을 선택합니다. 클라우드 복원 요청은 압축 전송 형식 기준 4MB까지입니다. 관리자만 공용 교재 JSON을 내보낼 수 있습니다. 백업에는 설정·즐겨찾기·세션·평가 이력이 들어 있으며 이력으로 복습 일정을 재구성합니다. 복원은 확인 후 해당 기록을 대체합니다. **진도 초기화**는 확인 후 현재 단어장의 세션, 통계, 평가 이력, 즐겨찾기를 지우고 설정과 단어장을 유지합니다.

## 검증

프로젝트 루트에서 실행합니다. E2E는 빌드 후 Playwright가 로컬 전용 포트 3168과 3169에 앱과 인증 모의 서버를 띄웁니다. 실제 Google 계정이나 운영 데이터를 사용하지 않습니다. PKCE 교환, JSON 등록 및 재등록, 비관리자 업로드 차단, 판본 전환과 복원, 계정별 기록 분리, 두 브라우저 동기화, 충돌, 로그아웃을 검사합니다. 클라우드 SQL 검증은 별도입니다.

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install --only-shell chromium webkit
npm run test:e2e
python scripts/check_release.py
```

- Vitest는 서울 날짜 경계, 복습 간격과 강등, 재시도, 중복 평가, 마지막 카드, 목표와 DAY 경계, 데이터·백업 검증을 확인합니다.
- Playwright는 Chromium과 WebKit에서 샘플 10개 흐름, 20개 연속 평가, 전송 실패와 응답 유실, 재접속, 계정 분리와 동시 탭 충돌을 확인합니다. 로컬 변환물이 있으면 실제 파일로 재가져오기, 백업·복원, 날짜 전환, 검색, 기출 자료의 상세 보기, 긴 문구와 네트워크 요청도 확인합니다. 파일이 없으면 개인 데이터 관련 테스트만 건너뜁니다.
- 360·390·430·1280px 뷰포트에서 화면을 검사했습니다. 모바일 모의 환경이며 실제 iPhone Safari와 Android Chrome, 기기 스피커 출력은 확인하지 않았습니다. 발음 테스트에는 음성 지원 및 미지원 모의 객체를 사용합니다.
- `python scripts/check_release.py`는 두 제외 파일, Git 추적 및 추적 예정 경로, Next.js 빌드 파일과 의존 경로를 검사합니다. 변환물이 있으면 원본 해시와 영어 예문·용례 표본 30개가 소스와 배포 파일에 섞이지 않았는지도 검사합니다. 이 검사는 모든 개인정보를 탐지하지는 못합니다.

## Vercel 배포 준비

1. 위의 검증을 마치고 `git status --short --untracked-files=all`, `git ls-files`로 앱 코드만 포함하는지 확인합니다. 원본 PDF, 개인 JSON, 원문 로그, 백업을 Git, public 폴더, 앱 번들, 환경 변수에 넣지 마세요. 프로젝트 루트의 두 제외 파일을 유지합니다. [Vercel 파일 제외 안내](https://vercel.com/docs/deployments/vercel-ignore)
2. 배포할 때 앱 소스만 GitHub 저장소에 올리고 Vercel의 **Add New → Project**에서 해당 저장소를 가져옵니다. [Vercel Git 연결 안내](https://vercel.com/docs/git)
3. 루트는 저장소 최상위, 프레임워크는 Next.js, Node.js는 24.x, 설치는 `npm ci`, 빌드는 `npm run build`로 설정합니다. 출력 디렉터리는 프레임워크 기본값을 사용합니다. [Vercel 빌드 설정](https://vercel.com/docs/builds/configure-a-build)
4. 배포 후 고정 주소에서 먼저 샘플로 확인하고 회원으로 로그인해 9급 공무원 과정이 자동으로 열리는지 확인합니다. 비로그인 기록은 고정 주소로 자동 이동하지 않습니다. 운영 주소를 Google 인증과 Supabase 반환 URL 설정에 반영하세요.

### 코드 위치

| 경로 | 역할 |
|---|---|
| `app/` | 홈, 학습, 복습, 단어장, 설정과 반응형 테마 |
| `components/` | 앱 상태, 가져오기, 카드 상세, 음성, 공통 UI |
| `lib/schema.ts`, `lib/engine.ts` | 데이터 검증, 세션, 복습 계산, 백업 검사 |
| `app/api/`, `app/auth/`, `lib/server/` | 서버 인증, 계정과 학습 API |
| `lib/rating-sync.ts`, `lib/ratings.ts` | 평가 전송 대기, 복구, 기기 진도 계산 |
| `lib/cloud.ts`, `lib/cloud-cache.ts`, `lib/cloud-schema.ts`, `supabase/` | 증분 동기화, 캐시, 데이터 검증, SQL 및 접근 정책 |
| `lib/db.ts`, `lib/demo.ts` | IndexedDB 트랜잭션, 독립 체험 자료 |
| `scripts/`, `tests/` | 로컬 변환, 배포 전 검사, 단위 및 E2E 테스트 |
