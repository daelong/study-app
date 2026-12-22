type Line = [text: string, translation: string];
type Story = [Line, Line, Line, Line, Line, Line, string];

const marks = ["①", "②", "③", "④"];
const orderings = ["ABC", "ACB", "BAC", "BCA", "CAB", "CBA"];
const koreanNumbers = ["첫", "두", "세", "네"];

// Three independent texts per batch. The distractor sentence belongs only to
// the odd-sentence exercise. Insertion translations restore the missing line.
function exercise(type: string, story: Story, aside: Line, answer: number, order: number) {
  const [intro, a, b, c, d, end, link] = story;
  const lines = [intro, a, b, c, d, end];
  let passage: string;
  let prompt: string;
  let choices: string[];
  let explanation: string;
  if (type === "글의 순서") {
    const parts = [a[0], b[0] + " " + c[0], d[0] + " " + end[0]];
    const sequence = orderings[order];
    const display = [..."ABC"].map(label => `(${label}) ${parts[sequence.indexOf(label)]}`);
    passage = [intro[0], ...display].join("\n\n");
    prompt = "첫 문장 다음에 이어질 글의 순서로 가장 적절한 것은?";
    choices = Array.from({ length: 4 }, (_, j) =>
      [...orderings[(order + j - answer + 6) % 6]].map(label => `(${label})`).join(" → "),
    );
    explanation = `${link} 따라서 ${choices[answer]} 순으로 읽어야 한다.`;
  } else if (type === "문장 삽입") {
    const rest = [a, b, c, d, end];
    const [missing] = rest.splice(answer, 1);
    passage = intro[0] + " " + rest.map(([text], j) => `(${marks[j]}) ${text}`).join(" ");
    prompt = "주어진 문장이 들어갈 위치로 가장 적절한 것은?\n" + missing[0];
    choices = koreanNumbers.map(n => n + " 번째 위치");
    explanation = `${link} ${marks[answer]}에 주어진 문장을 넣으면 ‘${lines[answer + 2][0].split(" ").slice(0, 4).join(" ")}…’로 시작하는 다음 문장과 연결된다.`;
  } else {
    const middle = [b[0], c[0], d[0]];
    middle.splice(answer, 0, aside[0]);
    lines.splice(answer + 2, 0, aside);
    passage = intro[0] + " " + a[0] + " " + middle.map((text, j) => `(${marks[j]}) ${text}`).join(" ") + " " + end[0];
    prompt = "윗글의 전체 흐름과 관계없는 문장은?";
    choices = koreanNumbers.map(n => n + " 번째 문장");
    explanation = `${link} ${marks[answer]}의 ‘${aside[1]}’는 이 논의와 관련이 없다.`;
  }
  return {
    passage,
    translation: lines.map(([, ko]) => ko).join(" "),
    questions: [{ type, prompt, choices, answer, explanation }],
  };
}

function fieldStudy(i: number): [Story[], Line] {
  const [sites, site, animals, animal, action, observation, detail, translation] = [
    ["orchards", "과수원", "bees", "벌", "landing on apple blossoms", "사과꽃에 내려앉는 벌", "The gift shop sold candles in the shape of apples.", "기념품점에서는 사과 모양의 양초를 팔았다."],
    ["tidal flats", "갯벌", "crabs", "게", "emerging from burrows", "굴에서 나오는 게", "A local band put a drawing of a crab on its latest album cover.", "지역 악단은 최신 음반 표지에 게 그림을 넣었다."],
    ["city parks", "도시공원", "squirrels", "다람쥐", "carrying nuts", "견과류를 나르는 다람쥐", "The city's baseball team adopted a squirrel as its mascot last year.", "지난해 시 야구단은 다람쥐를 마스코트로 정했다."],
    ["harbors", "항구", "gulls", "갈매기", "following fishing boats", "어선을 따라가는 갈매기", "A song about a fishing boat won a local music contest.", "어선을 소재로 한 노래가 지역 음악 대회에서 우승했다."],
    ["mountain streams", "계곡", "trout", "송어", "jumping above the surface", "수면 위로 뛰어오르는 송어", "The town serves trout with its own special sauce at an annual dinner.", "마을에서는 연례 만찬 때 특제 소스를 곁들인 송어 요리를 낸다."],
    ["flower gardens", "꽃밭", "butterflies", "나비", "resting on leaves", "잎에 앉아 쉬는 나비", "The garden shop offers a class on folding paper butterflies.", "정원 매장에서는 종이로 나비를 접는 수업을 연다."],
    ["rocky shores", "바위 해안", "seals", "물범", "climbing onto rocks", "바위로 올라오는 물범", "Children at the museum can buy a toy seal made from recycled cloth.", "박물관에서는 아이들이 재생 원단으로 만든 물범 인형을 살 수 있다."],
    ["canals", "운하", "ducks", "오리", "diving for food", "먹이를 찾아 잠수하는 오리", "The canal festival featured a race involving hundreds of toy ducks.", "운하 축제에서는 장난감 오리 수백 개를 이용한 경주가 열렸다."],
    ["farmyards", "농가 마당", "swallows", "제비", "returning to their nests", "둥지로 돌아오는 제비", "A popular folk tale describes a swallow bringing a seed to a farmer.", "유명한 설화에는 제비가 농부에게 씨앗을 물어다 주는 이야기가 나온다."],
    ["forest clearings", "숲속 공터", "deer", "사슴", "crossing the open ground", "트인 땅을 가로지르는 사슴", "The local pottery studio uses a deer as its trademark.", "지역 도예 공방은 사슴을 상표로 쓴다."],
    ["ponds", "연못", "dragonflies", "잠자리", "hovering over the water", "수면 위에서 제자리비행을 하는 잠자리", "A bronze dragonfly decorates the entrance to the science library.", "과학 도서관 입구에는 청동 잠자리 장식이 있다."],
    ["pastures", "목초지", "rabbits", "토끼", "feeding near fences", "울타리 근처에서 먹는 토끼", "A rabbit appears on the cover of the school's new reading textbook.", "학교의 새 읽기 교재 표지에는 토끼가 등장한다."],
    ["riverbanks", "강둑", "herons", "왜가리", "catching fish", "물고기를 잡는 왜가리", "The riverside theater has a curtain decorated with embroidered herons.", "강변 극장에는 왜가리 자수가 놓인 막이 있다."],
    ["vineyards", "포도밭", "starlings", "찌르레기", "eating grapes", "포도를 먹는 찌르레기", "The village bakery sells a small cake shaped like a bunch of grapes.", "마을 빵집에서는 포도송이 모양의 작은 케이크를 판다."],
    ["island beaches", "섬 해변", "penguins", "펭귄", "entering the sea", "바다로 들어가는 펭귄", "The island post office sells envelopes with a small penguin in the corner.", "섬 우체국에서는 모서리에 작은 펭귄이 그려진 봉투를 판다."],
  ][i];
  const stories: Story[] = [
    [
      [`Two teams surveyed ${animals} ${action} at several ${sites}.`, `두 팀이 여러 ${site}에서 ${observation} 수를 조사했다.`],
      ["One team consistently counted twice as many as the other, even at the same site.", "한 팀은 같은 장소에서도 다른 팀보다 꾸준히 두 배나 많이 집계했다."],
      ["Puzzled by this gap, the supervisor examined the starting times on the field sheets.", "이 차이를 이상하게 여긴 책임자는 현장 기록지의 관찰 시작 시각을 살폈다."],
      [`These revealed that the higher counts always came from the first hour after sunrise.`, "기록을 보니 수치가 높은 쪽은 늘 해가 뜬 직후 한 시간 동안 관찰했다."],
      [`To test the effect of timing, the teams exchanged schedules without changing ${sites}.`, `시간의 영향을 알아보려고 두 팀은 ${site} 위치를 그대로 두고 시간표만 바꿨다.`],
      [`The advantage then switched teams, suggesting that the activity of ${animals} varied throughout the day.`, `그러자 반대 팀이 더 많이 관찰해, 하루 중 시간대에 따라 ${animal}의 활동량이 달라짐을 시사했다.`],
      `${animal} 관찰 수의 격차가 시작 시각을 확인한 이유다. 이른 시간대라는 공통점을 발견한 후 일정을 바꿔 결과가 뒤집히는지 시험한다.`,
    ],
    [
      [`A wildlife survey relied on short videos of ${animals} ${action} at different ${sites}.`, `한 야생 동물 조사에서는 여러 ${site}에서 ${observation} 모습을 담은 짧은 영상을 사용했다.`],
      [`Partway through the study, the team replaced a damaged camera with a newer model.`, "조사 도중 연구팀은 고장 난 카메라 한 대를 새 모델로 바꿨다."],
      ["Recordings from the replacement showed a sudden increase in the number of sightings.", "교체한 기기의 영상에서 목격 건수가 갑자기 늘었다."],
      [`Before announcing this increase, researchers compared the edges of the old and new images.`, "연구진은 이런 증가세를 발표하기 전에 예전 화면과 새 화면의 가장자리를 비교했다."],
      ["The comparison revealed a patch of ground visible only through the wider new lens.", "비교 결과 화각이 넓은 새 렌즈로만 보이는 구역이 있었다."],
      [`Once that extra area was excluded, the apparent increase in ${animals} disappeared.`, `추가 구역을 제외하자 ${animal} 관찰 수가 늘어난 것처럼 보이던 현상이 사라졌다.`],
      `카메라를 바꾼 뒤에야 ${animal} 관찰 수가 늘어난다. 화면 가장자리 비교가 추가 구역의 발견으로 이어져야 마지막 제외 조치가 설명된다.`,
    ],
    [
      [`Volunteers at local ${sites} were asked to record ${animals} ${action}.`, `지역 ${site}에서 일하는 자원봉사자들은 ${observation} 모습을 기록해 달라는 요청을 받았다.`],
      ["The original instructions simply said to make a mark whenever an animal came into view.", "처음 지침에는 동물이 시야에 나타날 때마다 표시만 하라고 적혀 있었다."],
      [`Under that rule, a single individual could produce several marks by leaving and returning.`, "그 규칙에 따르면 한 개체가 나갔다가 돌아오면서 여러 개의 표시를 남길 수 있었다."],
      ["To avoid such double counting, the organizers proposed a different measure.", "이러한 중복 집계를 막기 위해 주최 측은 다른 측정 방법을 제안했다."],
      [`It was the largest number of ${animals} visible at any one moment.`, `그 방법은 한순간에 보이는 ${animal} 수의 최댓값을 기록하는 것이었다.`],
      ["This maximum provided a lower bound on the number of distinct individuals present.", "이 최댓값으로 그곳에 있던 서로 다른 개체 수의 최솟값을 추정할 수 있었다."],
      `시야에 들어올 때마다 표시하면 같은 ${animal} 개체도 중복 집계된다. 그 대안으로 제시한 동시 관찰 최댓값이 마지막 문장의 This maximum이다.`,
    ],
    [
      [`In a study of ${animals} ${action}, the same ${sites} were visited week after week.`, `${observation} 수를 연구하면서 매주 같은 ${site}들을 방문했다.`],
      ["On some visits a large group arrived carrying notebooks and folding chairs.", "어떤 날은 여러 명이 공책과 접이식 의자를 들고 찾아왔다."],
      ["The presence of so many people raised a concern about the reliability of the observations.", "이렇게 사람이 많은 상황에서 관찰을 신뢰할 수 있는지 우려가 제기됐다."],
      [`The observers themselves might be discouraging ${animals} from approaching the study area.`, `관찰자들이 오히려 ${animal}의 조사 구역 접근을 막고 있을 수 있었다.`],
      ["To investigate this possibility, the group installed cameras that could run unattended.", "이 가능성을 조사하려고 일행은 무인으로 작동하는 카메라를 설치했다."],
      ["The resulting footage showed far more activity when everyone had gone home.", "촬영된 영상에서는 모두 집에 돌아간 뒤 활동이 훨씬 많았다."],
      `많은 방문 인원이 관찰을 방해할 수 있다는 의심이 먼저다. 사람이 없을 때의 ${animal} 행동을 확인하려고 무인 카메라를 설치하고 영상을 분석한다.`,
    ],
    [
      [`A club mapped the ${sites} where members had seen ${animals} ${action}.`, `한 동호회는 회원들이 ${observation} 모습을 본 ${site}의 위치를 지도에 표시했다.`],
      ["Nearly all the dots on the map fell within walking distance of a parking area.", "지도의 점은 거의 모두 주차장에서 걸어갈 만한 거리에 몰려 있었다."],
      [`This pattern led some readers to conclude that ${animals} preferred places close to cars.`, `이러한 양상을 보고 일부 독자는 ${animal}들이 자동차와 가까운 장소를 선호한다고 결론지었다.`],
      ["A club member questioned that interpretation and suggested adding another layer to the map.", "한 회원은 그 해석에 의문을 제기하며 지도에 다른 자료를 겹쳐 보자고 했다."],
      ["The new layer traced the actual paths taken by the people who submitted the reports.", "새로 겹친 자료는 관찰 기록을 제출한 사람들이 실제로 다닌 경로를 보여 주었다."],
      ["The paths rarely extended beyond the dots, so distant areas had barely been surveyed.", "사람들이 이동한 길은 점이 표시된 구역을 거의 벗어나지 않아 먼 곳은 조사조차 거의 되지 않았다."],
      `점의 분포를 ${animal}의 선호로 해석한 뒤에야 그 해석에 이의를 제기할 수 있다. 추가한 경로 자료가 관찰자의 조사 범위가 좁았음을 드러낸다.`,
    ],
    [
      [`For a year, observers counted ${animals} ${action} daily at nearby ${sites}.`, `관찰자들은 1년간 인근 ${site}에서 ${observation} 수를 매일 기록했다.`],
      ["They later discovered a series of blank entries stretching across the wettest month.", "나중에 살펴보니 비가 가장 많이 온 달에 빈칸이 이어졌다."],
      ["A computer program had quietly treated each of these blanks as a count of zero.", "컴퓨터 프로그램은 이 빈칸을 모두 관찰 수가 0인 것으로 처리했다."],
      [`As a result, the graph seemed to show that ${animals} had almost vanished during heavy rain.`, `그 결과 그래프상으로는 폭우가 내리는 동안 ${animal}들이 거의 사라진 것처럼 보였다.`],
      ["The apparent disappearance prompted a review of the field diary kept by the coordinator.", "동물들이 사라진 듯한 현상을 보고 담당자의 현장 일지를 다시 검토했다."],
      ["It showed that most visits had been canceled, leaving the effect of rain unknown.", "일지를 보니 방문 자체가 대부분 취소되어 비의 영향을 알 수 없었다."],
      `관찰 기록의 빈칸을 0으로 바꾼 것이 그래프의 급감으로 이어진다. 현장 일지가 확인해 주는 것은 ${animal}의 부재가 아니라 조사 취소다.`,
    ],
    [
      [`To monitor ${animals} ${action}, a student set up recording devices at three ${sites}.`, `한 학생이 ${observation} 모습을 관찰하려고 ${site} 세 곳에 녹화 장치를 설치했다.`],
      ["Each device automatically erased its oldest video whenever its memory card filled up.", "각 장치는 메모리 카드가 가득 차면 가장 오래된 영상을 자동으로 지웠다."],
      ["Because of this feature, the busiest location retained only the last few hours of footage.", "이 기능 때문에 활동이 가장 많은 곳에서는 마지막 몇 시간의 영상만 남았다."],
      ["The student noticed the unequal coverage while checking timestamps across the three locations.", "학생은 세 곳의 촬영 시각을 비교하다가 촬영 시간 범위가 다름을 알아챘다."],
      ["For a fair comparison, she selected just the hours represented in every collection.", "공정하게 비교하려고 모든 자료에 공통으로 남아 있는 시간대만 골랐다."],
      [`Her final estimate therefore described ${animals} during that shared interval rather than an entire day.`, `따라서 최종 추정치는 하루 전체보다 그 공통 시간대의 ${animal} 활동을 보여 주었다.`],
      `오래된 영상이 지워지는 기능 때문에 자료 범위가 달라진다. 촬영 시각의 비교로 문제를 발견한 뒤 공통 시간대의 ${animal} 활동으로 비교 범위를 좁힌다.`,
    ],
    [
      [`A survey of ${animals} ${action} invited students to send in photographs from local ${sites}.`, `${observation} 모습을 조사하기 위해 학생들에게 지역 ${site}에서 찍은 사진을 보내 달라고 했다.`],
      ["The organizers promised a prize for the photograph featuring the largest group.", "주최 측은 가장 큰 무리가 찍힌 사진에 상을 주기로 했다."],
      ["Hoping to win it, many students ignored opportunities to photograph individuals on their own.", "상을 받으려고 많은 학생이 혼자 있는 개체를 찍을 기회를 지나쳤다."],
      [`Consequently, the submitted pictures made large gatherings of ${animals} appear surprisingly common.`, `그 결과 제출된 사진에서는 ${animal}들이 큰 무리를 이루는 경우가 아주 흔해 보였다.`],
      ["To correct this impression, the organizers changed the terms of the next competition.", "이런 인상을 바로잡고자 주최 측은 다음 대회의 조건을 바꿨다."],
      ["This time, prizes were drawn at random from complete records of scheduled observation periods.", "이번에는 정해진 관찰 시간 전체를 기록한 자료 중에서 추첨으로 수상작을 뽑았다."],
      `대규모 무리에 상을 주는 조건이 학생들의 촬영 대상을 바꾼다. 이로 인해 ${animal} 무리의 빈도가 과장되어 보이자 다음 대회의 선정 방식을 바꾼다.`,
    ],
    [
      [`Researchers trained a computer to detect ${animals} ${action} in photographs from several ${sites}.`, `연구진은 컴퓨터가 여러 ${site}에서 촬영한 사진 속 ${observation} 모습을 알아보도록 훈련했다.`],
      ["During training, every picture containing the target species happened to have a bright background.", "훈련 과정에서 우연히 대상 종이 있는 사진은 모두 배경이 밝았다."],
      ["This coincidence created a shortcut that the designers had never intended.", "이러한 우연의 일치로 설계자들이 전혀 의도하지 않은 지름길이 생겼다."],
      [`The computer could simply look for brightness instead of recognizing the shapes of ${animals}.`, `컴퓨터는 ${animal}의 형태를 인식하는 대신 단순히 밝은 배경만 찾아도 됐다.`],
      ["To see whether it was using that shortcut, researchers showed it empty but brightly lit scenes.", "연구진은 실제로 그 지름길을 쓰는지 알아보려고 동물이 없고 밝은 장면을 보여 주었다."],
      ["Its frequent false alarms on these scenes confirmed the need for more varied training images.", "이런 장면에서 오탐이 자주 발생해 더 다양한 훈련 사진이 필요함을 확인했다."],
      `밝은 배경이라는 공통점이 지름길이 되고, 그 지름길은 ${animal}의 형태 대신 밝기에 의존하는 방식이다. 이를 시험한 다음 오탐 결과가 나온다.`,
    ],
    [
      [`The annual count of ${animals} ${action} was originally limited to a few easily accessible ${sites}.`, `${observation} 수를 매년 집계하는 조사는 처음에 접근하기 쉬운 ${site} 몇 곳에 한정됐다.`],
      [`Additional funding doubled the number of ${sites} surveyed.`, `추가 자금을 받아 조사 대상 ${site} 수를 두 배로 늘렸다.`],
      ["Following this expansion, the total count jumped and made the front page of the local paper.", "이렇게 범위를 넓힌 후 전체 집계 수가 급증해 지역 신문 1면에 실렸다."],
      ["The headline led residents to believe that the local population had grown overnight.", "기사를 본 주민들은 지역 개체 수가 하루아침에 늘었다고 믿게 됐다."],
      ["To check that claim, a reporter requested figures for the original locations alone.", "그 주장을 확인하려고 한 기자가 기존 장소에 한정된 통계를 요청했다."],
      [`At those locations, the number of ${animals} was almost unchanged from the previous year.`, `기존 장소에서는 ${animal} 수가 전년과 거의 같았다.`],
      `조사 지역의 확대로 전체 숫자가 뛰고, 신문 보도를 통해 개체 수가 늘었다는 해석이 퍼진다. 기존 구역의 ${animal} 수를 따로 비교한 결과가 마지막이다.`,
    ],
  ];
  return [stories, [detail, translation]];
}

function publicService(i: number): [Story[], Line] {
  const [agency, office, users, group, action, job, step, task, detail, translation] = [
    ["housing office", "주택과", "tenants", "세입자", "apply for heating assistance", "난방비 지원 신청", "locate the meter number", "계량기 번호 확인", "The housing office recently displayed paintings of old brick houses.", "주택과는 최근 오래된 벽돌집을 그린 그림들을 전시했다."],
    ["parks department", "공원 관리과", "campers", "야영객", "reserve a campsite", "야영장 예약", "identify the right zone on the map", "지도에서 해당 구역 찾기", "A nearby campsite provided the setting for a children's novel.", "인근 야영장은 한 아동 소설의 배경이 되었다."],
    ["library", "도서관", "readers", "독자", "borrow digital books", "전자책 대출", "activate a library account", "도서관 계정 활성화", "The library exhibits rare books bound in red leather.", "도서관에서는 붉은 가죽으로 제본한 희귀 도서를 전시한다."],
    ["transport office", "교통과", "commuters", "통근자", "renew a discount pass", "할인권 갱신", "upload a recent photograph", "최근 사진 올리기", "The first bus in the city's collection has wooden seats.", "시가 소장한 첫 버스에는 나무 의자가 있다."],
    ["community college", "지역 대학", "trainees", "교육생", "register for evening classes", "야간 수업 등록", "check the course prerequisites", "선수 과목 확인", "The college choir performs a free concert every winter.", "대학 합창단은 겨울마다 무료 공연을 연다."],
    ["recycling center", "재활용 센터", "residents", "주민", "arrange a furniture pickup", "가구 수거 신청", "estimate the size of each item", "품목별 크기 산정", "A local carpenter turns old drawers into decorative flower boxes.", "지역 목수 한 명은 낡은 서랍을 장식용 화분으로 바꾼다."],
    ["health center", "보건소", "patients", "환자", "schedule a checkup", "건강 검진 예약", "select the correct age category", "연령 구분 선택", "The health center planted cherry trees to mark its tenth anniversary.", "보건소는 개소 10주년을 맞아 벚나무를 심었다."],
    ["arts council", "예술 위원회", "artists", "예술가", "request exhibition space", "전시 공간 신청", "attach a portfolio in the required format", "지정 형식의 작품집 첨부", "The council owns an early portrait of a famous local poet.", "위원회는 지역 유명 시인의 초상화 초기작을 소유한다."],
    ["tax office", "세무서", "shopkeepers", "상점주", "claim a tax refund", "세금 환급 신청", "calculate eligible expenses", "인정 경비 계산", "The old tax office was converted into a theater for amateur groups.", "옛 세무서 건물은 아마추어 극단을 위한 극장으로 개조됐다."],
    ["school district", "교육구", "parents", "학부모", "enroll a child in a lunch program", "자녀 급식 신청", "verify household income", "가구 소득 증명", "The school district named its newest building after a former principal.", "교육구는 새 건물에 전직 교장의 이름을 붙였다."],
    ["tourism board", "관광 위원회", "visitors", "방문객", "book a guided walk", "해설 도보 여행 예약", "compare the difficulty of the routes", "경로별 난이도 비교", "The board sells postcards designed by a local photographer.", "위원회는 지역 사진가가 제작한 엽서를 판매한다."],
    ["animal shelter", "동물 보호소", "volunteers", "자원봉사자", "join a weekend shift", "주말 봉사 신청", "confirm completion of safety training", "안전 교육 이수 확인", "A retired carpenter built the shelter's first doghouse.", "은퇴한 목수가 보호소의 첫 개집을 만들었다."],
    ["market office", "시장 관리소", "vendors", "판매자", "rent a market stall", "시장 판매대 임차", "choose an electrical connection", "전기 연결 방식 선택", "The market clock plays a different tune every hour.", "시장 시계는 매시간 다른 곡을 연주한다."],
    ["harbor authority", "항만 당국", "boat owners", "선주", "renew a docking permit", "정박 허가 갱신", "find the vessel registration code", "선박 등록 번호 확인", "The harbor festival always ends with a display of model ships.", "항구 축제는 언제나 모형 선박 전시로 막을 내린다."],
    ["job center", "고용 센터", "applicants", "구직자", "request career counseling", "취업 상담 신청", "describe their employment history", "경력 작성", "The center's meeting room contains furniture made by local apprentices.", "센터 회의실에는 지역 견습생들이 만든 가구가 있다."],
  ][i];
  const stories: Story[] = [
    [
      [`The ${agency} wanted more ${users} to ${action} online.`, `${office} 측은 더 많은 ${group}들이 온라인으로 ${job} 절차를 밟기를 바랐다.`],
      ["For that purpose, staff shortened the online form by removing most of its instructions.", "그런 취지에서 직원들은 안내 문구를 대부분 없애 온라인 양식을 줄였다."],
      ["The shorter version loaded quickly, but fewer people reached the final page.", "짧아진 양식은 빨리 열렸지만 마지막 쪽에 도달한 사람은 오히려 줄었다."],
      [`To explain the drop, staff watched ${users} try to ${step} without guidance.`, `감소한 이유를 파악하려고 직원들은 ${group}들이 안내 없이 ${task} 단계를 수행하는 모습을 지켜보았다.`],
      ["Many stopped at exactly the point where a worked example had been removed.", "많은 사람이 작성 사례가 삭제된 바로 그 지점에서 멈췄다."],
      ["Restoring that single example improved completion rates without making the entire form long again.", "사례 하나만 복원하자 양식 전체를 다시 늘리지 않고도 완료율을 높일 수 있었다."],
      `${job} 양식을 줄인 뒤 제출률이 떨어진 이유를 찾아가는 글이다. ${task} 단계에서 사례가 사라진 것이 원인으로 드러나 사례를 복원한다.`,
    ],
    [
      [`Every spring the ${agency} sends ${users} a reminder to ${action}.`, `${office} 측은 봄마다 ${group}들에게 ${job} 안내를 보낸다.`],
      ["Last year a survey was added to the application process to identify difficulties.", "지난해에는 절차 중 어려움을 파악하려고 설문을 추가했다."],
      ["Almost everyone who completed this survey described the process as straightforward.", "이 설문을 마친 사람은 거의 모두 절차가 간단하다고 답했다."],
      ["A staff member noticed, however, that the survey link appeared only after a successful submission.", "그런데 한 직원이 설문 링크가 성공적으로 제출한 뒤에만 나타난다는 점을 발견했다."],
      [`People who had given up while trying to ${step} had never seen it.`, `${task} 중 포기한 사람은 링크를 본 적조차 없었다.`],
      [`This year the ${agency} will contact a random sample of ${users} directly.`, `올해는 ${office} 측이 ${group}들을 무작위로 뽑아 직접 연락할 예정이다.`],
      `${job} 절차가 쉽다는 조사 결과에 의문을 제기하는 글이다. ${task} 단계에서 포기한 사람은 설문 대상에서 빠졌으므로 조사 방법을 바꾼다.`,
    ],
    [
      [`During a trial at the ${agency}, ${users} could ${action} by phone or online.`, `${office} 측의 시범 운영 기간에 ${group}들은 전화나 인터넷으로 ${job} 절차를 밟을 수 있었다.`],
      ["The online option seemed cheaper because each completed transaction took less staff time.", "처리 건당 직원의 투입 시간이 적어 온라인 방식이 저렴해 보였다."],
      ["That calculation, however, left out the calls made before a transaction was completed.", "그러나 이 계산에서는 처리 완료 이전에 걸려 온 전화가 빠져 있었다."],
      [`Most of these calls came from ${users} who needed help to ${step}.`, `이런 전화는 주로 ${task} 과정에서 도움이 필요한 ${group}들이 걸었다.`],
      ["Once the minutes spent answering them were included, the estimated savings nearly disappeared.", "전화 응대 시간까지 포함하자 예상 절감액이 거의 사라졌다."],
      [`The ${agency} therefore began measuring the cost of a request from the first contact.`, `그래서 ${office} 측은 첫 문의부터 요청 처리 비용을 계산하기 시작했다.`],
      `온라인 ${job} 비용 계산에서 빠진 전화 응대가 핵심이다. ${task} 관련 문의 시간을 반영해야 절감액이 줄어든 이유가 설명된다.`,
    ],
    [
      [`To ${action}, ${users} must first ${step}.`, `${group}들이 ${job} 절차를 밟으려면 먼저 ${task} 단계를 거쳐야 한다.`],
      [`The ${agency} produced a video showing how to complete this first step.`, `${office} 측은 이 첫 단계를 수행하는 방법을 영상으로 만들었다.`],
      ["Although the video received thousands of views, requests for help did not decline.", "영상을 수천 번 시청했지만 도움을 요청하는 건수는 줄지 않았다."],
      ["To understand why, the producer examined where viewers stopped watching.", "그 이유를 파악하려고 제작자는 시청자가 어느 지점에서 시청을 멈추는지 살폈다."],
      ["Most had left during a lengthy introduction describing the history of the agency.", "대부분은 기관의 연혁을 설명하는 긴 도입부에서 이탈했다."],
      [`The revised video now opens with the demonstration ${users} originally came to see.`, `수정 영상은 ${group}들이 애초에 보려고 했던 시범 장면으로 바로 시작한다.`],
      `${task} 안내 영상의 조회 수와 문의량을 비교한다. 이탈 지점을 분석한 결과가 긴 도입부를 발견하고 시범 장면을 앞으로 옮긴 이유다.`,
    ],
    [
      [`The ${agency} offered free appointments for ${users} who needed help to ${action}.`, `${office} 측은 ${job} 과정에서 도움이 필요한 ${group}들에게 무료 상담을 제공했다.`],
      ["At first, all appointments were scheduled during ordinary working hours.", "처음에는 상담 시간을 모두 통상 근무 시간 안에 잡았다."],
      ["Because these hours excluded people who could not leave work, an evening session was added.", "이 시간대에는 일을 비울 수 없는 사람들이 참여하지 못해 저녁 상담을 추가했다."],
      ["It filled up immediately, leaving a long waiting list for the following week.", "저녁 상담은 곧바로 마감됐고 다음 주 대기자 명단도 길어졌다."],
      [`A review of that list showed that most people simply needed to ${step}.`, `명단을 살펴보니 대부분은 ${task} 단계에만 도움이 필요했다.`],
      ["A group demonstration of that task freed individual appointments for more complicated cases.", "그 작업을 단체로 시연하자 더 복잡한 사안에 개별 상담 시간을 배정할 수 있었다."],
      `${job} 저녁 상담이 마감돼 대기자 명단이 생긴다. 명단을 분석해 공통 어려움이 ${task}에 있음을 알게 된 후 단체 시연을 도입한다.`,
    ],
    [
      [`Several ${users} complained that it was difficult to ${action} using a phone.`, `${group} 몇 명이 휴대전화로 ${job} 절차를 밟기 어렵다고 불만을 제기했다.`],
      [`The ${agency} tried to reproduce the problem on a large desktop monitor.`, `${office} 측은 대형 데스크톱 화면에서 문제를 재현하려 했다.`],
      ["On that screen every instruction appeared beside the box it explained.", "그 화면에서는 안내가 해당 입력란 옆에 모두 표시됐다."],
      [`It was only when a developer borrowed a small phone that she saw a different layout.`, "개발자는 작은 휴대전화를 빌리고 나서야 화면 배치가 달라진다는 사실을 알았다."],
      [`There, the instructions on how to ${step} appeared below the button for submitting the form.`, `그 화면에서 ${task} 안내는 양식 제출 버튼 아래에 나타났다.`],
      ["Moving them above the button meant that people encountered the guidance before they needed it.", "안내를 버튼 위로 옮겨 사용자가 필요한 시점 전에 안내를 접할 수 있게 했다."],
      `데스크톱에서는 보이지 않던 ${job} 문제가 작은 화면으로 바꾼 뒤 드러난다. 제출 버튼 밑에 있던 ${task} 안내를 위로 옮긴 이유가 여기에 있다.`,
    ],
    [
      [`The ${agency} asked experienced ${users} to help newcomers ${action}.`, `${office} 측은 경험이 있는 ${group}들에게 처음으로 ${job} 절차를 밟는 이들을 도와 달라고 했다.`],
      ["Each helper was given a script containing the exact words used in the official instructions.", "도우미에게는 공식 안내문의 표현을 그대로 담은 대본을 나눠 주었다."],
      ["Reading those words aloud did little for people who had already found them confusing.", "이미 그 문구를 어렵게 느낀 사람에게 같은 문구를 읽어 줘도 별 도움이 되지 않았다."],
      [`Ignoring the script, one helper used an example to demonstrate how to ${step}.`, `한 도우미는 대본 대신 실제 사례로 ${task} 방법을 시연했다.`],
      ["Newcomers who watched the demonstration were able to repeat the task without further assistance.", "시연을 본 사람들은 추가 도움 없이 그 작업을 다시 할 수 있었다."],
      [`Seeing this success, the ${agency} invited other helpers to share examples of their own.`, `이런 성과를 보고 ${office} 측은 다른 도우미들에게도 각자의 사례를 공유해 달라고 요청했다.`],
      `${job} 안내문을 읽어 주는 방식의 한계가 실례를 활용한 시연으로 이어졌다. ${task} 절차를 혼자서 재현한 성과가 사례 공유의 계기다.`,
    ],
    [
      [`A new form allowed ${users} to ${action} without visiting the ${agency}.`, `새 양식 덕분에 ${group}들은 ${office} 방문 없이 ${job} 절차를 밟을 수 있었다.`],
      ["Its designers expected people to complete the entire form in one sitting.", "설계자들은 사람들이 한 번에 작성을 마칠 것으로 예상했다."],
      [`That assumption proved mistaken when ${users} had to stop to ${step}.`, `그러나 ${group}들이 ${task} 때문에 작성을 중단해야 하는 상황에서 그 예상이 빗나갔다.`],
      ["When they returned, the information they had entered earlier was gone.", "돌아왔을 때는 먼저 입력한 정보가 사라진 뒤였다."],
      ["To prevent this loss, the designers added a button for saving unfinished requests.", "이런 손실을 막으려고 설계자들은 작성 중인 요청을 저장하는 버튼을 추가했다."],
      ["With that option available, far more people returned to finish what they had started.", "그 기능이 생기자 돌아와서 작성을 마치는 사람이 훨씬 많아졌다."],
      `${task} 때문에 ${job} 절차를 중단한 뒤 데이터가 사라지는 문제가 발생했다. 임시 저장 기능은 그 손실을 막아 주고 완료율을 높인다.`,
    ],
    [
      [`Local ${users} who wanted to ${action} used to receive a letter from the ${agency}.`, `예전에는 ${job} 의사가 있는 지역 ${group}들이 ${office} 측에서 편지를 받았다.`],
      ["To save paper, staff replaced the letter with a short text message.", "종이를 절약하려고 직원들은 편지를 짧은 문자 메시지로 바꿨다."],
      [`Unlike the old letter, the message did not explain how to ${step}.`, `기존 편지와 달리 문자에는 ${task}에 관한 설명이 없었다.`],
      ["Without that explanation, many recipients came to the office and requested a printed guide.", "그 설명이 없어 많은 수신자가 사무실을 찾아와 종이 안내서를 요청했다."],
      ["Printing these guides consumed more paper than sending the original letters had.", "안내서를 인쇄하는 데 예전 편지를 보낼 때보다 종이가 더 많이 들었다."],
      ["The next message therefore included a direct link to the missing instructions.", "그래서 다음 문자에는 빠진 설명으로 바로 연결되는 링크를 넣었다."],
      `종이 절약을 위해 편지를 문자로 바꿨는데 ${task} 설명이 빠졌다. 안내서 요청으로 종이 사용이 오히려 늘자 다음 문자에 링크를 추가했다.`,
    ],
    [
      [`The ${agency} wanted to know how long it took ${users} to ${action}.`, `${office} 측은 ${group}들의 ${job} 소요 시간을 파악하려 했다.`],
      ["The first estimate came from timing a group of employees as they completed the process.", "처음에는 직원들이 직접 처리하는 데 걸린 시간을 재서 추정했다."],
      [`These employees, however, already knew exactly how to ${step}.`, `하지만 이 직원들은 이미 ${task} 방법을 정확히 알고 있었다.`],
      ["To remove the advantage of prior knowledge, staff repeated the test with first-time visitors.", "사전 지식이 주는 이점을 없애려고 직원들은 처음 방문한 사람들을 대상으로 시험을 다시 했다."],
      ["The second group took more than twice as long as the first.", "두 번째 집단은 첫 집단보다 두 배 넘는 시간이 걸렸다."],
      ["The longer estimate was published so that newcomers could set aside enough time.", "처음 이용하는 사람도 충분한 시간을 확보하도록 더 긴 쪽의 추정치를 공지했다."],
      `${task} 과정에 익숙한 직원의 처리 시간은 초보자의 기준으로 부적절하다. 사전 지식의 영향을 제거한 두 번째 시험을 거쳐 ${job} 소요 시간을 안내한다.`,
    ],
  ];
  return [stories, [detail, translation]];
}

function learning(i: number): [Story[], Line] {
  const [className, course, skill, goal, aid, tool, detail, translation] = [
    ["map reading", "지도 읽기", "plan a route across unfamiliar terrain", "낯선 지형에서 경로 찾기", "a color key", "색상 범례", "The map collection at our college once belonged to a ship captain.", "우리 대학의 지도 소장품은 한때 선장의 것이었다."],
    ["photography", "사진", "adjust the exposure in dim light", "어두운 곳에서 노출 조절하기", "a chart of camera settings", "카메라 설정표", "The instructor bought her first camera at a street market in Madrid.", "강사는 마드리드의 노점에서 첫 카메라를 샀다."],
    ["accounting", "회계", "identify errors in a balance sheet", "재무상태표 오류 찾기", "a checklist of common errors", "빈번한 오류 점검표", "The oldest ledger in the town archive has a green cloth cover.", "마을 기록관에서 가장 오래된 장부는 초록색 천으로 제본되어 있다."],
    ["botany", "식물학", "identify trees from their bark", "나무껍질로 수종 구별하기", "an illustrated field guide", "그림 식물 도감", "Some artists in the region make paper from the bark of mulberry trees.", "이 지역의 일부 예술가는 닥나무 껍질로 종이를 만든다."],
    ["music", "음악", "recognize rhythmic patterns", "리듬 유형 구별하기", "a sheet of musical symbols", "음악 기호표", "The music department rents its concert hall to local choirs.", "음악과는 지역 합창단에 공연장을 대여한다."],
    ["programming", "프로그래밍", "find errors in a computer program", "프로그램 오류 찾기", "a list of debugging commands", "오류 추적 명령어 목록", "The computer room now has chairs made of recycled plastic.", "컴퓨터실에는 이제 재생 플라스틱으로 만든 의자가 있다."],
    ["cooking", "조리", "estimate ingredient quantities", "재료 분량 어림하기", "a conversion table", "단위 환산표", "The cooking school's logo shows a fork beside a wooden spoon.", "요리 학교의 상징에는 나무 숟가락 옆에 포크가 그려져 있다."],
    ["economics", "경제학", "interpret changes in a price index", "물가 지수 변동 해석하기", "a glossary of economic terms", "경제 용어집", "The economics society elected its first student president last year.", "경제학회는 지난해 최초로 학생 회장을 선출했다."],
    ["English grammar", "영문법", "correct errors in formal letters", "공식 서한의 오류 고치기", "a grammar reference card", "문법 요약 카드", "A letter written by the school's founder is on display near the entrance.", "교내 입구에는 설립자가 쓴 편지가 전시되어 있다."],
    ["astronomy", "천문학", "locate constellations in the night sky", "밤하늘에서 별자리 찾기", "a star chart", "별자리 지도", "The astronomy club chose a silver star for its new badge.", "천문 동아리는 새 배지에 은색 별을 넣기로 했다."],
    ["architecture", "건축", "estimate the floor area of a building", "건물 바닥 면적 추정하기", "a diagram of standard dimensions", "표준 치수 도표", "The architecture department moved into a former railway station in May.", "건축학과는 5월에 옛 철도역 건물로 이전했다."],
    ["statistics", "통계학", "spot misleading graphs", "오해를 부르는 그래프 가려내기", "a booklet of sample graphs", "그래프 사례집", "The statistics club sold notebooks to pay for a field trip.", "통계 동아리는 견학 비용을 마련하려고 공책을 판매했다."],
    ["sewing", "재봉", "choose a stitch for a particular fabric", "원단에 맞는 바느질법 고르기", "a collection of stitch samples", "바느질 견본집", "A nearby shop displays an antique sewing machine in its front window.", "근처 가게의 진열창에는 골동품 재봉틀이 놓여 있다."],
    ["journalism", "언론", "verify the source of a news story", "뉴스 출처 확인하기", "a directory of public records", "공공 기록 안내서", "The student newspaper printed its first color photograph in the spring issue.", "학생 신문은 봄호에 처음으로 컬러 사진을 실었다."],
    ["weather forecasting", "기상 예보", "predict the direction of a storm", "폭풍의 이동 방향 예측하기", "a guide to weather symbols", "기상 기호 안내서", "The old weather station has been turned into a small cafe.", "옛 기상 관측소는 작은 카페로 바뀌었다."],
  ][i];
  const stories: Story[] = [
    [
      [`Students in a course on ${className} were learning to ${skill}.`, `${course} 수업에서 학생들은 ‘${goal}’ 과제를 연습하고 있었다.`],
      [`For their first exercise, the instructor gave every student ${aid}.`, `첫 연습을 위해 강사는 학생마다 ${tool} 한 부를 나눠 주었다.`],
      ["With this aid, nearly everyone finished the exercise without a single mistake.", "이 자료의 도움으로 거의 모든 학생이 실수 없이 연습을 마쳤다."],
      ["Their success seemed less impressive a week later, when the aid was taken away.", "일주일 후 자료를 치우자 당시의 성과가 그리 인상적이지 않게 보였다."],
      ["Without it, even the highest scorers had trouble explaining their decisions.", "자료가 없으면 최고점을 받은 학생들조차 자신의 판단을 설명하기 어려워했다."],
      [`The instructor now distinguishes performance with a reference from independent mastery of ${className}.`, `이제 강사는 자료를 보면서 낸 성과와 ${course} 분야에서 스스로 익힌 능력을 구분한다.`],
      `${tool} 덕분에 얻은 높은 점수와 일주일 뒤의 성과가 대조된다. 자료를 치운 뒤의 어려움이 두 종류의 능력을 구분하는 근거가 된다.`,
    ],
    [
      [`A teacher asked two beginner groups to ${skill}.`, `교사는 두 초보자 집단에 ‘${goal}’ 과제를 주었다.`],
      ["One group watched a demonstration twice, while the other had to predict each step before seeing it.", "한 집단은 시범을 두 번 봤고 다른 집단은 각 단계를 보기 전에 다음 행동을 예측해야 했다."],
      ["These predictions were often wrong, so the second group initially felt less confident.", "예측은 틀릴 때가 많아서 두 번째 집단은 처음에는 자신감이 더 낮았다."],
      ["That lack of confidence turned out to be a poor indicator of later performance.", "하지만 그처럼 낮은 자신감으로는 이후 성과를 정확히 짐작하기 어려웠다."],
      [`On a new ${className} assignment, the students who had made predictions outperformed the observers.`, `새 ${course} 과제에서는 예측했던 학생들이 관찰만 한 학생들보다 좋은 성과를 냈다.`],
      ["Interviews suggested that making an error had given them a specific reason to notice the correction.", "면담 결과 이들은 실수한 덕분에 무엇을 고치는지 주의 깊게 볼 이유가 생긴 것으로 보였다."],
      `‘${goal}’ 시범에서 예측한 학생들은 처음에는 자신감이 낮았다. 새 과제에서 결과가 뒤집히고 면담이 그 이유를 보여 준다.`,
    ],
    [
      [`In a weekend workshop on ${className}, participants worked in pairs to ${skill}.`, `주말 ${course} 연수에서 참가자들은 둘씩 짝을 지어 ‘${goal}’ 과제를 수행했다.`],
      ["Each pair submitted a single answer, and almost every pair received full marks.", "각 조는 답을 하나씩 제출했고 거의 모든 조가 만점을 받았다."],
      ["The high scores concealed an imbalance in the way partners shared the work.", "높은 점수에는 조원 간 업무 분담의 불균형이 가려져 있었다."],
      ["In most pairs one person made every decision while the other merely wrote it down.", "대부분의 조에서는 한 명이 모든 판단을 내리고 다른 한 명은 받아 적기만 했다."],
      ["To change this division of labor, the instructor required partners to switch roles halfway through.", "이 분담 방식을 바꾸려고 강사는 중간에 서로 역할을 바꾸도록 했다."],
      ["The switch mattered most to the former note takers, whose individual scores improved considerably.", "역할 교환으로 가장 크게 달라진 것은 이전에 기록만 하던 사람들로, 이들의 개별 점수가 크게 올랐다."],
      `${course} 과제의 조별 만점이 가린 문제는 판단과 기록의 편중이다. 두 역할의 구분이 제시되어야 교환과 그 성과를 설명할 수 있다.`,
    ],
    [
      [`When teaching beginners to ${skill}, an instructor used to demonstrate only perfect solutions.`, `한 강사는 초보자에게 ‘${goal}’ 방법을 가르칠 때 완벽한 풀이만 보여 주곤 했다.`],
      ["Those polished examples offered little guidance when a method failed.", "그렇게 다듬어진 사례로는 방법이 통하지 않을 때 무엇을 해야 하는지 알기 어려웠다."],
      ["To fill that gap, the instructor recorded herself solving an unfamiliar problem without rehearsal.", "그 공백을 메우려고 강사는 연습 없이 처음 보는 문제를 푸는 자신을 녹화했다."],
      ["In the recording, she made a mistake and then explained how she noticed it.", "녹화 영상에서 강사는 실수를 하고 어떻게 그 실수를 알아챘는지 설명했다."],
      [`Several ${className} students later called this moment the lesson's most useful part.`, `나중에 ${course} 수강생 여러 명이 이 순간을 수업에서 가장 유용한 부분으로 꼽았다.`],
      ["They had seen not just a correct answer but a way to recover from a wrong one.", "학생들은 정답뿐 아니라 오답에서 벗어나는 방법도 본 것이다."],
      `완벽한 ‘${goal}’ 시범이 놓친 실패 대처법을 보여 주려고 즉석 풀이를 녹화한다. 영상 속 실수 발견 장면이 학생들이 주목한 순간이다.`,
    ],
    [
      [`One ${className} teacher wondered how often students should consult ${aid}.`, `${course} 교사 한 명은 학생들이 ${tool} 자료를 얼마나 자주 봐야 할지 궁금했다.`],
      ["To answer that question, she permitted one class to consult it at any time.", "그 의문을 풀려고 한 반에는 언제든 자료를 보도록 했다."],
      ["In contrast, her other class had to attempt each task before opening the reference.", "반면 다른 반은 먼저 각 과제에 도전한 뒤에만 자료를 펼칠 수 있었다."],
      ["The required attempt slowed the second class down during practice.", "먼저 시도해야 해서 연습 중 두 번째 반의 진도가 느렸다."],
      [`That disadvantage disappeared on a later test in which students had to ${skill} independently.`, `학생들이 혼자서 ‘${goal}’ 과제를 해야 하는 후속 시험에서는 그 불리함이 사라졌다.`],
      ["The students who had attempted each task first now finished faster and made fewer mistakes.", "과제마다 스스로 먼저 시도했던 학생들이 이제 더 빨리 끝냈고 실수도 적었다."],
      `${tool} 자료를 보는 시점이 다른 두 반을 비교한다. 먼저 풀어야 하는 반의 속도가 연습 때는 느리고 시험 때는 빨랐다는 대조가 중요하다.`,
    ],
    [
      [`A training center offered students learning to ${skill} two schedules.`, `한 교육 센터가 ‘${goal}’ 과정 수강자에게 두 가지 일정을 제공했다.`],
      ["The first spread six hours of instruction across three weeks, while the second offered a single full day.", "첫 일정은 여섯 시간의 수업을 3주로 나누고 두 번째 일정은 하루에 몰아서 진행했다."],
      ["Despite this difference in spacing, both groups earned similar scores immediately after instruction.", "수업 간격이 이렇게 달랐으나 수업 직후 두 집단의 점수는 비슷했다."],
      ["Suspecting that the similarity might be temporary, the director scheduled a second assessment.", "점수가 비슷한 것이 일시적일 수 있다고 판단한 센터장은 두 번째 평가를 계획했다."],
      [`In this assessment, students who had studied ${className} over three weeks performed better.`, `이 후속 평가에서는 3주에 걸쳐 ${course} 수업을 들은 학생들의 성과가 더 좋았다.`],
      ["Their advantage would have gone unnoticed if the center had measured only immediate performance.", "센터에서 직후의 실력만 측정했다면 이들의 이점을 알아차리지 못했을 것이다."],
      `‘${goal}’ 수업의 간격은 달랐지만 직후 점수는 비슷했다. 바로 이 유사성 때문에 추가 평가를 계획했고 그때 차이가 드러났다.`,
    ],
    [
      [`Several ${className} students learned to ${skill} by following a single worked example.`, `${course} 수강생들은 풀이 사례 하나를 따라 하며 ‘${goal}’ 방법을 배웠다.`],
      ["They could reproduce it easily but failed when the surrounding details changed.", "그 사례는 쉽게 따라 했으나 주변 세부 사항이 바뀌면 실패했다."],
      ["This difficulty led their teacher to present two apparently unrelated examples side by side.", "이런 어려움을 본 교사는 서로 관련이 없어 보이는 사례 두 개를 나란히 제시했다."],
      ["Only one feature was common to both, and the students had to identify it.", "양쪽에 공통된 특징은 하나뿐이었고 학생들은 그것을 찾아야 했다."],
      ["Once identified, that feature became the basis for a rule stated in their own words.", "그 특징을 찾자 학생들은 이를 토대로 자기 말로 규칙을 정리했다."],
      ["They then applied the rule successfully to a third case that looked entirely different.", "그런 다음 겉모습이 완전히 다른 세 번째 사례에도 그 규칙을 성공적으로 적용했다."],
      `‘${goal}’ 사례 하나를 모방하는 데 한계가 있어 두 사례를 비교한다. 공통점을 찾고 규칙을 만든 뒤에야 세 번째 사례로 확장할 수 있다.`,
    ],
    [
      [`Students in ${className} were asked to ${skill} and rate the task's difficulty.`, `${course} 수업에서 학생들에게 ‘${goal}’ 과제를 수행하고 난도를 평가하라고 했다.`],
      ["Most rated it easy because their instructor had guided them through every step.", "대부분은 강사가 단계마다 이끌어 주었으므로 쉽다고 평가했다."],
      ["Taking these ratings at face value, the instructor decided to skip the next practice session.", "강사는 이 평가를 그대로 받아들여 다음 연습 시간을 건너뛰기로 했다."],
      ["Before putting that decision into effect, however, he gave the class a short individual test.", "그러나 결정을 실행하기 전에 학생들에게 짧은 개별 시험을 치르게 했다."],
      ["The poor results showed that students had mistaken a smooth demonstration for their own ability.", "낮은 성적을 보니 학생들은 매끄러운 시범을 자신의 능력으로 착각하고 있었다."],
      ["Given this evidence, he kept the practice session as scheduled.", "강사는 이 증거에 따라 연습 시간을 일정에 그대로 남겼다."],
      `‘${goal}’ 과제가 쉽다는 평가를 믿고 연습을 생략하려 했다. 실행 전 개별 시험에서 낮은 성적이 나와 원래 계획을 철회한다.`,
    ],
    [
      [`An online ${className} course offered a short tutorial on how to ${skill}.`, `온라인 ${course} 수업은 ‘${goal}’ 방법을 짧은 영상으로 제공했다.`],
      ["A counter showed that many viewers replayed one particular section several times.", "집계 자료를 보니 많은 시청자가 특정 구간을 몇 번씩 반복 재생했다."],
      ["At first the production team interpreted the repeated viewing as a sign of popularity.", "제작진은 처음에 반복 시청을 인기의 신호로 해석했다."],
      ["Comments below the video challenged that reading of the numbers.", "영상 아래의 댓글은 그런 수치 해석에 의문을 제기했다."],
      [`Viewers explained that a picture of ${aid} had vanished before they could read it.`, `시청자들은 화면의 ${tool} 그림이 읽기도 전에 사라졌다고 설명했다.`],
      ["After the team extended its display time, replays declined and satisfaction rose.", "제작진이 그림을 보여 주는 시간을 늘리자 반복 재생은 줄고 만족도는 올랐다."],
      `반복 재생을 인기라고 해석한 뒤 반대 증거인 댓글이 나온다. ${tool} 화면이 빨리 사라지는 문제를 고친 결과가 맨 뒤에 온다.`,
    ],
    [
      [`Students taking ${className} were asked to design ${aid} for people learning to ${skill}.`, `${course} 학생들은 ‘${goal}’ 방법을 배우는 사람들을 위해 ${tool} 자료를 설계하라는 과제를 받았다.`],
      ["Each team first handed its draft to students who had already mastered the task.", "각 팀은 먼저 그 과제를 이미 숙달한 학생들에게 초안을 건넸다."],
      ["Those experienced readers found almost nothing to change, so the drafts seemed ready.", "경험 많은 독자들은 고칠 점을 거의 찾지 못해 초안이 완성된 것처럼 보였다."],
      ["That impression changed when the drafts were tested with complete beginners.", "그러나 완전한 초보자에게 초안을 시험했을 때 그 인상은 달라졌다."],
      ["Unlike the first readers, the beginners could not interpret several symbols without help.", "첫 독자들과 달리 초보자들은 일부 기호를 도움 없이 이해할 수 없었다."],
      ["The teams therefore added plain explanations of those symbols before releasing the final versions.", "그래서 각 팀은 최종본을 내놓기 전에 해당 기호에 대한 쉬운 설명을 덧붙였다."],
      `${tool} 초안에 대한 숙련자의 긍정적 반응과 초보자의 어려움이 대조된다. 낯선 기호가 문제로 밝혀지자 해설을 추가한다.`,
    ],
  ];
  return [stories, [detail, translation]];
}

const genres = [fieldStudy, publicService, learning];
const types = ["글의 순서", "문장 삽입", "무관한 문장"];

const positions = Array.from({ length: 450 }, (_, n) => n % 4);
let seed = 317;
for (let i = positions.length - 1; i > 0; i--) {
  seed = (seed * 48271) % 2147483647;
  const j = seed % (i + 1);
  [positions[i], positions[j]] = [positions[j], positions[i]];
}

// Each of the 15 topics per genre uses ten distinct chains of evidence.
// Stagger the topics and tasks so consecutive exercises use different links.
export function flowReading(batch: number) {
  const topic = (batch - 1) % 15;
  const cycle = Math.floor((batch - 1) / 15);
  return types.map((type, j) => {
    const genre = (topic + cycle + j) % 3;
    const [stories, aside] = genres[genre](topic);
    const story = stories[(cycle + topic * 3 + genre) % 10];
    const n = (batch - 1) * 3 + j;
    return exercise(type, story, aside, positions[n], (topic + cycle * 5 + 2) % 6);
  });
}
