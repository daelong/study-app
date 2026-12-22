// A row pairs a bilingual situation with one of fifteen different constructions.
// The first option is correct before the choices are shuffled for display.
type Drill = [prompt: string, options: string[], translation: string, reason: string];

function duties(i: number): Drill[] {
  const [verb, present, past, ing, object, job] = [
    ["issue", "issues", "issued", "issuing", "temporary parking permits", "임시 주차 허가증을 발급"],
    ["inspect", "inspects", "inspected", "inspecting", "the emergency exits", "비상구를 점검"],
    ["update", "updates", "updated", "updating", "the bus timetable", "버스 시간표를 갱신"],
    ["process", "processes", "processed", "processing", "student loan applications", "학자금 대출 신청을 처리"],
    ["verify", "verifies", "verified", "verifying", "the applicants' addresses", "신청자들의 주소를 확인"],
    ["collect", "collects", "collected", "collecting", "water samples", "물 표본을 채취"],
    ["renew", "renews", "renewed", "renewing", "the software licenses", "소프트웨어 사용권을 갱신"],
    ["publish", "publishes", "published", "publishing", "the meeting minutes", "회의록을 공개"],
    ["assign", "assigns", "assigned", "assigning", "seats to the delegates", "대표단에 좌석을 배정"],
    ["replace", "replaces", "replaced", "replacing", "the air filters", "공기 필터를 교체"],
    ["check", "checks", "checked", "checking", "the visitor log", "방문 기록을 확인"],
    ["sort", "sorts", "sorted", "sorting", "donated books by subject", "기증 도서를 주제별로 분류"],
    ["prepare", "prepares", "prepared", "preparing", "the monthly sales report", "월간 매출 보고서를 작성"],
    ["classify", "classifies", "classified", "classifying", "customer complaints", "고객 불만 사항을 분류"],
    ["schedule", "schedules", "scheduled", "scheduling", "interviews with candidates", "지원자 면접 일정을 조정"],
  ][i];
  return [
    [`The assistant at our branch _____ ${object} every Friday.`, [present, verb, ing, "to " + verb],
      `우리 지점의 보조 직원은 금요일마다 ${job}한다.`, `수식어 at our branch를 제외하면 주어는 단수 assistant다. 반복되는 일이므로 현재형 ${present}가 맞다.`],
    [`The supervisor asked her team _____ ${object} before noon.`, ["to " + verb, verb, past, "to " + ing],
      `관리자는 팀원들에게 정오 전에 ${job}해 달라고 요청했다.`, `ask 뒤에 부탁을 받을 대상 her team과 행동을 나타내는 to부정사 to ${verb}가 온다.`],
    [`Our team has already _____ ${object}, so we can move on.`, [past, ing, verb, present],
      `우리 팀이 이미 ${job}했으니 다음 일로 넘어가도 된다.`, `has와 already 다음에는 완료를 나타내는 과거분사 ${past}가 필요하다. 진행형이라면 has been이 필요하다.`],
    [`Please wear your ID badge while _____ ${object}.`, [ing, present, past, "to " + verb],
      `${job}하는 동안에는 신분증을 착용해 주세요.`, `while you are ${ing}에서 주어와 be동사가 생략된 형태다. 담당자가 직접 하는 동작이므로 현재분사를 쓴다.`],
    [`The director suggested that a single employee _____ ${object} from now on.`, [verb, "to " + verb, ing, "will " + verb],
      `국장은 앞으로 직원 한 명이 ${job}하도록 하자고 제안했다.`, `제안을 뜻하는 suggest의 that절에서는 단수 주어 뒤에도 동사원형 ${verb}를 쓸 수 있다. 제안은 미래 예측과 다르다.`],
    [`By the time the auditors arrived, we _____ ${object}.`, ["had " + past, "have " + past, "will " + verb, "had " + ing],
      `감사 담당자들이 도착했을 때 우리는 이미 ${job}한 상태였다.`, `과거의 도착 시점보다 앞서 완료된 일이므로 had와 과거분사 ${past}를 결합한다.`],
    [`Would you mind _____ ${object} on my behalf?`, [ing, verb, "to " + verb, "to " + ing],
      `저를 대신해 ${job}해 주시겠어요?`, `부탁할 때 쓰는 Would you mind 뒤에는 동명사 ${ing}이 온다. would 뒤의 mind 자체만 원형이다.`],
    [`We cannot _____ ${object} without written approval.`, [verb, present, ing, "to " + verb],
      `서면 승인 없이는 ${job}할 수 없다.`, `cannot은 조동사 can의 부정형이다. 그 뒤에는 to 없이 동사원형 ${verb}를 쓴다.`],
    [`It took two clerks an entire morning _____ ${object}.`, ["to " + verb, present, past, "to " + ing],
      `직원 두 명이 ${job}하는 데 오전이 꼬박 걸렸다.`, "It takes + 사람 + 시간 + to부정사 구문이다. 두 직원이 시간을 들여 한 일을 to부정사로 표현한다."],
    [`The employees responsible for _____ ${object} will meet upstairs.`, [ing, present, verb, "to " + verb],
      `${job}하는 업무를 맡은 직원들은 위층에서 만날 예정이다.`, `responsible for에서 for는 전치사이므로 그 뒤의 동작을 동명사 ${ing}으로 표현한다.`],
    [`Only after the new policy took effect _____ ${object} ourselves.`, ["did we " + verb, "we did " + verb, "did we " + past, "we " + past],
      `새 정책이 시행되고 나서야 우리는 직접 ${job}했다.`, `Only after로 시작하는 부사절이 문두에 오면 주절은 did + 주어 + 동사원형 순서로 도치된다. 과거는 did에 표시한다.`],
    [`I would rather _____ ${object} now than wait until Monday.`, [verb, ing, "to " + verb, past],
      `나는 월요일까지 기다리기보다 지금 ${job}하는 편이 낫다.`, `동일한 주어의 두 선택을 비교하는 would rather A than B 구문이다. wait와 나란히 원형 ${verb}를 쓴다.`],
    [`The interns were made _____ ${object} a second time.`, ["to " + verb, verb, present, "to " + ing],
      `인턴들은 지시에 따라 ${job}하는 일을 한 번 더 해야 했다.`, "사역동사 make가 수동태로 바뀌면 능동태의 목적격보어인 동사원형 앞에 to가 붙는다."],
    [`If we had received the list earlier, we could _____ ${object} yesterday.`, ["have " + past, "have " + ing, "has " + past, "had " + past],
      `목록을 더 일찍 받았더라면 어제 ${job}할 수 있었을 것이다.`, `if절의 had received와 yesterday는 과거에 이루지 못한 가능성을 나타낸다. could have ${past}가 맞다.`],
    [`The manager is considering _____ ${object} in stages instead of all at once.`, [ing, "to " + verb, present, verb],
      `관리자는 한꺼번에 처리하는 대신 단계적으로 ${job}하는 방안을 검토 중이다.`, `consider가 ‘검토하다’일 때 목적어로 동명사를 쓴다. 진행형 is considering 뒤에 목적어 ${ing}이 이어진다.`],
  ];
}

function records(i: number): Drill[] {
  const [items, subject, target, verb, participle, action] = [
    ["signed contracts", "서명된 계약서가", "서명된 계약서를", "file", "filed", "보관"],
    ["survey responses", "설문 응답이", "설문 응답을", "analyze", "analyzed", "분석"],
    ["tax forms", "세금 서류가", "세금 서류를", "submit", "submitted", "제출"],
    ["student essays", "학생들의 작문이", "학생들의 작문을", "evaluate", "evaluated", "평가"],
    ["shipping labels", "배송 라벨이", "배송 라벨을", "print", "printed", "인쇄"],
    ["registration fees", "등록비가", "등록비를", "refund", "refunded", "환불"],
    ["medical records", "진료 기록이", "진료 기록을", "transfer", "transferred", "이관"],
    ["membership cards", "회원증이", "회원증을", "distribute", "distributed", "배부"],
    ["research proposals", "연구 제안서가", "연구 제안서를", "review", "reviewed", "검토"],
    ["historical maps", "고지도가", "고지도를", "restore", "restored", "복원"],
    ["travel expenses", "출장비가", "출장비를", "reimburse", "reimbursed", "정산"],
    ["safety standards", "안전 기준이", "안전 기준을", "revise", "revised", "개정"],
    ["laboratory results", "실험실 검사 결과가", "실험실 검사 결과를", "record", "recorded", "기록"],
    ["conference materials", "학회 자료가", "학회 자료를", "translate", "translated", "번역"],
    ["building plans", "건축 도면이", "건축 도면을", "approve", "approved", "승인"],
  ][i];
  return [
    [`All the ${items} _____ ${participle} by our department last week.`, ["were", "was", "have been", "are"], `지난주 우리 부서에서 ${target} 전부 ${action}했다.`, `주어 ${items}는 복수이고 last week는 끝난 과거다. 복수 과거 수동태 were ${participle}가 알맞다.`],
    [`The ${items} must _____ before the office closes.`, ["be " + participle, "be " + verb, participle, "being " + participle], `사무실 문을 닫기 전에 ${target} ${action}해야 한다.`, `${items}는 ${action} 대상이다. 조동사 must 뒤의 수동태는 be + 과거분사다.`],
    [`Could you tell me whether the ${items} _____ been ${participle} yet?`, ["have", "has", "are", "having"], `${subject} 벌써 ${action}됐는지 알려 주시겠어요?`, "whether 뒤는 평서문 어순이다. 복수 주어 뒤에 have been과 과거분사가 이어져 완료 수동태가 된다."],
    [`The ${items} are currently _____ by a separate team.`, ["being " + participle, "been " + participle, "being " + verb, "been " + verb], `현재 별도의 팀이 ${target} ${action}하고 있다.`, `진행 중인 수동 동작은 are being ${participle}로 나타낸다. been은 완료형에서 쓴다.`],
    [`We need to know how many of the ${items} _____ ${participle} yesterday.`, ["were", "was", "have been", "will be"], `어제 ${subject} 얼마나 많이 ${action}됐는지 알아야 한다.`, "how many of 뒤의 복수 명사에 수를 맞춘다. yesterday가 나타내는 과거 시제에도 맞는 것은 were다."],
    [`By next Friday, all the ${items} will have _____ ${participle}.`, ["been", "be", "being", "are"], `다음 금요일까지는 ${subject} 모두 ${action}되어 있을 것이다.`, "미래의 기준 시점까지 완료될 수동 동작이다. will have 뒤에는 be의 과거분사 been이 온다."],
    [`The ${items}, _____ were ${participle} in May, are listed below.`, ["which", "that", "what", "whom"], `5월에 ${action}된 ${subject.slice(0, -1)} 목록은 아래와 같다.`, "쉼표 사이에서 사물을 부연하고 were의 주어를 맡는 관계대명사는 which다. 계속적 용법에는 that을 쓰지 않는다."],
    [`The number of ${items} already ${participle} _____ higher than expected.`, ["is", "are", "have been", "being"], `이미 ${action}된 ${subject.slice(0, -1)} 건수가 예상보다 많다.`, "과거분사가 꾸미는 복수 명사에 이끌리지 않는다. 문장의 핵심 주어는 하나의 수치를 나타내는 The number다."],
    [`The ${items} are expected _____ by the end of the week.`, ["to be " + participle, "to " + participle, "being " + participle, "to be " + verb], `이번 주 말까지 ${subject} ${action}될 전망이다.`, `be expected 뒤에는 to부정사를 쓴다. 주어가 행위의 대상이므로 수동형 to be ${participle}가 필요하다.`],
    [`Once the ${items} _____ been ${participle}, you will receive an email.`, ["have", "will have", "has", "had"], `${subject} ${action}되고 나면 이메일을 받게 된다.`, "미래의 완료를 나타내는 시간 부사절에서는 현재완료로 미래완료를 대신한다. 주어가 복수이므로 have를 고른다."],
    [`The agency requires all ${items} _____ in the same way.`, ["to be " + participle, "to " + participle, "be " + verb, "been " + participle], `해당 기관은 모든 ${target} 같은 방식으로 ${action}하도록 요구한다.`, "require + 목적어 + to부정사 구문이다. 목적어가 행동을 받는 대상이므로 to be와 과거분사를 쓴다."],
    [`Only a few of the ${items} _____ yet to be ${participle}.`, ["have", "has", "having", "to have"], `아직 ${action}되지 않은 ${subject} 몇 건 남아 있다.`, "a few of 뒤에 복수 명사가 오면 복수 동사를 쓴다. have yet to는 아직 어떤 일이 이루어지지 않았다는 뜻이다."],
    [`It is essential that every one of the ${items} _____ ${participle} correctly.`, ["be", "being", "been", "to be"], `${target} 하나하나 정확히 ${action}하는 것이 꼭 필요하다.`, "필요성을 나타내는 essential 뒤의 that절에는 동사원형을 쓸 수 있다. 수동태이므로 be가 알맞다."],
    [`Had the ${items} been ${participle} earlier, we _____ the deadline.`, ["would have met", "will meet", "had met", "would have meet"], `${subject} 더 일찍 ${action}됐더라면 우리는 기한을 지켰을 것이다.`, "Had로 시작하는 절은 If가 생략된 가정법 과거완료다. 과거의 가상 결과에는 would have와 meet의 과거분사 met을 쓴다."],
    [`Please make sure that the ${items} _____ properly ${participle} before we leave.`, ["are", "is", "being", "have"], `우리가 떠나기 전에 ${subject} 제대로 ${action}되는지 꼭 확인해 주세요.`, `that절에 복수 주어 ${items}가 있다. 수동의 의미를 완성하는 복수 동사 are가 필요하다.`],
  ];
}

function staff(i: number): Drill[] {
  const [role, person, duty, task] = [
    ["librarian", "사서", "assist new readers", "신규 이용자를 안내"],
    ["engineer", "기술자", "test the sensors", "감지기를 시험"],
    ["receptionist", "접수 담당자", "answer calls", "전화에 응대"],
    ["guide", "관광 해설사", "lead school tours", "학생 견학을 인솔"],
    ["designer", "디자이너", "create the posters", "포스터를 제작"],
    ["nurse", "간호사", "visit elderly patients", "고령 환자를 방문"],
    ["gardener", "정원사", "care for the roses", "장미를 관리"],
    ["editor", "편집자", "check the headlines", "기사 제목을 검토"],
    ["driver", "운전기사", "deliver the parcels", "소포를 배달"],
    ["translator", "번역가", "translate legal notices", "법적 고지문을 번역"],
    ["photographer", "사진사", "take staff portraits", "직원 프로필 사진을 촬영"],
    ["technician", "정비사", "repair the elevators", "승강기를 수리"],
    ["accountant", "회계사", "audit our accounts", "우리 회계를 감사"],
    ["clerk", "사무 담당자", "handle ticket sales", "입장권 판매를 담당"],
    ["instructor", "강사", "teach first aid", "응급 처치법을 지도"],
  ][i];
  return [
    [`The ${role} _____ volunteered to ${duty} has just arrived.`, ["who", "whom", "whose", "which"], `${task}하겠다고 자원한 ${person}가 방금 도착했다.`, `선행사 ${role}는 사람이고 관계절에 volunteered의 주어가 빠졌다. 주격 who가 맞다.`],
    [`I met the ${role} with _____ I will ${duty}.`, ["whom", "who", "whose", "that"], `나는 함께 ${task}하게 될 ${person}를 만났다.`, "전치사 with 바로 뒤에서 사람을 받는 목적격 관계대명사 whom이 필요하다. that은 전치사 바로 뒤에 올 수 없다."],
    [`The ${role} _____ name appears first will ${duty}.`, ["whose", "who", "whom", "what"], `이름이 맨 앞에 있는 ${person}가 ${task}하게 된다.`, "name의 소유자를 나타내는 관계대명사 whose가 알맞다. 관계절의 주어는 whose name 전체다."],
    [`The ${role}, as well as two assistants, _____ agreed to ${duty}.`, ["has", "have", "having", "are"], `보조원 두 명 외에 ${person}도 ${task}하기로 했다.`, `as well as 이하를 빼면 단수 주어 The ${role}가 남는다. 현재완료에는 has를 쓴다.`],
    [`Neither the ${role} nor the volunteers _____ available to ${duty} today.`, ["are", "is", "has", "being"], `${person}도 자원봉사자들도 오늘은 ${task}하기 어렵다.`, "neither A nor B로 연결한 주어는 동사에 가까운 B에 일치시킨다. volunteers가 복수이므로 are가 맞다."],
    [`Both the ${role} and the new assistant _____ trained to ${duty} last month.`, ["were", "was", "have been", "are"], `${person}와 새 보조원 모두 지난달에 ${task}하는 교육을 받았다.`, "both A and B는 복수 주어다. last month가 끝난 과거를 나타내므로 were를 쓴다."],
    [`It was the ${role} _____ first taught me how to ${duty}.`, ["that", "what", "whom", "whose"], `나에게 처음으로 ${task}하는 법을 가르쳐 준 사람은 바로 ${person}였다.`, "It was ... that 강조 구문이다. 강조한 대상이 taught의 주어라서 사람을 받는 목적격 whom은 쓸 수 없다."],
    [`The ${role} wants you and _____ to ${duty} together.`, ["me", "I", "my", "mine"], `${person}는 당신과 내가 함께 ${task}하기를 원한다.`, "you와 나란히 wants의 목적어 자리에 들어갈 말이다. you and를 빼 보면 목적격 me가 필요하다."],
    [`There _____ only one ${role} qualified to ${duty} at present.`, ["is", "are", "have", "being"], `현재 ${task}하는 데 필요한 자격을 갖춘 ${person}는 단 한 명이다.`, `There가 아니라 뒤에 오는 one ${role}에 수를 맞춘다. 단수이므로 is다.`],
    [`Our ${role} is the only one of the employees who _____ authorized to ${duty}.`, ["is", "are", "have", "being"], `직원 중 ${task}하도록 허가받은 사람은 우리 ${person}뿐이다.`, "the only one을 꾸미는 관계절이다. 여럿 중 유일한 한 사람을 가리키므로 단수 is를 쓴다."],
    [`The ${role} asked _____ I could ${duty} or not.`, ["whether", "that", "which", "unless"], `${person}는 내가 ${task}할 수 있는지 물었다.`, "가능한지 아닌지 양자택일을 묻는 간접의문문이다. 뒤의 or not과 호응하는 whether가 맞다."],
    [`The new ${role} needs someone _____ can ${duty} independently.`, ["who", "whom", "whose", "where"], `새로 온 ${person}에게는 혼자서 ${task}할 수 있는 사람이 필요하다.`, "someone은 사람을 가리킨다. can 앞에 주어가 없으므로 주격 관계대명사 who가 들어간다."],
    [`The ${role} reminded _____ to ${duty} this afternoon.`, ["us", "we", "our", "ours"], `${person}는 우리에게 오늘 오후에 ${task}하는 일을 잊지 말라고 했다.`, "remind + 사람 + to부정사 구문이다. 동작을 부탁받은 사람은 remind의 목적어이므로 us를 고른다."],
    [`Not only the assistants but also the ${role} _____ willing to ${duty} on weekends.`, ["is", "are", "have", "being"], `보조원들뿐 아니라 ${person}도 주말에 기꺼이 ${task}하겠다고 한다.`, `not only A but also B에서 동사는 가까운 주어 B에 일치한다. 단수 ${role}에 is를 쓴다.`],
    [`The ${role} is looking for a colleague _____ to ${duty} on weekends.`, ["willing", "willingly", "willingness", "is willing"], `${person}는 주말에 기꺼이 ${task}하려는 동료를 찾고 있다.`, "a colleague 뒤에서 명사를 꾸미는 형용사구 willing to가 맞다. is willing을 쓰려면 앞에 who가 필요하다."],
  ];
}

function changes(i: number): Drill[] {
  const [measure, value] = [
    ["demand for electric bicycles", "전기 자전거 수요가"],
    ["the cost of imported wheat", "수입 밀의 가격이"],
    ["the average wait for a passport", "여권 발급 평균 대기 시간이"],
    ["the number of library visits", "도서관 방문 건수가"],
    ["the price of heating oil", "난방유 가격이"],
    ["the volume of traffic on the bridge", "다리의 교통량이"],
    ["the share of online sales", "온라인 매출 비중이"],
    ["the rate of absenteeism", "직원 결근율이"],
    ["the amount of household waste", "가정 쓰레기 배출량이"],
    ["the level of air pollution", "대기 오염 수준이"],
    ["the cost of home repairs", "주택 수리 비용이"],
    ["the average rent in this district", "이 지역의 평균 임대료가"],
    ["the number of overseas orders", "해외 주문 건수가"],
    ["the birth rate in rural areas", "농촌 지역의 출생률이"],
    ["the percentage of vacant offices", "사무실 공실률이"],
  ][i];
  const topic = measure[0].toUpperCase() + measure.slice(1);
  return [
    [`${topic} _____ sharply last year.`, ["rose", "raised", "has risen", "was risen"], `작년에 ${value} 급격히 상승했다.`, "뒤에 목적어가 없고 last year는 과거 시점이다. 자동사 rise의 과거형 rose가 맞다. raise는 목적어가 필요하다."],
    [`Since the survey began, ${measure} _____ by nearly half.`, ["has fallen", "have fallen", "is fallen", "has fell"], `조사가 시작된 이후 ${value} 거의 절반으로 줄었다.`, "since절이 과거의 출발점을 제시한다. 단수 주어에 현재완료 has fallen을 쓰고 과거형 fell과 구분한다."],
    [`The graph shows that ${measure} is _____ steadily this quarter.`, ["rising", "raising", "risen", "rise"], `그래프는 이번 분기에 ${value} 꾸준히 오르고 있음을 보여 준다.`, "진행형에는 현재분사가 필요하다. 수치 자체가 오르는 것이므로 타동사 raising 대신 자동사 rising을 쓴다."],
    [`${topic} _____ at its lowest point in a decade right now.`, ["is", "are", "have", "being"], `현재 ${value} 10년 만에 최저 수준이다.`, `${topic} 전체가 하나의 수치를 가리킨다. 문장에 시제를 나타내는 단수 동사 is가 필요하다.`],
    [`Had ${measure} continued to rise, the city _____ its forecast last month.`, ["would have revised", "will revise", "has revised", "would have revise"], `${value} 계속 올랐다면 시에서는 지난달 전망치를 수정했을 것이다.`, "Had로 시작한 절은 과거와 반대되는 조건이다. last month에 일어났을 가상 결과이므로 would have revised가 맞다."],
    [`No one knows _____ ${measure} will rise or fall next year.`, ["whether", "whose", "whatever", "unless"], `내년에 ${value} 오를지 내릴지는 아무도 모른다.`, "rise or fall이라는 두 가능성 중 어느 쪽인지를 묻는 명사절이다. knows의 목적어를 이끄는 whether가 알맞다."],
    [`${topic} has changed so _____ that the estimates are already out of date.`, ["rapidly", "rapid", "rapidity", "more rapid"], `${value} 너무 빠르게 변해서 추정치가 벌써 낡은 정보가 되었다.`, "변화가 일어난 방식을 나타내므로 동사 changed를 수식하는 부사 rapidly가 필요하다. so와 that은 정도와 결과를 연결한다."],
    [`Despite _____ twice last year, ${measure} is still above average.`, ["falling", "fell", "to fall", "it fell"], `작년에 두 차례 하락했는데도 ${value} 여전히 평균보다 높다.`, "despite는 전치사이므로 동작을 목적어로 쓸 때 동명사 falling이 온다. 절을 쓰려면 although가 필요하다."],
    [`Experts expect ${measure} _____ stable through December.`, ["to remain", "remains", "remained", "to remaining"], `전문가들은 12월까지 ${value} 안정적으로 유지될 것으로 예상한다.`, "expect + 목적어 + to부정사 구문이다. stable은 연결동사 remain의 보어다."],
    [`Not until June _____ ${measure} begin to decline.`, ["did", "was", "had", "has"], `6월이 되어서야 ${value} 줄기 시작했다.`, "부정 표현 Not until June이 문두에 오면 조동사와 주어가 도치된다. 뒤에 동사원형 begin이 있어 did가 맞다."],
    [`The study explains why ${measure} _____ higher here than in neighboring towns.`, ["is", "are", "being", "have"], `이 연구는 ${value} 이곳에서 인접 도시보다 높은 이유를 설명한다.`, "why 뒤에는 주어와 동사를 갖춘 절이 필요하다. 단일한 지표를 나타내는 주어에 단수형 is를 쓴다."],
    [`${topic} fell to a record low, _____ surprised even the analysts.`, ["which", "that", "what", "who"], `${value} 사상 최저치로 떨어져 분석가들까지 놀랐다.`, "앞 절의 사건 전체를 받아 surprised의 주어로 쓰이는 계속적 용법의 관계대명사 which를 고른다."],
    [`According to the latest figures, ${measure} is _____ higher than it was in April.`, ["much", "very", "too", "such"], `최신 수치에 따르면 ${value} 4월보다 훨씬 높다.`, "higher는 비교급이므로 차이의 크기를 much로 강조한다. very는 원급 high 앞에 쓴다."],
    [`In no other year _____ ${measure} risen so quickly.`, ["has", "have", "did", "was"], `그 어느 해에도 ${value} 이렇게 빨리 오른 적이 없다.`, "부정어 도치로 조동사가 주어 앞으로 이동했다. risen은 과거분사이고 주어는 단수이므로 has를 고른다."],
    [`The board will meet as soon as ${measure} _____ its previous peak.`, ["reaches", "will reach", "reach", "reaching"], `${value} 이전 최고치에 도달하는 즉시 위원회가 열릴 예정이다.`, "미래의 일을 나타내는 as soon as 시간 부사절에는 현재형을 쓴다. 단수 주어이므로 reaches가 맞다."],
  ];
}

function venues(i: number): Drill[] {
  const [place, site, activity, event] = [
    ["auditorium", "강당", "held the award ceremony", "시상식을 연"],
    ["courtyard", "안뜰", "planted a cherry tree", "벚나무를 심은"],
    ["laboratory", "실험실", "tested the new material", "신소재를 시험한"],
    ["workshop", "작업장", "built the prototype", "시제품을 만든"],
    ["gallery", "전시장", "displayed the sculptures", "조각품을 전시한"],
    ["lecture hall", "강의실", "attended a seminar on trade", "무역 세미나에 참석한"],
    ["community center", "주민 센터", "organized a food drive", "식품 기부 행사를 진행한"],
    ["cafeteria", "구내식당", "interviewed the chef", "주방장을 인터뷰한"],
    ["warehouse", "창고", "stored the relief supplies", "구호 물자를 보관한"],
    ["studio", "스튜디오", "recorded the interview", "인터뷰를 녹음한"],
    ["theater", "극장", "watched a silent film", "무성 영화를 본"],
    ["library", "도서관", "found the original manuscript", "원본 원고를 발견한"],
    ["gymnasium", "체육관", "practiced for the tournament", "대회에 대비해 연습한"],
    ["museum", "박물관", "saw the ancient pottery", "고대 도자기를 본"],
    ["conference room", "회의실", "negotiated the agreement", "협약 내용을 협의한"],
  ][i];
  return [
    [`This is the ${place} _____ we ${activity} last year.`, ["where", "which", "what", "whose"], `이곳이 작년에 우리가 ${event} ${site}이다.`, "선행사는 장소이고 뒤에는 필수 성분을 갖춘 절이 이어진다. 장소 부사 역할을 하는 where가 알맞다."],
    [`The ${place} in _____ we ${activity} has been renovated.`, ["which", "where", "that", "what"], `우리가 ${event} ${site}의 보수 공사가 끝났다.`, "장소를 나타내는 전치사 in이 이미 있으므로 목적격 which가 필요하다. in which 전체가 where에 해당한다."],
    [`Do you remember the day _____ we ${activity} in the ${place}?`, ["when", "where", "which", "what"], `우리가 ${site}에서 ${event} 날을 기억하세요?`, "꾸미는 명사는 장소가 아니라 the day다. 뒤가 완전한 절이므로 시간의 관계부사 when을 쓴다."],
    [`The ${place} _____ we visited yesterday is closed today.`, ["that", "where", "when", "whose"], `어제 우리가 방문한 ${site}의 문은 오늘 닫혀 있다.`, "visit은 타동사이고 visited 뒤에 목적어가 빠져 있다. 장소가 선행사여도 이 경우 목적격 that을 쓴다."],
    [`The ${place}, _____ entrance was damaged in the storm, will reopen in May.`, ["whose", "which", "that", "where"], `폭풍으로 출입구가 파손된 ${site}의 재개장 시기는 5월이다.`, "명사 entrance 앞에서 소유 관계를 표시해야 한다. 장소의 일부분을 가리킬 때도 whose를 쓸 수 있다."],
    [`Near the entrance to the ${place} _____ two wooden benches.`, ["stand", "stands", "standing", "has stood"], `${site} 입구 근처에 나무 벤치 두 개가 있다.`, "장소 부사구가 앞에 와서 주어와 동사가 도치됐다. 실제 주어는 뒤의 복수형 two wooden benches다."],
    [`One of the doors to the ${place} _____ difficult to open.`, ["is", "are", "were", "have been"], `${site} 출입문 중 하나는 잘 열리지 않는다.`, "문이 여러 개라도 주어의 중심은 One이다. 단수 주어에 맞는 is를 고른다."],
    [`Visitors must leave their bags in the lockers before _____ the ${place}.`, ["entering", "enter", "entered", "to entering"], `방문객은 ${site}에 들어가기 전에 가방을 사물함에 넣어야 한다.`, "전치사 before 뒤에는 동명사가 온다. 장소에 들어간다는 뜻의 enter는 목적어를 바로 취한다."],
    [`The ${place} is large _____ to accommodate two classes at once.`, ["enough", "too", "very", "so"], `${site}의 규모는 두 학급을 한꺼번에 수용할 만큼 크다.`, "형용사를 꾸미는 enough는 large 뒤에 온다. enough to는 어떤 일을 할 수 있을 만큼 충분함을 나타낸다."],
    [`Please tell the guests _____ to get to the ${place} from the station.`, ["how", "that", "which", "what"], `손님들에게 역에서 ${site}까지 가는 방법을 알려 주세요.`, "가는 방법을 묻는 how to get이 맞다. 목적지가 이미 to 뒤에 있어 what이나 which가 들어갈 자리가 없다."],
    [`The keys to the ${place} _____ kept at the information desk.`, ["are", "is", "was", "has"], `${site} 열쇠들은 안내 데스크에 보관한다.`, "주어의 중심은 복수형 keys다. 열쇠는 보관되는 대상이므로 복수 수동태 are kept가 맞다."],
    [`We had the lights in the ${place} _____ last week.`, ["replaced", "replace", "replacing", "to replace"], `우리는 지난주에 ${site} 조명 교체를 맡겼다.`, "have + 목적어 + 과거분사는 일을 맡겨 처리한다는 뜻이다. 조명이 교체되는 대상이므로 replaced가 맞다."],
    [`No sooner had we left the ${place} _____ the alarm went off.`, ["than", "when", "then", "as"], `우리가 ${site}에서 나오자마자 경보가 울렸다.`, "두 사건이 연달아 일어날 때 no sooner와 than이 짝을 이룬다. hardly가 앞에 왔다면 when을 쓴다."],
    [`Few people knew _____ the ${place} was open to the public or not.`, ["whether", "that", "what", "which"], `${site}의 일반인 개방 여부를 아는 사람은 거의 없었다.`, "or not과 함께 개방 여부를 나타내는 whether절이 knew의 목적어가 된다."],
    [`If the ${place} were closer to campus, more students _____ it regularly.`, ["would use", "will use", "had used", "would used"], `${site}의 위치가 학교와 더 가깝다면 더 많은 학생들이 정기적으로 이용할 텐데.`, "단수 주어 뒤의 were는 현재와 다른 가정이다. 주절에는 would + 동사원형을 쓴다."],
  ];
}

function causes(i: number): Drill[] {
  const [cause, clause, ko, result, effect] = [
    ["a power failure", "the power went out", "정전이 발생", "the concert started late", "공연이 늦게 시작됐다"],
    ["a signal failure", "a signal failed", "신호기에 고장이 발생", "the train stopped outside the station", "기차가 역 밖에서 멈췄다"],
    ["a scheduling conflict", "two events overlapped", "두 행사의 일정이 중복", "the debate was moved to Friday", "토론회가 금요일로 옮겨졌다"],
    ["a fuel shortage", "fuel supplies ran low", "연료가 부족", "the airline canceled several flights", "항공사가 여러 항공편을 취소했다"],
    ["a change in the law", "the law changed", "법률이 변경", "the bank revised its lending policy", "은행이 대출 방침을 수정했다"],
    ["equipment failure", "the equipment broke down", "장비에 고장이 발생", "production came to a halt", "생산이 중단됐다"],
    ["a drop in demand", "demand fell", "수요가 감소", "the factory cut its output", "공장이 생산량을 줄였다"],
    ["a water leak", "a pipe leaked", "배관에서 누수가 발생", "the basement flooded", "지하실에 물이 찼다"],
    ["a rise in prices", "prices rose", "물가가 상승", "consumers spent less on clothing", "소비자들이 의류 지출을 줄였다"],
    ["a surge in orders", "orders surged", "주문이 폭증", "the company hired extra staff", "회사가 직원을 추가로 고용했다"],
    ["a budget cut", "the budget was cut", "예산이 삭감", "the council postponed the renovation", "의회가 보수 공사를 연기했다"],
    ["a staff shortage", "the office was short of staff", "사무실에 인력이 부족", "the director reduced service hours", "책임자가 운영 시간을 단축했다"],
    ["a network outage", "the network went down", "통신망에 장애가 발생", "the shop accepted cash only", "상점이 현금만 받았다"],
    ["a delay in delivery", "the delivery was delayed", "배송이 지연", "the store issued a refund", "상점이 환불해 주었다"],
    ["a sudden increase in rainfall", "rainfall increased suddenly", "강수량이 갑자기 증가", "the river overflowed", "강물이 넘쳤다"],
  ][i];
  const first = result[0].toUpperCase() + result.slice(1);
  const second = clause[0].toUpperCase() + clause.slice(1);
  const stem = ko + (/중복|변경|삭감|지연/.test(ko) ? "되" : "하");
  const past = ko + (stem.endsWith("되") ? "됐" : "했");
  return [
    [`${first} _____ ${cause}.`, ["because of", "because", "now that", "even though"], `${past}고 그 여파로 ${effect}.`, `빈칸 뒤의 ${cause}는 명사구이므로 전치사구 because of를 쓴다. because 뒤에는 절이 와야 한다.`],
    [`_____ ${clause}, ${result}.`, ["Because", "Due to", "Owing to", "As a result of"], `${past}기 때문에 ${effect}.`, `${clause}에는 주어와 동사가 있다. 원인절을 이끄는 접속사 Because가 맞다.`],
    [`The reason _____ ${result} was that ${clause}.`, ["why", "which", "what", "whose"], `${effect.slice(0, -1)}던 이유는 ${past}기 때문이다.`, "the reason을 꾸미고 완전한 절을 이끄는 관계부사 why가 필요하다. which가 대신할 명사 자리가 없다."],
    [`${second}. As a _____, ${result}.`, ["result", "resulting", "resulted", "results"], `${past}다. 그 결과 ${effect}.`, "관사 a 뒤에 단수 명사가 필요하다. as a result는 앞 문장의 일이 낳은 결과를 소개한다."],
    [`The report attributes the problem to the fact _____ ${clause}.`, ["that", "what", "which", "whose"], `보고서는 문제의 원인으로 ${past}다는 사실을 지목한다.`, "the fact의 구체적인 내용을 완전한 절로 풀어 주는 동격의 that을 쓴다. what은 뒤에 명사 성분이 빠져야 한다."],
    [`_____ a result of ${cause}, ${result}.`, ["As", "By", "For", "On"], `${past}고 그 결과 ${effect}.`, "원인에 해당하는 명사구를 붙일 때는 as a result of를 쓴다. 결과를 뜻하는 result 앞의 전치사는 as다."],
    [`Analysts want to know _____ ${clause} in the first place.`, ["why", "because of", "due to", "whose"], `분석가들은 애초에 왜 ${past}는지 알고 싶어 한다.`, "know 뒤에는 원인을 묻는 간접의문문이 필요하다. 왜 그런 일이 생겼는지는 why와 평서문 어순으로 나타낸다."],
    [`_____ the fact that ${clause}, no one called the manager.`, ["Despite", "Although", "Even though", "Whereas"], `${past}는데도 아무도 관리자에게 전화하지 않았다.`, "that절은 the fact를 보충한다. 이 명사구 전체를 목적어로 취해 양보를 나타내는 전치사 Despite가 맞다."],
    [`_____ ${clause}, nobody informed the director.`, ["Although", "In spite of", "Despite", "Regardless of"], `${past}지만 아무도 책임자에게 알리지 않았다.`, "뒤에 주어와 동사가 있는 양보절이 온다. Although가 적절하고 Despite 뒤에는 명사나 동명사가 필요하다."],
    [`${second}, _____ is why ${result}.`, ["which", "that", "what", "whom"], `${past}다. 그 때문에 ${effect}.`, "쉼표 뒤에서 앞 절 전체를 받아 is의 주어가 되는 which가 맞다. which is why 다음에는 결과가 이어진다."],
    [`It was because _____ ${cause} that ${result}.`, ["of", "for", "to", "at"], `${effect.slice(0, -1)}던 것은 바로 ${past}기 때문이다.`, "It was ... that으로 이유를 강조했다. because 다음에 명사구를 연결하려면 of가 필요하다."],
    [`The first sign of trouble was _____ ${clause}.`, ["that", "what", "whose", "which"], `문제의 첫 징후는 ${past}다는 점이었다.`, "was의 보어로 완전한 절이 이어진다. 주어와 목적어를 대신하지 않고 절을 연결하는 that을 고른다."],
    [`No one disputed the claim _____ ${result} because ${clause}.`, ["that", "which", "what", "whom"], `${past}고 그 여파로 ${effect.slice(0, -1)}다는 주장에 아무도 이의를 제기하지 않았다.`, "claim 뒤에 주장의 내용을 설명하는 절이 왔다. 빈 명사 자리가 없으므로 동격 접속사 that이다."],
    [`It remains unclear _____ or not ${clause}.`, ["whether", "if", "what", "that"], `${past}는지는 여전히 불분명하다.`, "or not을 바로 뒤에 붙일 수 있는 whether가 맞다. if를 쓸 때는 or not을 절 끝으로 보낸다."],
    [`There is little doubt _____ ${result} because ${clause}.`, ["that", "what", "which", "whose"], `${past}고 그 여파로 ${effect.slice(0, -1)}다는 데는 거의 의심의 여지가 없다.`, "There is little doubt that은 뒤에 오는 사실이 거의 확실하다는 뜻이다. that 뒤에 완전한 절이 이어진다."],
  ];
}

function comparisons(i: number): Drill[] {
  const [item, name, adjective, ko, comparative, superlative] = [
    ["printer", "프린터", "quiet", "조용하다", "quieter", "quietest"],
    ["laptop", "노트북", "light", "가볍다", "lighter", "lightest"],
    ["bicycle", "자전거", "fast", "빠르다", "faster", "fastest"],
    ["suitcase", "여행 가방", "large", "크다", "larger", "largest"],
    ["ladder", "사다리", "long", "길다", "longer", "longest"],
    ["desk", "책상", "wide", "넓다", "wider", "widest"],
    ["monitor", "모니터", "bright", "밝다", "brighter", "brightest"],
    ["bottle", "물병", "small", "작다", "smaller", "smallest"],
    ["helmet", "헬멧", "safe", "안전하다", "safer", "safest"],
    ["camera", "카메라", "expensive", "비싸다", "more expensive", "most expensive"],
    ["battery", "배터리", "powerful", "강력하다", "more powerful", "most powerful"],
    ["chair", "의자", "comfortable", "편안하다", "more comfortable", "most comfortable"],
    ["engine", "엔진", "efficient", "효율적이다", "more efficient", "most efficient"],
    ["watch", "시계", "accurate", "정확하다", "more accurate", "most accurate"],
    ["coat", "외투", "durable", "튼튼하다", "more durable", "most durable"],
  ][i];
  const plural = item === "battery" ? "batteries" : item === "watch" ? "watches" : item + "s";
  const modifier = ["조용한", "가벼운", "빠른", "큰", "긴", "넓은", "밝은", "작은", "안전한", "비싼", "강력한", "편안한", "효율적인", "정확한", "튼튼한"][i];
  const subject = name + ("여행 가방 책상 물병 헬멧 엔진 노트북".includes(name) ? "이" : "가");
  const topic = name + (subject.endsWith("이") ? "은" : "는");
  return [
    [`This ${item} is _____ than the one we have at home.`, [comparative, adjective, superlative, "as " + adjective], `이 ${topic} 집에 있는 것보다 더 ${ko}.`, `두 대상을 than으로 비교하므로 ${adjective}의 비교급 ${comparative}가 필요하다.`],
    [`Of all the ${plural} in our store, this one is the _____.`, [superlative, comparative, adjective, "as " + adjective], `우리 매장의 모든 ${name} 중에서 이것이 가장 ${ko}.`, `Of all로 비교 범위 전체를 제시했다. 그중 가장 두드러진 특징을 최상급 ${superlative}로 나타낸다.`],
    [`The new ${item} is just as _____ as the original model.`, [adjective, comparative, superlative, "much " + comparative], `새 ${topic} 기존 모델만큼이나 ${ko}.`, `as와 as 사이에는 원급 ${adjective}가 온다. just는 두 대상의 정도가 같음을 강조한다.`],
    [`This ${item} is by _____ the ${superlative} in the series.`, ["far", "much", "very", "too"], `이 ${subject} 이 제품군에서 단연 가장 ${ko}.`, "by far는 최상급 앞에서 다른 것과 차이가 매우 크다는 뜻을 더한다."],
    [`The ${item} I ordered is _____ ${comparative} than I expected.`, ["even", "very", "so", "too"], `주문한 ${subject} 예상보다 한층 더 ${ko}.`, `비교급 ${comparative}를 강조하려면 even이나 much를 쓴다. very는 원급을 꾸민다.`],
    [`This ${item} is ${comparative} than any other _____ on display.`, [item, plural, "of " + plural, "of the " + item], `진열된 다른 어떤 ${name}보다도 이 제품이 더 ${ko}.`, `같은 집단의 다른 구성원 하나하나와 비교할 때 any other 다음에는 단수 명사 ${item}을 쓴다.`],
    [`The ${item} on the left is the _____ of the two.`, [comparative, superlative, adjective, "most " + comparative], `둘 중에서는 왼쪽 ${subject} 더 ${ko}.`, `of the two로 한정한 두 대상을 비교할 때는 the와 비교급 ${comparative}를 결합한다.`],
    [`This is one of the ${superlative} _____ we have ever tested.`, [plural, item, item + "'s", "a " + item], `이것은 지금까지 시험한 ${name} 가운데 가장 ${modifier} 제품 중 하나다.`, `one of는 여럿 가운데 하나를 가리킨다. 최상급 뒤의 대상은 복수 명사 ${plural}로 써야 한다.`],
    [`Our ${item} is not quite _____ ${adjective} as the imported model.`, ["as", "than", "more", "most"], `우리 ${topic} ${modifier} 정도가 수입 모델에 조금 못 미친다.`, "not quite as + 원급 + as는 상대방의 수준에 약간 못 미치는 경우에 쓴다. 뒤의 as가 단서다."],
    [`Of the three ${plural} I tested, the last one was _____ ${superlative}.`, ["the", "an", "much", "as"], `내가 시험한 세 가지 ${name} 중 마지막 것이 가장 ${ko}.`, "셋 중 하나를 특정하는 최상급 앞이므로 정관사 the가 필요하다."],
    [`This ${item} is every bit as ${adjective} _____ its predecessor.`, ["as", "than", "like", "to"], `이 ${topic} 이전 제품에 조금도 뒤지지 않을 만큼 ${ko}.`, "every bit은 ‘모든 면에서 꼭 그만큼’이라는 강조 표현이다. 동등 비교는 as로 시작해 as로 마친다."],
    [`No other ${item} in this price range _____ as ${adjective} as this one.`, ["is", "are", "have been", "being"], `이 가격대에서는 이 ${topic} 가장 ${ko}.`, `No other 다음에 단수 명사 ${item}이 왔다. 단수 동사 is를 써서 최상급의 의미를 나타낸다.`],
    [`The ${item} we tested today is slightly ${comparative} than the _____ we tested yesterday.`, ["one", "it", "them", "that"], `오늘 시험한 ${subject} 어제 시험한 것보다 약간 더 ${ko}.`, `앞에서 쓴 단수 가산명사 ${item}의 반복을 피하고자 one을 쓴다. 같은 종류의 단수 제품 두 개를 비교한다.`],
    [`This ${item} is _____ ${comparative} than it looks.`, ["far", "too", "such", "very"], `이 ${topic} 겉보기보다 훨씬 더 ${ko}.`, "비교급 앞에서 차이의 폭을 강조하는 부사 far가 맞다. too와 very는 원급에 쓴다."],
    [`The salesperson showed us a new ${item} that was _____ ${adjective} enough for our needs.`, ["just", "too", "so", "such"], `판매원이 우리 용도에 딱 맞을 만큼 ${modifier} ${name} 하나를 보여 주었다.`, "just + 형용사 + enough는 필요한 수준에 꼭 맞는다는 뜻이다. too는 정도가 지나침을 나타낸다."],
  ];
}

function workshops(i: number): Drill[] {
  const [verb, ing, past, object, skill] = [
    ["repair", "repairing", "repaired", "bicycle brakes", "자전거 브레이크를 수리"],
    ["edit", "editing", "edited", "audio files", "음성 파일을 편집"],
    ["restore", "restoring", "restored", "old photographs", "옛 사진을 복원"],
    ["interpret", "interpreting", "interpreted", "weather charts", "기상도를 해석"],
    ["measure", "measuring", "measured", "soil moisture", "토양 수분을 측정"],
    ["design", "designing", "designed", "accessible websites", "접근성이 좋은 웹사이트를 설계"],
    ["identify", "identifying", "identified", "native plants", "자생 식물을 식별"],
    ["conduct", "conducting", "conducted", "job interviews", "채용 면접을 진행"],
    ["operate", "operating", "operated", "a forklift", "지게차를 운전"],
    ["install", "installing", "installed", "solar panels", "태양광 패널을 설치"],
    ["prepare", "preparing", "prepared", "financial statements", "재무제표를 작성"],
    ["analyze", "analyzing", "analyzed", "population data", "인구 자료를 분석"],
    ["classify", "classifying", "classified", "rock samples", "암석 표본을 분류"],
    ["maintain", "maintaining", "maintained", "farm machinery", "농기계를 정비"],
    ["assemble", "assembling", "assembled", "wooden furniture", "목재 가구를 조립"],
  ][i];
  const gerund = ing[0].toUpperCase() + ing.slice(1);
  return [
    [`_____ ${object} properly requires patience.`, [gerund, "Having " + verb, "To " + ing, "By " + ing], `${skill}하는 일을 제대로 하려면 인내심이 필요하다.`, `requires에 해당하는 주어가 필요하다. 동명사구 ${gerund} ${object} properly가 한 가지 활동을 나타낸다.`],
    [`Participants will learn how _____ ${object} step by step.`, ["to " + verb, "to " + ing, verb, past], `참가자는 단계별로 ${skill}하는 법을 배운다.`, `방법을 배우는 상황이다. 의문사 how 뒤에 to부정사 to ${verb}를 연결한다.`],
    [`The instructor devoted two hours to _____ ${object} with us.`, [ing, verb, past, "have " + past], `강사는 우리와 함께 ${skill}하는 데 두 시간을 썼다.`, "devote A to B에서 to는 전치사다. 시간이나 노력을 쏟는 대상인 B 자리에 동명사를 쓴다."],
    [`My goal is to learn to _____ ${object} without assistance.`, [verb, ing, past, "be " + past], `내 목표는 도움 없이 ${skill}하는 법을 배우는 것이다.`, `learn 뒤에 이어진 두 번째 to는 부정사를 이끈다. 직접 하는 동작이고 목적어가 있으므로 원형 ${verb}가 맞다.`],
    [`The course enables beginners _____ ${object} with confidence.`, ["to " + verb, verb, ing, "to " + past], `이 과정은 초보자도 자신 있게 ${skill}할 수 있도록 해 준다.`, "enable + 사람 + to부정사는 누군가가 어떤 일을 할 수 있게 한다는 뜻이다. 목적격보어로 원형만 쓸 수 없다."],
    [`Having _____ ${object} for years, she offered to teach the class.`, [past, ing, verb, "to " + verb], `그녀는 수년간 ${skill}해 왔기에 수업을 맡겠다고 나섰다.`, `가르치겠다고 나선 시점에 앞선 경험이므로 완료 분사구문 Having ${past}를 쓴다.`],
    [`The mentor let each trainee _____ ${object} in the final session.`, [verb, "to " + verb, ing, past], `지도자는 마지막 수업에서 각 연수생이 직접 ${skill}하게 해 주었다.`, `사역동사 let 뒤의 목적어 each trainee가 행동을 직접 한다. 목적격보어는 원형 ${verb}다.`],
    [`You can improve your skills by _____ ${object} under supervision.`, [ing, "to " + verb, verb, past], `지도를 받으며 ${skill}하는 방법으로 실력을 키울 수 있다.`, "방법을 나타내는 by는 전치사다. 그 뒤에 동작을 표현할 때는 동명사를 쓴다."],
    [`The new instructor claims _____ ${object} for a living before joining our school.`, ["to have " + past, "to have " + ing, "to had " + past, "having " + past], `새 강사는 우리 학교에 오기 전에 ${skill}하는 일을 직업으로 삼았다고 말한다.`, "현재의 주장보다 과거의 직업 경험이 먼저다. claim 뒤에 완료부정사 to have와 과거분사를 쓴다."],
    [`This is a useful skill for anyone interested in _____ ${object}.`, [ing, "to " + verb, verb, "have " + past], `이는 ${skill}하는 일에 관심 있는 사람에게 유용한 기술이다.`, "be interested in의 in은 전치사다. 관심의 대상인 활동을 동명사로 나타낸다."],
    [`We practiced _____ ${object} before the final assessment.`, [ing, "to " + verb, verb, "to " + ing], `최종 평가 전에 우리는 ${skill}하는 연습을 했다.`, `practice는 동명사를 목적어로 취한다. 연습한 활동을 나타내는 ${ing}이 필요하다.`],
    [`It is unusual _____ beginners to ${verb} ${object} this quickly.`, ["for", "of", "with", "by"], `초보자가 이렇게 빨리 ${skill}하는 일은 드물다.`, "unusual은 행동의 일반적인 정도를 평가하는 말이다. 부정사의 의미상 주어 beginners 앞에 for를 쓴다."],
    [`Those _____ to ${verb} ${object} should sign up for the advanced class.`, ["wishing", "wish", "wished", "who wishing"], `${skill}하고 싶은 사람은 심화반에 등록해야 한다.`, "주절의 동사는 should sign up이다. Those who wish를 줄인 현재분사 wishing이 사람들을 꾸민다."],
    [`The students were eager _____ ${object} on their own.`, ["to " + verb, ing, verb, "to " + ing], `학생들은 직접 ${skill}하고 싶어 했다.`, "be eager to는 어떤 일을 몹시 하고 싶다는 표현이다. 형용사 eager의 내용을 to부정사로 보충한다."],
    [`She has difficulty _____ ${object} without a detailed manual.`, [ing, verb, "to " + verb, past], `그녀는 자세한 설명서 없이는 ${skill}하는 데 어려움을 겪는다.`, `have difficulty (in) -ing에서 in은 생략할 수 있다. 어려움을 겪는 활동은 동명사 ${ing}으로 표현한다.`],
  ];
}

function quantities(i: number): Drill[] {
  const [people, group, resource, supply] = [
    ["technicians", "정비사", "equipment", "장비"],
    ["designers", "디자이너", "feedback", "피드백"],
    ["students", "학생", "guidance", "지도"],
    ["analysts", "분석가", "information", "정보"],
    ["editors", "편집자", "space", "공간"],
    ["athletes", "선수", "training", "훈련"],
    ["scientists", "과학자", "evidence", "증거"],
    ["musicians", "음악가", "practice", "연습"],
    ["reporters", "기자", "assistance", "지원"],
    ["gardeners", "정원사", "water", "물"],
    ["coordinators", "진행자", "money", "자금"],
    ["teachers", "교사", "support", "지원"],
    ["carpenters", "목수", "wood", "목재"],
    ["programmers", "개발자", "time", "시간"],
    ["researchers", "연구자", "funding", "연구비"],
  ][i];
  return [
    [`How _____ ${resource} do the ${people} need?`, ["much", "many", "few", "several"], `${group}들에게 필요한 ${supply}의 양은 얼마인가?`, `${resource}는 여기서 셀 수 없는 명사다. 필요한 양은 How much로 묻는다.`],
    [`Only a _____ ${people} attended the briefing.`, ["few", "little", "much", "each"], `소수의 ${group}만 설명회에 참석했다.`, `복수형 ${people} 앞에서 적은 수를 나타내는 말은 a few다. a little은 셀 수 없는 명사와 쓴다.`],
    [`A large amount of ${resource} _____ required for this project.`, ["is", "are", "have", "being"], `이 사업을 진행하려면 상당한 양의 ${supply} 확보가 필요하다.`, "양을 나타내는 주어 A large amount는 단수 취급한다. 필요한 대상에 해당하므로 수동태 is required를 쓴다."],
    [`Each of the ${people} _____ received a different assignment.`, ["has", "have", "are", "having"], `${group}들은 각자 다른 과제를 받았다.`, "Each of 다음에는 복수 명사가 오지만 주어는 개별 구성원을 가리키므로 단수 동사 has가 필요하다."],
    [`The program attracted twice _____ many ${people} as last year.`, ["as", "so", "too", "more"], `이번 프로그램은 작년의 두 배에 달하는 ${group}들을 유치했다.`, "배수 표현 twice 뒤에서 수의 동등 비교를 만드는 구문은 as many + 복수 명사 + as다."],
    [`The ${people} now need _____ ${resource} than they did before.`, ["less", "fewer", "few", "many"], `이제 ${group}들에게 필요한 ${supply}의 양은 전보다 적다.`, `than 앞에는 비교급이 필요하다. ${resource}는 양으로 비교하므로 fewer 대신 less를 쓴다.`],
    [`Several ${people}, all of _____ had worked abroad, spoke at the forum.`, ["whom", "who", "them", "which"], `포럼에서 발표한 여러 ${group}들은 모두 해외 근무 경험이 있었다.`, "사람을 받는 전치사 of 뒤의 관계대명사로 whom을 쓴다. them을 쓰려면 두 절을 이을 접속사가 필요하다."],
    [`So _____ ${people} applied that we had to add another session.`, ["many", "much", "little", "every"], `${group}들의 신청이 너무 많아서 한 차례 더 진행해야 했다.`, `so many + ${people}는 많은 수를 나타내고 that절이 그 결과를 설명한다. much는 양을 나타낸다.`],
    [`A representative of the ${people} _____ requested an extension.`, ["has", "have", "to have", "had been"], `${group} 대표가 기한 연장을 요청했다.`, "단수 명사 representative가 주어의 중심이다. 요청을 한 주체이므로 능동의 현재완료 has requested를 고른다."],
    [`The number of ${people} attending this festival _____ doubled since last spring.`, ["has", "have", "were", "having"], `지난봄 이후 이 축제에 참가하는 ${group}의 수가 두 배가 됐다.`, "주어는  인원수를 나타내는 The number다. since가 이끄는 기간에는 현재완료 has doubled가 적절하다."],
    [`There is very _____ ${resource} available to the ${people} this week.`, ["little", "few", "many", "several"], `이번 주에 ${group}들에게 주어진 ${supply}의 양은 매우 적다.`, `셀 수 없는 명사 ${resource}의 부족함은 little로 표현한다. very few 뒤에는 복수 명사가 필요하다.`],
    [`The ${people} were divided into two groups. One met in person and _____ met online.`, ["the other", "other", "others", "each other"], `${group}들은 두 집단으로 나뉘었다. 한 집단은 대면으로, 나머지 한 집단은 온라인으로 만났다.`, "정해진 둘 중 하나는 one, 남은 하나는 the other로 가리킨다. others는 불특정한 여럿이다."],
    [`The team invited a dozen ${people}, but only half of them _____ present yesterday.`, ["were", "was", "are", "have been"], `팀이 ${group} 열두 명을 초대했지만 어제 절반만 참석했다.`, "half of는 뒤의 대상에 맞춰 수가 결정된다. 열두 명의 절반은 복수이고 yesterday는 과거이므로 were다."],
    [`A number of ${people} _____ expressed interest in the exchange program.`, ["have", "has", "having", "is"], `여러 ${group}들이 교류 프로그램에 관심을 보였다.`, "A number of는 ‘여러’라는 뜻으로 복수 명사를 수식한다. 인원수 자체를 가리키는 The number of와 구별한다."],
    [`Neither of the two ${people} has submitted _____ application yet.`, ["an", "a", "many", "these"], `${group} 두 명 모두 아직 신청서를 제출하지 않았다.`, "application은 단수 가산명사이고 첫소리가 모음이다. 단수 부정관사 an을 쓴다."],
  ];
}

function questions(i: number): Drill[] {
  const [item, topic, verb, present, past] = [
    ["the workshop", "실습이 시작", "begin", "begins", "began"],
    ["the ferry", "여객선이 출발", "leave", "leaves", "left"],
    ["registration", "접수를 마감", "close", "closes", "closed"],
    ["the museum", "박물관이 개관", "open", "opens", "opened"],
    ["the committee", "위원회가 회의", "meet", "meets", "met"],
    ["the last train", "막차가 도착", "arrive", "arrives", "arrived"],
    ["the hearing", "청문회가 시작", "commence", "commences", "commenced"],
    ["the ceremony", "행사를 종료", "end", "ends", "ended"],
    ["the shuttle", "셔틀버스가 출발", "depart", "departs", "departed"],
    ["the plane", "비행기가 착륙", "land", "lands", "landed"],
    ["the library", "도서관이 재개관", "reopen", "reopens", "reopened"],
    ["the concert", "공연이 시작", "start", "starts", "started"],
    ["the exhibition", "전시회를 종료", "finish", "finishes", "finished"],
    ["the parade", "행진을 재개", "resume", "resumes", "resumed"],
    ["the ship", "배가 입항", "dock", "docks", "docked"],
  ][i];
  const today = item + " " + present;
  const earlier = item + " " + past;
  const [where, place] = [
    ["at the arts center", "문화 센터에서"], ["from the island", "섬에서"],
    ["for the race", "마라톤 참가"], ["in the old town", "구시가지에서"],
    ["at city hall", "시청에서"], ["at Central Station", "중앙역에"],
    ["at the courthouse", "법원에서"], ["in the main hall", "대강당에서"],
    ["from the hotel", "호텔에서"], ["at the regional airport", "지역 공항에"],
    ["on campus", "교내에서"], ["in the park", "공원에서"],
    ["at the gallery", "미술관에서"], ["after the break", "휴식 후"],
    ["at the new terminal", "새 터미널에"],
  ][i];
  return [
    [`Could you tell me when _____ ${where}?`, [today, `does ${item} ${verb}`, item + " " + verb, `does ${item} ${present}`], `${place} ${topic}하는 시각을 알려 주시겠어요?`, `tell의 목적어인 간접의문문에는 평서문 어순을 쓴다. 단수 주어 ${item} 뒤에 ${present}가 온다.`],
    [`When _____ ${item} ${verb} next week?`, ["does", "is", "do", "has"], `다음 주에 ${topic}하는 때는 언제인가?`, `일정을 묻는 직접의문문이다. 단수 주어 앞에 does를 놓고 뒤의 동사는 원형 ${verb}로 쓴다.`],
    [`We will send a reminder an hour before ${item} _____.`, [present, "will " + verb, verb, "would " + verb], `${topic}하기 한 시간 전에 알림을 보내겠다.`, `before가 이끄는 시간 부사절에서는 현재형으로 미래를 나타낸다. 단수 주어에는 ${present}가 맞다.`],
    [`I was asked what time _____ ${where} yesterday.`, [earlier, `did ${item} ${verb}`, item + " " + present, item + " would " + past], `나는 어제 ${place} ${topic}한 시각을 질문받았다.`, "asked 뒤의 의문절은 주어와 동사 순서다. 이미 일어난 일에 대해 묻고 있으므로 과거형을 쓴다."],
    [`Only when ${today} _____ the coordinator announce the next event.`, ["does", "is", "has", "do"], `${topic}해야 비로소 담당자가 다음 행사를 안내한다.`, "Only when으로 시작하는 절이 문두에 있어 주절에서 도치된다. 주절 주어는 the coordinator이고 announce는 원형이므로 does가 맞다."],
    [`Did you notice _____ time ${earlier}?`, ["what", "how", "when", "if"], `${topic}한 시각을 알아차렸나요?`, "시간을 묻는 의문형용사 what이 time을 꾸민다. when은 단독으로 쓸 수 있지만 time 앞에 오지 않는다."],
    [`No one could confirm _____ or not ${item} would ${verb} on time.`, ["whether", "if", "that", "how"], `${topic}하는 시각이 예정대로일지 아무도 확답하지 못했다.`, "바로 뒤의 or not은 whether와 짝을 이룬다. if를 쓰는 경우 or not은 절 뒤로 가야 한다."],
    [`The time at _____ ${today} is printed on the notice.`, ["which", "when", "that", "what"], `${topic}하는 시각이 공지문에 인쇄되어 있다.`, "관계부사 when은 at which로 바꿀 수 있다. 이미 at이 있으므로 그 목적어인 which를 고른다."],
    [`Please call me as soon as ${item} _____ tomorrow.`, [present, verb, "will " + verb, "has " + verb], `내일 ${topic}하는 즉시 전화해 주세요.`, "미래를 가리키는 as soon as절에도 현재형을 쓴다. 주어가 단수인 점도 확인한다."],
    [`The email did not specify _____ ${item} would ${verb} at nine or at ten.`, ["whether", "what", "which", "that if"], `이메일에는 ${topic}하는 시각이 아홉 시인지 열 시인지 명시되지 않았다.`, "at nine과 at ten 중 어느 쪽인지 묻는 선택 의문절을 이끄는 whether가 필요하다."],
    [`What time did ${item} _____ on Monday?`, [verb, past, present, "to " + verb], `월요일에 ${topic}한 시각은 몇 시였나요?`, `과거 시제는 조동사 did가 나타내므로 본동사는 원형 ${verb}를 쓴다.`],
    [`It was at noon _____ ${earlier}.`, ["that", "which", "what", "who"], `${topic}한 때는 바로 정오였다.`, "It was와 that 사이의 at noon이 강조된다. 시간 부사구를 빼도 나머지 절의 성분은 완전하다."],
    [`We were not told _____ ${earlier} so late.`, ["why", "because of", "what", "whose"], `우리는 ${topic}한 시각이 왜 그렇게 늦었는지 듣지 못했다.`, "수동태 were not told 뒤에는 전달받지 못한 내용을 나타내는 의문절이 남는다. 이유를 묻는 why가 알맞다."],
    [`As far as I know, ${item} _____ at exactly six tomorrow.`, [present, verb, "will " + present, "is " + verb], `내가 알기로는 내일 정확히 여섯 시에 ${topic}한다.`, `정해진 일정은 현재형으로 나타낼 수 있다. ${item}에 일치하는 동사 ${present}가 필요하다.`],
    [`Not until the following day _____ we find out exactly when ${earlier}.`, ["did", "had", "were", "have"], `이튿날이 되어서야 우리는 ${topic}한 시각을 정확히 알아냈다.`, "Not until이 문두에 와서 주절이 도치되었다. find가 동사원형이고 과거의 일이므로 did가 앞으로 온다."],
  ];
}

const sections = [
  duties, records, staff, changes, venues,
  causes, comparisons, workshops, quantities, questions,
];

// Keep the order stable: saved answers refer to both a question and a choice index.
// Together with the original lessons each of the four positions occurs 750 times.
const positions = Array.from({ length: 2250 }, (_, i) => (i + 2) % 4);
let seed = 731;
for (let i = positions.length - 1; i > 0; i--) {
  seed = (seed * 48271) % 2147483647;
  const j = seed % (i + 1);
  [positions[i], positions[j]] = [positions[j], positions[i]];
}

export function extraGrammar(day: number) {
  return Array.from({ length: 15 }, (_, index) => {
    const n = (day - 1) * 15 + index;
    const section = n % sections.length;
    const round = Math.floor(n / sections.length);
    const cycle = Math.floor(round / 15);
    // Revisit each context with a different grammatical focus every ten days.
    const context = round % 15;
    const form = (context * 7 + cycle * 4 + section * 2) % 15;
    const [prompt, [correct, ...choices], translation, reason] = sections[section](context)[form];
    const answer = positions[n];
    if (positions[(n + 1) % positions.length] < 2) choices.reverse();
    choices.push(...choices.splice(0, positions[(n + 2) % positions.length] % 3));
    choices.splice(answer, 0, correct);
    return { prompt, choices, answer, translation, reason };
  });
}
