import type { Passage } from "@/lib/practice";
import { single } from "./single";

type Letter = [
  greeting: string, recipient: string, message: string, translation: string,
  options: string[], explanation: string,
];

function courseMail(i: number): Letter[] {
  const [course, title, materials, tool, activity, task] = [
    ["bookbinding", "책 제본", "folding tools", "종이 접기 도구", "sew the pages together", "책장들을 꿰매는"],
    ["watercolor", "수채화", "paintbrushes", "붓", "mix shades of green", "초록색의 여러 색조를 만드는"],
    ["digital photography", "디지털 사진", "tripods", "삼각대", "photograph moving subjects", "움직이는 대상을 촬영하는"],
    ["woodworking", "목공", "hand drills", "수동 드릴", "attach the legs of a stool", "의자 다리를 붙이는"],
    ["urban gardening", "도시 원예", "seed trays", "모종판", "start vegetables from seed", "씨앗부터 채소를 키우는"],
    ["calligraphy", "서예", "ink stones", "벼루", "control the width of a stroke", "획의 굵기를 조절하는"],
    ["bread making", "제빵", "kitchen scales", "주방 저울", "prepare the dough", "반죽을 준비하는"],
    ["pottery", "도예", "carving tools", "조각 도구", "decorate a clay bowl", "점토 그릇을 꾸미는"],
    ["leatherwork", "가죽 공예", "hole punches", "천공기", "assemble a coin purse", "동전 지갑을 만드는"],
    ["embroidery", "자수", "wooden hoops", "나무 수틀", "stitch a floral pattern", "꽃무늬를 수놓는"],
  ][i];
  return [
    [
      "Dear Workshop Coordinator", "강좌 담당자님께",
      `My place in Saturday's ${course} workshop has been confirmed. I am particularly interested in learning how to ${activity}. Your website says that all materials are included, but the confirmation email lists ${materials} among the things participants should bring. Before I spend money on equipment I may not need, could you tell me whether the center provides these items?`,
      `토요일 ${title} 강좌 참가가 확정됐습니다. 특히 ${task} 방법을 배우고 싶습니다. 홈페이지에는 재료가 모두 포함된다고 되어 있는데, 확인 이메일의 준비물에는 ${tool}도 있습니다. 불필요한 지출을 하기 전에 센터에서 해당 물품을 제공하는지 알려 주시겠어요?`,
      [`To check whether ${materials} are supplied`, `To offer to donate ${materials}`, `To confirm a booking for a course in ${course}`, "To request a refund for equipment already purchased"],
      `신청은 이미 확정됐다. 준비물 안내가 서로 달라 ${tool} 제공 여부를 구매 전에 확인하려는 메일이다.`,
    ],
    [
      "Dear Participants", "수강생 여러분께",
      `Our ${course} instructor had planned to show you how to ${activity} in the first hour of tomorrow's class. Unfortunately, our shipment of ${materials} will not arrive until noon. We will therefore start with the discussion originally scheduled for the afternoon and move the demonstration to the final hour. Please arrive at the usual time. There is no need to bring your own equipment.`,
      `강사는 내일 ${title} 수업 첫 시간에 ${task} 방법을 시연할 예정이었습니다. 그런데 ${tool} 배송이 정오에야 완료됩니다. 원래 오후에 예정됐던 토론부터 하고 시범은 마지막 시간으로 옮기겠습니다. 평소 시각에 오시면 됩니다. 개인 장비는 가져오지 않으셔도 됩니다.`,
      [`To announce a change in the order of ${course} activities`, `To ask participants to bring their own ${materials}`, "To delay the start of tomorrow's class until noon", "To cancel an afternoon discussion"],
      `${tool} 배송 지연은 이유이고, 실제 전달 내용은 토론과 시연 순서의 변경이다. 시작 시간은 그대로다.`,
    ],
    [
      "Dear Program Director", "프로그램 책임자님께",
      `I enjoyed your recent introduction to ${course}. The demonstration of how to ${activity} was especially clear, but our group had to share just two sets of ${materials}. Several participants left without trying the technique themselves. Would you consider opening the studio for an hour after each class next term so everyone can practice before going home? I would be happy to help supervise.`,
      `최근 ${title} 입문 수업이 좋았습니다. 특히 ${task} 방법을 명확히 보여 주셨지만, ${tool} 두 세트를 다 같이 써야 해서 몇몇은 직접 해 보지 못하고 돌아갔습니다. 다음 학기에는 다들 연습하고 갈 수 있도록 수업 후 한 시간씩 작업실을 열어 두는 방안을 검토해 주시겠습니까? 감독을 돕겠습니다.`,
      ["To suggest additional practice time after class", `To recommend a different ${course} instructor`, `To report damage to two sets of ${materials}`, "To withdraw from a studio course"],
      `시연 자체에는 만족했다. ${tool} 부족으로 실습하지 못한 사람을 위해 수업 뒤에 작업실을 더 개방하자는 제안이다.`,
    ],
    [
      "Dear Instructor", "강사님께",
      `I run a small ${course} club at the community center. Our members have saved enough to buy ${materials}, but none of us knows how to ${activity}. We saw your demonstration at the craft fair and wondered if you would lead a short session for us next month. We can cover your travel expenses and will arrange the meeting around your schedule.`,
      `저는 주민 센터의 작은 ${title} 동호회를 운영합니다. ${tool} 구입비는 마련했는데 아무도 ${task} 방법을 모릅니다. 공예 박람회에서 시연을 보고 다음 달에 짧은 수업을 맡아 주실 수 있을지 여쭙습니다. 교통비는 지원해 드리고 모임 날짜도 일정에 맞추겠습니다.`,
      [`To invite a guest to teach a technique used in ${course}`, `To raise funds for new ${materials}`, "To apply for a place at a craft fair", "To claim travel expenses for a club meeting"],
      `도구 비용은 이미 모았다. 박람회에서 시연한 강사에게 ${task} 방법을 가르쳐 달라고 초청한다.`,
    ],
    [
      "Dear Media Team", "영상 담당자님께",
      `Thank you for sending the recording of the ${course} lesson. Our students could see the ${materials} clearly, but the sound disappeared just as the instructor began explaining how to ${activity}. I checked the file on three devices with the same result. Could you send another copy with complete audio before our review session on Thursday? A separate sound file would also work.`,
      `${title} 수업 녹화본을 보내 주셔서 감사합니다. ${tool} 모습은 잘 보였지만 강사가 ${task} 방법을 설명하기 시작하자마자 소리가 사라졌습니다. 기기 세 대에서 확인했으나 결과는 같았습니다. 목요일 복습 시간 전에 온전한 음성이 담긴 다른 사본을 보내 주시겠습니까? 음성 파일만 따로 보내 주셔도 됩니다.`,
      [`To obtain the missing audio from the ${course} lesson`, "To offer technical support for a recording session", `To request clearer images of the ${materials}`, "To arrange a live broadcast of a Thursday class"],
      `${tool} 화면에는 문제가 없다. 다른 영상 사본이나 별도 음성 파일로 빠진 설명을 듣고 싶다고 요청한다.`,
    ],
  ];
}


function orderMail(i: number): Letter[] {
  const [items, product, detail, requirement, event, occasion] = [
    ["folding chairs", "접이식 의자", "padded seats", "쿠션이 달린 좌석", "outdoor concert", "야외 음악회"],
    ["water bottles", "물병", "leakproof caps", "물이 새지 않는 뚜껑", "charity run", "자선 달리기 행사"],
    ["display boards", "전시판", "magnetic surfaces", "자석이 붙는 표면", "science fair", "과학 박람회"],
    ["tablecloths", "식탁보", "blue borders", "파란 테두리", "fundraising dinner", "기금 모금 만찬"],
    ["travel bags", "여행 가방", "adjustable straps", "길이를 조절할 수 있는 끈", "choir tour", "합창단 순회공연"],
    ["safety vests", "안전 조끼", "reflective strips", "반사 기능이 있는 띠 모양 장식", "night hike", "야간 산행"],
    ["storage bins", "보관함", "clear lids", "투명한 뚜껑", "book drive", "도서 기부 행사"],
    ["clipboards", "서류 받침판", "pen holders", "펜을 꽂을 수 있는 부분", "wildlife survey", "야생 동물 조사"],
    ["plant pots", "화분", "drainage holes", "물이 빠지는 구멍", "garden show", "정원 전시회"],
    ["aprons", "앞치마", "large front pockets", "앞쪽의 큰 수납 공간", "cooking competition", "요리 대회"],
  ][i];
  return [
    [
      "Dear Sales Team", "영업팀 귀하",
      `We are comparing suppliers for our annual ${event}. Your catalog lists several kinds of ${items}, but only those with ${detail} would meet our needs. Would you send us a written estimate for forty of these, including delivery to the town hall? Our committee meets on Friday to decide which supplier to use. We will place an order after that meeting.`,
      `매년 열리는 ${occasion}에 필요한 물품을 공급할 업체를 비교하고 있습니다. 귀사 목록에 있는 여러 종류의 ${product} 중 ${requirement}이 있는 제품만 저희 용도에 맞습니다. 시청까지의 배송료를 포함해 40개에 대한 견적서를 보내 주시겠습니까? 금요일 위원회에서 업체를 정한 후 주문할 예정입니다.`,
      [`To request a price estimate for ${items}`, "To confirm a delivery time at the town hall", `To place a firm order for forty ${items}`, "To invite a supplier to a committee meeting"],
      `업체 선정과 주문은 금요일 이후의 일이다. 지금은 배송비를 포함한 ${product} 견적을 요청하고 있다.`,
    ],
    [
      "Dear Customer Service Team", "고객 지원팀 귀하",
      `All the boxes for our ${event} reached us yesterday, and the number of ${items} was correct. However, the ones we received lack the ${detail} shown on our order form. I have attached a photograph and a copy of the form. Please arrange to collect these items and send us the version we selected. The original packaging is still intact.`,
      `${occasion}에 쓸 물품이 어제 모두 도착했고 ${product} 수량도 맞았습니다. 하지만 받은 제품에는 주문서에 표시된 ${requirement}이 없습니다. 사진과 주문서 사본을 첨부했습니다. 이 제품을 수거하고 저희가 선택한 종류로 보내 주십시오. 원래 포장도 그대로 있습니다.`,
      [`To have the wrong ${items} exchanged`, "To report that some boxes are missing", "To complain about damaged packaging", `To ask for a full refund on the ${items}`],
      `포장과 수량에는 문제가 없다. ${requirement}이 있는 제품을 주문했는데 다른 사양이 와서 교환을 요구한다.`,
    ],
    [
      "Dear Purchasing Manager", "구매 담당자님께",
      `Thank you for choosing our ${items} with ${detail} for your ${event}. The factory has just informed us that half the order will be ready on Tuesday and the rest a week later. Would you be willing to accept two deliveries instead of one? We would pay the additional shipping fee. We will wait for your reply before sending the first shipment.`,
      `${occasion}용으로 ${requirement}이 있는 저희 ${product} 제품을 선택해 주셔서 감사합니다. 공장에서 방금 주문량의 절반은 화요일에, 나머지는 일주일 뒤에 준비된다고 알려 왔습니다. 한 번에 받는 대신 두 차례에 나누어 받아 주실 수 있을까요? 추가 배송비는 저희가 부담하겠습니다. 답을 주시면 첫 물량을 보내겠습니다.`,
      ["To seek agreement to split a shipment", `To recommend a cheaper model of ${items}`, "To ask the buyer to cover an extra fee", "To announce that production has been canceled"],
      `공장 일정이 갈려 두 차례로 나누어 배송해도 될지 동의를 구한다. 추가 배송비는 ${product} 판매자가 부담한다.`,
    ],
    [
      "Dear Accounts Team", "회계팀 귀하",
      `The ${items} with ${detail} worked well at our ${event}. As agreed, a volunteer picked them up at your warehouse, so no delivery service was used. Yet the invoice I received today includes a charge for shipping. Would you remove that charge and issue a new invoice? I can then send it to our treasurer for payment this week.`,
      `${requirement}이 있는 ${product} 제품은 ${occasion}에서 잘 썼습니다. 약속대로 자원봉사자가 창고에서 직접 찾아와서 배송 서비스를 이용하지 않았습니다. 그런데 오늘 받은 청구서에 배송료가 포함되어 있습니다. 그 비용을 빼고 청구서를 다시 발행해 주시겠습니까? 그러면 이번 주에 대금을 지급하도록 재무 담당자에게 전달하겠습니다.`,
      ["To request a correction to an invoice", `To reserve more ${items} for another event`, "To arrange for pickup at a warehouse", "To confirm that a payment has been made"],
      `${product} 제품을 이미 직접 찾아왔다. 이용하지 않은 배송 서비스 요금을 청구서에서 빼고 재발행해 달라는 요청이다.`,
    ],
    [
      "Dear Community Relations Manager", "지역 협력 담당자님께",
      `The ${items} you donated last year were particularly useful because they had ${detail}. This year's ${event} has attracted twice as many participants. Could your company lend us another twenty of the same kind just for that weekend? We can collect them on Friday and return them on Monday. Our budget covers transport but will not stretch to a purchase.`,
      `지난해 기증해 주신 ${product} 제품은 ${requirement}이 있어 특히 유용했습니다. 올해 ${occasion}에는 참가자가 두 배로 늘었습니다. 그 주말에만 같은 종류로 20개 더 빌려주실 수 있을까요? 금요일에 가져오고 월요일에 돌려드리겠습니다. 운송비는 예산으로 충당할 수 있으나 구입비까지는 어렵습니다.`,
      [`To ask for a temporary loan of ${items}`, "To offer to cover the cost of a purchase", "To thank a company for paying transport costs", `To request a permanent donation of twenty more ${items}`],
      `작년에는 기증을 받았지만 이번에는 월요일에 돌려주겠다고 했다. 주말에 쓸 ${product} 대여가 목적이다.`,
    ],
  ];
}


function communityMail(i: number): Letter[] {
  const [place, site, activity, purpose, objects, supplies] = [
    ["community garden", "공동 텃밭", "grow vegetables", "채소를 기르는", "watering cans", "물뿌리개"],
    ["repair center", "수리 센터", "fix household appliances", "가전제품을 수리하는", "tool kits", "공구 세트"],
    ["music room", "음악실", "rehearse in small groups", "소규모로 합주하는", "music stands", "악보대"],
    ["art studio", "미술실", "paint portraits", "초상화를 그리는", "easels", "이젤"],
    ["neighborhood kitchen", "마을 부엌", "cook for older residents", "어르신들을 위해 요리하는", "mixing bowls", "조리용 그릇"],
    ["sports center", "체육관", "play badminton", "배드민턴을 치는", "rackets", "라켓"],
    ["language lab", "어학실", "practice pronunciation", "발음을 연습하는", "headsets", "헤드셋"],
    ["dance hall", "무용실", "learn traditional dances", "전통춤을 배우는", "portable speakers", "휴대용 스피커"],
    ["media center", "미디어 센터", "record interviews", "인터뷰를 녹음하는", "microphones", "마이크"],
    ["sewing room", "재봉실", "make clothes", "옷을 만드는", "sewing machines", "재봉틀"],
  ][i];
  return [
    [
      "Dear Members", "회원 여러분께",
      `When the ${place} opened, we expected only a few residents to come and ${activity}. Demand has grown so much that we often run out of ${objects} before noon. From next week, members will need to reserve equipment online before visiting. Each reservation will last two hours. You may still enter without a booking if you bring your own equipment.`,
      `${site} 개장 당시에는 ${purpose} 주민이 몇 분 안 될 줄 알았습니다. 수요가 크게 늘어 정오 전부터 ${supplies} 재고가 바닥나곤 합니다. 다음 주부터는 방문 전에 온라인으로 장비를 예약해야 합니다. 이용 시간은 한 번에 두 시간입니다. 개인 장비를 가져오시면 계속 예약 없이 입장할 수 있습니다.`,
      [`To announce a booking rule for ${objects}`, `To restrict all entry to the ${place} to members with bookings`, "To reduce afternoon opening hours", "To recruit residents to manage online bookings"],
      `${supplies} 등 공용 장비를 쓰려면 미리 예약해야 한다. 개인 장비를 가져오면 예약 없이 입장할 수 있다.`,
    ],
    [
      "Dear Volunteer Team", "자원봉사자 여러분께",
      `Saturday will be the first time we invite local families to the ${place} to ${activity}. We have enough ${objects}, and all the teaching positions are filled. What we still need is someone to greet families and check names against the registration list. If you can spend an hour at the entrance that morning, please reply with the time you prefer.`,
      `토요일에는 처음으로 지역 가족들을 ${site}에 초대해 ${purpose} 시간을 갖습니다. ${supplies} 수량도 충분하고 강사도 다 구했습니다. 아직 필요한 사람은 가족들을 맞이하고 등록 명단과 이름을 대조할 분입니다. 그날 오전 입구에서 한 시간 봉사할 수 있다면 원하는 시각을 적어 답장해 주세요.`,
      [`To find volunteers for the entrance desk at the ${place}`, "To ask families to register for a class", `To collect spare ${objects} for a family event`, "To fill teaching vacancies for Saturday"],
      `강사와 ${supplies} 모두 확보했다. 입구에서 가족을 맞이하고 명단을 확인할 사람을 찾는다는 대목이 핵심이다.`,
    ],
    [
      "Dear Facilities Manager", "시설 관리자님께",
      `Several of us visit the ${place} after work to ${activity}. While the lights inside are excellent, the path from the bus stop is completely dark. Last night a member helping us move the ${objects} nearly fell on the steps. Could you install a light above the steps before the evening program starts again? The existing lamp by the gate does not reach that far.`,
      `저희 몇 사람은 ${purpose} 활동을 하러 퇴근 후 ${site}에 갑니다. 시설 내 조명은 훌륭하지만 버스 정류장에서 오는 길은 아주 어둡습니다. 어젯밤에는 ${supplies} 운반을 돕던 회원이 계단에서 넘어질 뻔했습니다. 저녁 프로그램을 재개하기 전에 계단 위에 조명을 설치해 주시겠습니까? 문 옆의 기존 조명은 그곳까지 닿지 않습니다.`,
      [`To request better lighting on the way to the ${place}`, "To report an injury during a class", "To object to the evening program", "To suggest moving the bus stop closer to the gate"],
      `회원이 넘어질 뻔한 일은 접근로의 위험을 보여 주는 사례다. ${site} 근처 계단을 비출 조명 설치를 요청한다.`,
    ],
    [
      "Dear Local History Editor", "지역사 자료 담당 편집자님께",
      `Your article about the ${place} says residents had no opportunity to ${activity} there until the city donated ${objects} last spring. In fact, we met every week for two years before that donation, using equipment from home. I have enclosed a dated group photograph from one of those meetings. Please correct the starting date in the online edition so that the early members' work is recognized.`,
      `${site} 관련 기사에는 지난봄 시에서 ${supplies} 지원을 하기 전까지 주민들에게 그곳에서 ${purpose} 기회가 없었다고 쓰여 있습니다. 사실 그전에도 2년간 각자 집에서 도구를 가져와 매주 모였습니다. 그 모임에서 찍은 날짜가 표시된 단체 사진을 첨부했습니다. 초기 회원의 노력이 인정받도록 온라인판에서 활동 시작 시점을 바로잡아 주십시오.`,
      [`To correct a claim about when activities at the ${place} began`, "To ask for a photograph to be removed", `To persuade the city to donate more ${objects}`, "To invite a reporter to a weekly meeting"],
      `시의 ${supplies} 지원보다 모임이 먼저 시작됐다는 증거로 사진을 보냈다. 기사의 시작 시점 정정이 목적이다.`,
    ],
    [
      "Dear Program Participants", "프로그램 참가자 여러분께",
      `We have received many encouraging comments from people who come to the ${place} to ${activity}. Before we decide whether to buy more ${objects} or extend our opening hours, we would like to hear from those who rarely attend as well. Please complete the short survey linked below, even if you came only once. Your answers will guide next year's spending.`,
      `${purpose} 활동을 하러 ${site}에 오시는 분들께 좋은 의견을 많이 받았습니다. ${supplies} 추가 구매와 운영 시간 연장 중 하나를 정하기 전에 자주 오지 않는 분들 말씀도 듣고 싶습니다. 한 번만 방문하셨더라도 아래 링크의 간단한 설문에 응답해 주세요. 답변은 내년도 예산을 정하는 데 활용됩니다.`,
      [`To gather feedback on spending priorities at the ${place}`, "To announce extended opening hours", `To confirm a decision to buy more ${objects}`, "To require regular attendance in a program"],
      `운영 시간이나 ${supplies} 구매에 관한 결정은 아직 내려지지 않았다. 예산 계획을 세우기 위해 설문 참여를 부탁한다.`,
    ],
  ];
}


export function mailReading(batch: number): Passage {
  const n = batch - 1;
  const kind = n % 3;
  const topic = Math.floor(n / 3) % 10;
  const variant = (Math.floor(n / 30) + topic * 3 + kind) % 5;
  const [greeting, to, message, translation, options, explanation] =
    [courseMail, orderMail, communityMail][kind](topic)[variant];
  const sender = [
    "Irene Park", "Kyle Young", "Robin Ford", "Owen Bell", "Mina Jones",
    "Terry Ross", "June Hill", "Leah Kim", "Mark Gray", "Daniel Han",
  ][(n + variant) % 10];
  return single(
    n, "목적", "다음 이메일을 보낸 목적으로 가장 적절한 것은?",
    `${greeting},\n\n${message}\n\nBest regards,\n${sender}`,
    `${to}\n\n${translation}\n\n${sender} 드림`,
    options, explanation,
  );
}
