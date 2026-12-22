// Each reading combines a situation, a development and a conclusion.
// Keep the ordering stable: the practice profile stores answers by DAY and position.
type Opening = [subject: string, text: string, translation: string, title: string, trap: string];
type Detail = [
  text: string, translation: string, inference: string, trap: string, phrase: string, meaning: string, nearMiss: string, otherSense: string,
];

type Series = {
  openings: Opening[];
  developments: Detail[];
  endings: Detail[];
  middlePrompt: string;
  finalPrompt: string;
};

const invitation: Series = {
  middlePrompt: "행사 안내문에서 참가 신청에 관해 알 수 있는 것은?",
  finalPrompt: "행사 진행이나 후속 안내에 관해 옳은 것은?",
  openings: [
    [
      "시립박물관", "Why do some objects survive burial while others crumble? At the city museum this Saturday, try sorting replicas by material and predicting what would remain after a century underground.",
      "어떤 물건은 땅속에서도 보존되는데 어떤 물건은 부서지는 이유가 무엇일까? 이번 토요일 시립박물관에서 복제품을 재질별로 분류하고 한 세기 동안 묻혀 있으면 무엇이 남을지 예측해 보세요.",
      "What the Soil Leaves Behind", "A Guide to Donating Family Heirlooms",
    ],
    [
      "도시농업센터", "The urban farming center invites apartment residents to draw a sun map of their balconies. Bring a rough floor plan and discover where herbs might thrive without extra lighting.",
      "도시농업센터에서 아파트 주민을 대상으로 발코니의 일조량 지도를 그리는 시간을 엽니다. 간단한 평면도를 가져와 별도 조명 없이 허브가 잘 자랄 자리를 찾아보세요.",
      "Let Sunlight Guide Your Balcony Garden", "Buying the Right Lights for a Greenhouse",
    ],
    [
      "공공도서관", "A library card can open a door to the past. Join our librarians for a hands-on session using old city directories to trace the businesses that once occupied your street.",
      "도서관 회원증으로 과거의 문을 열 수 있습니다. 사서들과 함께 옛 도시 명부를 활용해 우리 거리에 어떤 가게들이 있었는지 추적하는 실습에 참여하세요.",
      "Business History on Your Own Block", "How to Advertise in the Next City Directory",
    ],
    [
      "시청 디자인실", "Can everyone find the exit in a crowded building? The municipal design office is hosting a workshop on testing public signs with people who speak different languages.",
      "사람이 붐비는 건물에서도 누구나 출구를 찾을 수 있을까요? 시청 디자인실은 서로 다른 언어를 쓰는 이용자들과 공공 표지판을 시험하는 워크숍을 엽니다.",
      "Designing Signs That Cross Language Barriers", "Choosing the Best Language for Official Speeches",
    ],
    [
      "생활목공실", "A loose chair leg need not send a chair to the dump. At our community woodshop, a carpenter will show you how to examine a joint before choosing a repair.",
      "의자 다리가 흔들린다고 의자를 버릴 필요는 없습니다. 생활목공실에서 목수가 수리 방법을 정하기 전에 연결 부위를 살펴보는 법을 알려 드립니다.",
      "Give a Wobbly Chair Another Chance", "How to Dispose of Furniture for Free",
    ],
    [
      "지역방송국", "Local radio is looking for new voices. During a practice session at our studio, learn how to turn a lengthy public announcement into a clear thirty-second message.",
      "지역방송국에서 새로운 목소리를 찾고 있습니다. 스튜디오에서 진행하는 실습을 통해 긴 공지문을 명확한 30초짜리 메시지로 바꾸는 요령을 배워 보세요.",
      "Making Every Second Count on the Air", "Choosing Background Music for a Radio Drama",
    ],
    [
      "수도사업소", "Our water department will lead a short class on reading household bills. Compare two sample statements to see how a slow leak can hide behind a seasonal rise in consumption.",
      "수도사업소에서 가정용 수도 요금 고지서를 읽는 짧은 강좌를 엽니다. 고지서 견본 두 장을 비교해 계절적 사용량 증가에 가려진 미세한 누수를 찾아보세요.",
      "Spot a Hidden Leak on Your Water Bill", "Applying for a Seasonal Discount on Water",
    ],
    [
      "수어교육원", "A name is often the first thing people exchange. At our sign language center, deaf instructors will introduce the hand shapes you need to spell names and greet visitors.",
      "사람들은 처음 만날 때 이름부터 주고받곤 합니다. 수어교육원에서 농인 강사들이 이름을 손으로 표현하고 방문객과 인사할 때 필요한 손 모양을 소개합니다.",
      "Your First Greeting in Sign Language", "A Licensing Exam for Professional Interpreters",
    ],
    [
      "환경교육관", "What happens to a carton after it leaves your kitchen? Follow a model sorting line at the environmental education hall and find out why a single food stain can matter.",
      "종이 팩은 부엌에서 나온 뒤 어떻게 될까요? 환경교육관의 모형 선별 공정을 따라가며 음식물 얼룩 하나도 왜 중요한지 알아보세요.",
      "Inside the Sorting Line for Used Cartons", "New Packaging Designs to Keep Food Fresh",
    ],
    [
      "청소년극장", "The youth theater invites students to create the sound of a storm without using a recording. Work with a stage technician to turn everyday objects into wind, rain and thunder.",
      "청소년극장에서 녹음 파일을 쓰지 않고 폭풍 소리를 낼 학생들을 초대합니다. 무대 기술자와 함께 일상용품으로 바람과 비, 천둥 소리를 만들어 보세요.",
      "A Storm Made by Hand for the Stage", "Recording the Weather for the Evening News",
    ],
    [
      "고용지원실", "Returning to work after a long break? In a small group at the employment office, practice describing unpaid community work in terms that will make sense to a potential employer.",
      "오랜 공백 끝에 일터로 복귀하시나요? 고용지원실 소그룹에서 보수 없이 했던 지역 봉사 활동을 고용주가 이해할 수 있는 말로 설명하는 연습을 해 보세요.",
      "Turning Volunteer Experience into Job Skills", "Finding Paid Work at a Volunteer Center",
    ],
    [
      "철도문화관", "Our railway center is offering a timetable challenge. Using maps from two different decades, try planning the same journey twice and see how a new bridge changed connections.",
      "철도문화관에서 시간표를 활용한 과제를 마련했습니다. 서로 다른 두 시대의 지도로 같은 여행을 두 번 계획하며 새 다리가 환승 경로를 어떻게 바꾸었는지 살펴보세요.",
      "One Journey, Two Eras of Rail Travel", "A Competition to Name a Railway Bridge",
    ],
    [
      "천문관", "You do not need a telescope to follow the moon. At the planetarium, build a paper wheel that predicts when the moon will be visible from your neighborhood.",
      "달을 관찰하는 데 망원경이 꼭 필요하지는 않습니다. 천문관에서 우리 동네에서 달이 보일 때를 예측하는 종이 회전판을 만들어 보세요.",
      "Predict Moon Visibility with a Paper Wheel", "Selecting a Telescope for Night Photography",
    ],
    [
      "소비자상담실", "Two packages may cost the same and still offer very different value. Our consumer office will teach shoppers to compare unit prices even when labels use different measures.",
      "가격이 같은 두 포장 상품도 가격 대비 가치는 크게 다를 수 있습니다. 소비자상담실에서 표시 단위가 다를 때도 단위 가격을 비교하는 방법을 알려 드립니다.",
      "Looking Beyond the Price on the Package", "Where to Find Coupons for Local Stores",
    ],
    [
      "시립미술관", "Have you ever wondered how a frame changes the way we see a painting? Join a curator at the city gallery and experiment with several borders around the same print.",
      "액자가 그림을 바라보는 방식에 어떤 영향을 주는지 궁금했나요? 시립미술관에서 학예사와 함께 같은 판화에 여러 가지 테두리를 대 보는 실험에 참여하세요.",
      "One Picture Seen Through Different Frames", "A Sale of Prints to Support New Artists",
    ],
  ],
  developments: [
    [
      "Seats will be allocated by drawing names on Friday. Sending several forms will not improve your chances, since we enter each applicant only once.",
      "좌석은 금요일에 추첨으로 배정합니다. 신청자마다 한 번만 추첨 명단에 올리므로 신청서를 여러 번 보내도 당첨 확률은 높아지지 않습니다.",
      "기간 내에 한 번만 신청해도 여러 번 신청한 사람과 당첨 확률이 같다.", "신청서를 보낼 때마다 추첨 기회가 추가된다.", "allocated", "배정되는", "회수되는", "배정이 취소되는",
    ],
    [
      "If you plan to bring a friend, book two places under a single name. Separate bookings may put you in different groups even if you arrive together.",
      "친구와 함께 오려면 한 사람의 이름으로 두 자리를 예약하세요. 따로 예약하면 함께 도착해도 다른 조에 배정될 수 있습니다.",
      "친구와 같은 조를 원하면 한 명이 두 자리 모두 예약하는 편이 낫다.", "각자 예약해도 함께 입장하면 반드시 같은 조가 된다.", "separate bookings", "개별 예약", "단체 예약", "예약 취소",
    ],
    [
      "A few places have been set aside for people without internet access. To claim one, visit the front desk in person before online registration closes.",
      "인터넷을 이용할 수 없는 분을 위해 몇 자리를 따로 마련했습니다. 온라인 접수가 마감되기 전에 안내 데스크를 직접 방문해 신청하세요.",
      "인터넷 사용이 어려운 사람도 온라인 접수 기간 중에 현장에서 신청해야 한다.", "온라인 신청이 끝나야 방문 신청이 시작된다.", "set aside", "따로 확보된", "배정이 취소된", "이미 사용된",
    ],
    [
      "You may join the waiting list by phone. A place is yours only after you reply to our offer, which expires two hours after we send it.",
      "전화로 대기 명단에 이름을 올릴 수 있습니다. 저희가 보낸 제안에 응답해야 좌석이 확정되며, 발송 두 시간 뒤에는 제안이 만료됩니다.",
      "대기자는 자리가 났다는 제안을 받고 정해진 시간 안에 회신해야 한다.", "결원 안내를 받은 대기자는 회신 없이도 참가가 확정된다.", "expires", "효력이 끝난다", "적용되기 시작한다", "기간이 늘어난다",
    ],
    [
      "Please indicate on the form whether you require a large-print guide. We can prepare one at no charge if notified at least three days in advance.",
      "신청서에 큰 글자 안내서가 필요한지 표시해 주세요. 최소 사흘 전에 알려 주시면 무료로 준비할 수 있습니다.",
      "큰 글자 안내서를 무료로 받으려면 최소 사흘 전에 미리 요청해야 한다.", "큰 글자 안내서는 행사 당일 추가 요금을 내고 신청한다.", "at no charge", "무료로", "추가 금액을 내고", "할부로",
    ],
    [
      "We welcome beginners. Instead of requiring proof of prior training, we ask you to submit one question so that the instructor can adapt the session to your interests.",
      "초보자를 환영합니다. 이전 교육 증명서 대신 질문 하나를 제출해 주시면 강사가 여러분의 관심사에 맞게 수업을 조정할 수 있습니다.",
      "신청자가 낸 질문은 강사가 수업 내용을 조절하는 자료가 된다.", "사전 교육 이수 증명서를 제출한 사람만 신청할 수 있다.", "adapt the session", "수업을 조정하다", "수업에 적응하다", "수업을 평가하다",
    ],
    [
      "Admission is free, but a small deposit secures your booking. We will return it when you check in or if you cancel before noon on the preceding day.",
      "참가비는 없지만 예약을 확정하려면 소액의 보증금을 내야 합니다. 현장에서 출석을 확인하거나 전날 정오 전에 취소하면 돌려드립니다.",
      "행사 전날 오전에 예약을 취소하면 보증금을 돌려받을 수 있다.", "참가 여부에 관계없이 보증금은 돌려주지 않는다.", "preceding day", "전날", "다음 날", "당일",
    ],
    [
      "Online applicants receive a code rather than a ticket. Write it down if you wish, as we accept handwritten codes as readily as those displayed on a phone.",
      "온라인 신청자에게는 표 대신 코드가 발급됩니다. 휴대전화 화면에 표시된 코드와 손으로 적은 코드를 똑같이 인정하므로 원하면 적어 오셔도 됩니다.",
      "신청 후 코드를 적어 두면 휴대전화 없이도 입장할 수 있다.", "온라인 신청자는 반드시 휴대전화로 발급 화면을 보여 줘야 한다.", "handwritten codes", "손으로 적은 코드", "화면에 표시한 코드", "자동 생성된 안내문",
    ],
    [
      "We ask each participant to confirm attendance twice. The first message acknowledges your application, while the second, sent the day before the event, checks whether you can still come.",
      "참가자는 두 차례 참석 여부를 확인해 주시기 바랍니다. 첫 메시지는 신청 접수를 알리고, 행사 전날 보내는 두 번째 메시지는 여전히 참석할 수 있는지 확인합니다.",
      "신청 접수 연락에 답한 뒤에도 행사 전날 참석 여부를 다시 알려야 한다.", "첫 메시지에 답하면 이후에는 참석 의사를 확인할 필요가 없다.", "acknowledges", "접수했음을 알린다", "철회한다", "거절한다",
    ],
    [
      "Half the seats go to first-time visitors until Wednesday. Any that remain unclaimed on Thursday morning will be released to everyone, including people who have attended before.",
      "수요일까지는 좌석의 절반을 첫 방문자에게 배정합니다. 목요일 아침까지 신청이 없는 자리는 이전 참가자를 포함한 모든 사람에게 개방합니다.",
      "이전 참가자도 목요일 아침에 남아 있는 신규 방문자용 자리를 신청할 수 있다.", "첫 방문자용 좌석은 끝까지 기존 참가자에게 개방하지 않는다.", "unclaimed", "아직 신청자가 없는", "승인이 끝난", "비용을 납부하지 않은",
    ],
  ],
  endings: [
    [
      "After the session, leave your name only if you want a printed summary. We will post a digital copy that anyone can download without signing in.",
      "행사가 끝난 뒤 인쇄된 요약본을 원하는 경우에만 이름을 남겨 주세요. 누구나 로그인 없이 내려받을 수 있는 전자 파일도 게시합니다.",
      "온라인 요약본은 이름을 남기지 않아도 받을 수 있다.", "요약본은 이름을 제출한 사람만 열람할 수 있다.", "printed summary", "인쇄된 요약본", "인쇄 신청서", "제출용 원고",
    ],
    [
      "A voluntary survey follows the class. Its final page offers a link to further reading, and you may skip every question to go straight to that link.",
      "수업 후 자율 설문이 이어집니다. 마지막 페이지에 추가 읽기 자료 링크가 있으며, 질문을 모두 건너뛰고 바로 그 링크로 가도 됩니다.",
      "설문에 응답하지 않아도 마지막 페이지의 자료에 접근할 수 있다.", "추가 자료를 보려면 설문 문항에 모두 응답해야 한다.", "further reading", "추가 읽기 자료", "설문 작성 요령", "보충 과제",
    ],
    [
      "Anyone seeking a certificate must complete a short task at home within a week. Simply attending the session does not qualify you for the certificate.",
      "수료증을 받으려면 일주일 이내에 집에서 간단한 과제를 마쳐야 합니다. 행사에 참석하는 것만으로는 수료증을 받을 자격이 생기지 않습니다.",
      "수료증이 필요하면 참석 외에 별도의 과제도 마쳐야 한다.", "수료증은 출석을 확인하는 즉시 자동 발급된다.", "qualify you for", "자격을 부여하다", "책임을 면제하다", "자격을 박탈하다",
    ],
    [
      "Before leaving, return the borrowed headsets to the instructor. Please keep the paper notes, which contain a list of places to continue exploring the topic.",
      "나가기 전에 대여한 헤드셋을 강사에게 반납하세요. 주제를 더 탐구할 만한 장소 목록이 담긴 유인물은 가져가셔도 됩니다.",
      "유인물은 가져가고 빌린 헤드셋만 반납하면 된다.", "유인물과 헤드셋을 모두 강사에게 돌려줘야 한다.", "borrowed headsets", "대여한 헤드셋", "기증한 헤드셋", "직접 구입한 헤드셋",
    ],
    [
      "We will record the demonstration but stop the camera before the discussion. This allows you to raise concerns without having your remarks appear in the video.",
      "시범은 녹화하지만 토론이 시작되기 전에 카메라를 끕니다. 따라서 발언이 영상에 남는 것을 걱정하지 않고 우려 사항을 제기할 수 있습니다.",
      "시범 후 토론 때 한 발언은 녹화 영상에 포함되지 않는다.", "시범은 녹화하지 않고 참가자 토론만 촬영한다.", "raise concerns", "우려 사항을 제기하다", "관심을 끌다", "비용을 청구하다",
    ],
    [
      "At the end, collect a voucher for a second visit. It is transferable, so you can give it to a neighbor rather than use it yourself.",
      "마지막에 재방문 이용권을 받아 가세요. 양도가 가능해 직접 쓰는 대신 이웃에게 줄 수도 있습니다.",
      "마친 뒤 받은 이용권으로 이웃이 대신 방문할 수도 있다.", "재방문 이용권은 최초 참가자 본인만 쓸 수 있다.", "transferable", "양도할 수 있는", "환불할 수 있는", "갱신할 수 있는",
    ],
    [
      "The instructor will stay for individual consultations after the group finishes. Put your name on the board as you leave the room to reserve a turn.",
      "단체 활동이 끝난 뒤 강사가 남아 개별 상담을 합니다. 방을 나가면서 게시판에 이름을 적어 상담 차례를 예약하세요.",
      "단체 활동을 마치고 개별 상담을 원하면 게시판에 이름을 적는다.", "개별 상담은 단체 활동이 시작되기 전에만 가능하다.", "reserve a turn", "자기 차례를 예약하다", "순서를 바꾸다", "순번을 양보하다",
    ],
    [
      "We invite you to share what you learned in our newsletter. We will edit submissions for length but ask for your approval before publishing any changes.",
      "소식지에 배운 내용을 나누어 주세요. 보내 주신 글은 분량에 맞게 편집하되, 수정한 글을 싣기 전에 필자의 승인을 받습니다.",
      "소식지 편집자는 글을 줄여도 게재 전에 작성자의 동의를 구한다.", "편집자가 분량만 줄였다면 작성자의 확인 없이 게재할 수 있다.", "submissions", "투고한 원고", "교정 사항", "게재 비용",
    ],
    [
      "Within two days, we will send a photograph of the group to those who request it. The photograph is for personal use and must stay off social media.",
      "요청하신 분에게 이틀 안에 단체 사진을 보냅니다. 사진은 개인 소장용이며 소셜 미디어에 게시할 수 없습니다.",
      "단체 사진을 받더라도 소셜 미디어에는 올릴 수 없다.", "사진을 받은 사람은 자유롭게 온라인에 게시해도 된다.", "for personal use", "개인 소장용으로", "공개 배포용으로", "업무용으로",
    ],
    [
      "A follow-up meeting will take place online next month. Registration for that meeting opens after this session ends, and we will give those present the first opportunity to apply.",
      "다음 달에 온라인 후속 모임을 엽니다. 이번 행사가 끝난 뒤 후속 모임 접수를 시작하며 이번 참석자에게 먼저 신청할 기회를 드립니다.",
      "이번 행사에 참석하면 후속 모임 신청에서 우선권을 얻는다.", "이번 행사 참석자는 별도 신청 없이 후속 모임에 자동 등록된다.", "follow-up meeting", "후속 모임", "사전 설명회", "온라인 신청 기간",
    ],
  ],
};

const correspondence: Series = {
  middlePrompt: "담당자가 신청 단체에 요청한 내용을 바르게 이해한 것은?",
  finalPrompt: "편지에 나온 심사 절차에 관해 옳은 것은?",
  openings: [
    [
      "자전거 수리대", "Dear Cycling Club, your proposal for a repair stand at the station caught our attention. In particular, we welcome the idea of attaching the tools to cables so that anyone can use them.",
      "자전거 동호회 여러분, 역에 수리대를 설치하자는 제안에 관심이 갑니다. 특히 공구를 케이블에 달아 누구나 쓸 수 있게 하자는 아이디어가 좋습니다.",
      "A Repair Station for Riders on the Move", "Hiring a Full-Time Mechanic for Club Members",
    ],
    [
      "수목 이름표", "Thank you for suggesting that we label the oldest trees in the park. Your plan to include childhood memories from older residents would give the trail a personal touch.",
      "공원의 오래된 나무에 이름표를 달자고 제안해 주셔서 감사합니다. 어르신들의 어린 시절 추억을 넣겠다는 계획은 산책길에 사람 사는 이야기를 더해 줄 것입니다.",
      "The Stories Behind Our Oldest Trees", "Planting New Trees to Replace Aging Ones",
    ],
    [
      "낭독 자료", "We enjoyed listening to your sample recordings of local news. The project could help residents with poor eyesight follow council debates without having to read pages of small print.",
      "지역 뉴스를 녹음한 견본을 잘 들었습니다. 이 사업을 통해 시력이 약한 주민들은 작은 활자로 된 여러 쪽의 문서를 읽지 않고도 의회 토론을 따라갈 수 있겠습니다.",
      "Bringing Council Debates to Listeners", "Printing the Council Minutes in Larger Type",
    ],
    [
      "빈 점포", "Dear Merchants Association, we have considered your application to turn empty shop windows into temporary galleries. Featuring work by students would give families a reason to visit the old market.",
      "상인회 여러분, 빈 점포의 진열창을 임시 전시 공간으로 쓰자는 신청서를 검토했습니다. 학생 작품을 전시하면 가족들이 옛 시장을 찾을 이유가 생길 것입니다.",
      "Student Art in Vacant Storefronts", "Clearing the Market to Build a New School",
    ],
    [
      "이웃 간 통역", "Your plan to match bilingual volunteers with families attending school conferences addresses a gap in existing services. The district currently provides interpreters only for meetings held during office hours.",
      "학교 상담에 참여하는 가정과 두 언어를 구사하는 자원봉사자를 연결하는 계획은 기존 서비스의 빈틈을 메울 수 있습니다. 교육구는 현재 근무 시간에 열리는 회의에만 통역사를 지원합니다.",
      "Language Support Beyond the School Day", "Replacing All School Interpreters with Software",
    ],
    [
      "이동식 그늘막", "We received the sketches of the portable shelters your group hopes to lend to outdoor vendors. A design that one person can put up would be especially useful at small markets.",
      "야외 상인들에게 대여하려는 이동식 그늘막의 스케치를 받았습니다. 한 사람이 설치할 수 있는 디자인이라면 특히 작은 장터에서 유용하겠습니다.",
      "Shade That Moves with the Market", "An Indoor Market with Permanent Stalls",
    ],
    [
      "하천 관찰", "Thank you for applying to install measuring posts along the creek. Allowing walkers to report water levels from fixed points could fill the gaps between official inspections.",
      "개울을 따라 수위 측정 기둥을 설치하겠다는 신청에 감사드립니다. 산책하는 사람들이 고정 지점에서 수위를 보고하면 공식 점검 사이의 공백을 메우는 데 도움이 되겠습니다.",
      "A Role for Walkers in Monitoring the Creek", "Closing the Riverside Path for Inspections",
    ],
    [
      "공동 냉장고", "Your request for a shared refrigerator near the community kitchen raises an important point. A place to store unopened ingredients would help volunteers avoid buying supplies they already have.",
      "마을 부엌 근처에 공동 냉장고를 설치해 달라는 요청은 중요한 점을 짚었습니다. 개봉하지 않은 재료를 보관할 곳이 있으면 자원봉사자들이 이미 있는 물품을 다시 사는 일을 줄일 수 있겠습니다.",
      "Making Existing Food Supplies Easier to Share", "Selling Meals to Pay for a New Kitchen",
    ],
    [
      "감각 지도", "Dear Parents Council, your proposed map of quiet routes through the festival grounds is promising. Marking the times when loud performances start could also help visitors plan a comfortable trip.",
      "학부모회 여러분, 축제장 안의 조용한 길을 표시한 지도 제안이 좋습니다. 소리가 큰 공연의 시작 시각도 표시하면 방문객들이 편안한 관람 일정을 짜는 데 도움이 될 수 있습니다.",
      "Planning a Quieter Visit to the Festival", "Moving All Performances Outside the Festival Grounds",
    ],
    [
      "섬 기념사진", "We appreciate your offer to scan family photographs from the island before the colors fade. Returning the originals to their owners is a particularly welcome feature of your proposal.",
      "섬 주민들의 가족사진이 빛바래기 전에 스캔하겠다는 제안에 감사드립니다. 원본을 소유자에게 돌려준다는 점이 특히 마음에 듭니다.",
      "Saving Island Memories Without Keeping the Originals", "Collecting Original Photographs for Permanent Display",
    ],
    [
      "반려동물 임시 돌봄", "Your application describes a problem often overlooked when people enter the hospital unexpectedly. A network of temporary homes for their pets could remove one source of worry.",
      "여러분의 신청서는 갑작스러운 입원 시 자주 간과되는 문제를 설명하고 있습니다. 반려동물을 임시로 맡아 주는 가정들을 연결하면 걱정거리를 하나 덜 수 있겠습니다.",
      "A Home for Pets While Owners Are in Hospital", "Introducing Animal Therapy on Hospital Wards",
    ],
    [
      "어린이 버스 지도", "Your illustrated bus guide for children stood out among the proposals we received. Showing landmarks in the order they appear would help young riders recognize their stop.",
      "어린이를 위한 그림 버스 안내서가 접수된 제안들 가운데 눈에 띄었습니다. 길에 보이는 주요 건물을 순서대로 보여 주면 어린 승객들이 내릴 정류장을 알아보기 쉬워질 것입니다.",
      "Landmarks to Guide Young Bus Passengers", "A Proposal to Change the School Bus Route",
    ],
    [
      "나눔 옷장", "Thank you for sending us the plan for a lending closet stocked with formal clothes. Job seekers could borrow an outfit for an interview without having to buy one.",
      "정장을 갖춘 대여 옷장 계획을 보내 주셔서 감사합니다. 구직자들이 면접용 옷을 사지 않고도 빌려 입을 수 있겠습니다.",
      "Interview Clothes on Loan", "New Uniforms for Employment Office Staff",
    ],
    [
      "벽화 해설", "The guide to neighborhood murals that you propose could attract visitors to side streets. We particularly like your suggestion that residents who helped paint the walls lead the walks.",
      "제안해 주신 동네 벽화 해설 프로그램은 골목으로 방문객을 끌어들일 수 있겠습니다. 벽에 그림을 그리는 데 참여했던 주민들이 답사를 이끌자는 의견이 특히 좋습니다.",
      "Exploring Murals with the People Who Painted Them", "Training Tourists to Paint over Old Murals",
    ],
    [
      "공용 저울", "We reviewed your idea of placing a public scale near the recycling station. Letting households weigh their own waste could make progress toward reducing it easier to see.",
      "재활용장 근처에 공용 저울을 놓자는 아이디어를 검토했습니다. 가구마다 직접 쓰레기 무게를 재면 감량 성과를 더 쉽게 파악할 수 있겠습니다.",
      "Making Waste Reduction Visible on a Scale", "Setting Collection Fees by Household Size",
    ],
  ],
  developments: [
    [
      "Before our panel considers funding, please distinguish one-time purchases from recurring costs. At present, the budget puts both in a single column, making future expenses hard to estimate.",
      "위원회가 지원을 검토하기 전에 일회성 구매와 반복적으로 드는 비용을 구별해 주세요. 지금은 둘이 예산서의 한 열에 있어 향후 지출을 추정하기 어렵습니다.",
      "향후 지출을 예측할 수 있도록 반복 비용을 따로 표시해야 한다.", "예산을 간결하게 만들기 위해 모든 지출을 한 항목으로 합쳐야 한다.", "recurring costs", "반복적으로 드는 비용", "일회성 비용", "이미 지불한 비용",
    ],
    [
      "To complete our review, we need a letter from one local partner. A list of interested groups is helpful, but it does not establish that anyone has agreed to help.",
      "검토를 마치려면 지역 협력 단체 한 곳의 서신이 필요합니다. 관심을 보인 단체 목록도 도움이 되지만, 그것만으로는 누가 협조에 동의했는지 확인할 수 없습니다.",
      "협조 의사를 확인할 수 있는 협력 기관 한 곳의 서신이 필요하다.", "관심 단체 목록을 제출하면 협조 서신은 생략해도 된다.", "establish", "입증하다", "수립하다", "방해하다",
    ],
    [
      "We could not tell from your schedule which steps depend on earlier work. Please revise it to show what could proceed even if the launch were delayed.",
      "일정표를 보고 어느 단계에 선행 작업이 필요한지 알 수 없었습니다. 시작이 늦어지더라도 진행할 수 있는 일이 무엇인지 드러나게 수정해 주세요.",
      "일정이 밀려도 진행 가능한 작업을 구별해 달라는 요청이다.", "단계를 구분하지 말고 최종 종료일만 적으라는 요청이다.", "proceed", "계속 진행되다", "뒤로 미뤄지다", "완료되다",
    ],
    [
      "Please replace the general promise to benefit the community with a measurable target. We need a way to assess success after six months, even if the project is still running.",
      "지역 사회에 도움이 되겠다는 막연한 약속 대신 측정할 수 있는 목표를 제시해 주세요. 사업 진행 중이라도 6개월 후에 성과를 평가할 방법이 필요합니다.",
      "사업 종료 전이라도 반년 후 성과를 판단할 기준을 세워야 한다.", "모든 성과 평가는 사업이 완전히 끝난 뒤로 미뤄야 한다.", "measurable target", "측정 가능한 목표", "확정된 예산", "막연한 기대",
    ],
    [
      "Several people are listed as contacts, yet none is identified as the person in charge of expenses. Please designate one person to answer our financial questions.",
      "연락 담당자가 여러 명 올라 있지만 지출 담당자는 명시되어 있지 않습니다. 재정 관련 질문에 답할 사람을 한 명 지정해 주세요.",
      "여러 연락 담당자 가운데 재정 문의에 답할 한 사람을 정해야 한다.", "재정 문의는 모든 연락 담당자가 공동으로 답해야 한다.", "designate", "지정하다", "해임하다", "소개하다",
    ],
    [
      "It is unclear how you arrived at the estimate of local demand. Please attach the questions you asked residents as well as a summary of their replies.",
      "지역 수요 추정의 근거가 분명하지 않습니다. 주민들에게 했던 질문과 답변 요약을 함께 첨부해 주세요.",
      "수요 추정 근거를 보여 줄 때 조사 문항과 응답 요약이 모두 필요하다.", "수요 조사에 쓴 질문은 제외하고 최종 수치만 보내야 한다.", "arrived at", "도출하다", "철회하다", "보고하다",
    ],
    [
      "The panel needs to know how people without smartphones could take part. Please describe an alternative to the mobile form mentioned on the last page of your application.",
      "위원회는 스마트폰이 없는 사람들의 참여 방법을 알고 싶습니다. 신청서 마지막 쪽에 나온 모바일 양식을 대신할 방법을 설명해 주세요.",
      "스마트폰 없이도 참여를 신청할 방법을 제시해야 한다.", "신청 경로를 모바일 양식 하나로 통일해야 한다.", "an alternative", "대체할 수단", "필수 요건", "추가 절차",
    ],
    [
      "Could you provide a brief account of what would happen if fewer volunteers joined than expected? Our committee wants to see a workable plan for a smaller team.",
      "자원봉사자가 예상보다 적게 모일 경우 어떻게 할지 간단히 설명해 주시겠습니까? 위원회는 적은 인원으로도 실행할 만한 계획을 보고 싶어 합니다.",
      "인력이 예상에 못 미칠 때 실행할 방안을 준비해야 한다.", "모집 인원이 예상을 웃돌 때의 추가 채용 계획을 요구했다.", "workable", "실행할 수 있는", "의무적인", "일시적인",
    ],
    [
      "Your document describes a similar effort in another town. Please identify a lesson you drew from it and explain how local conditions would affect your approach here.",
      "문서에 다른 도시의 비슷한 사업이 소개되어 있습니다. 거기에서 얻은 교훈과 이곳 사정이 추진 방식에 미칠 영향을 설명해 주세요.",
      "타 지역 사례에서 배운 점을 이 지역 여건과 연결해 설명해야 한다.", "지역 차이와 관계없이 타 지역 사업을 똑같이 시행하라는 요청이다.", "a similar effort", "유사한 시도", "반대되는 주장", "추가 지원",
    ],
    [
      "The public version of your proposal still contains personal phone numbers. Please remove them and supply a single office address where residents can direct inquiries.",
      "공개용 제안서에 개인 전화번호가 아직 남아 있습니다. 번호를 삭제하고 주민들이 문의할 수 있는 사무실 주소 하나를 적어 주세요.",
      "공개용 문서에는 개인 번호 대신 문의용 사무실 주소를 넣어야 한다.", "공개용 문서에 모든 참여자의 개인 전화번호를 추가해야 한다.", "inquiries", "문의 사항", "요청한 서류", "답변 내역",
    ],
  ],
  endings: [
    [
      "At the hearing, each group will have ten minutes, including questions. Please limit your opening remarks to six minutes so the panel can seek clarification.",
      "심사 발표에서 각 단체에 질의응답을 포함해 10분을 드립니다. 위원들이 설명을 더 요청할 수 있도록 첫 발언은 6분 이내로 해 주세요.",
      "첫 발언을 6분 꽉 채우면 질문을 받을 시간은 4분 남는다.", "발표 10분이 끝나면 질의응답 시간이 추가로 주어진다.", "seek clarification", "명확한 설명을 요청하다", "시간 연장을 요구하다", "평가를 보류하다",
    ],
    [
      "The panel will assess the files without seeing the names of applicants. Our staff will remove identifying information before passing the documents to the reviewers.",
      "위원회는 신청 단체 이름을 보지 않고 서류를 평가합니다. 담당 직원이 심사자에게 서류를 넘기기 전에 신원을 알 수 있는 정보를 삭제합니다.",
      "심사자는 어느 단체가 낸 제안인지 모르는 상태에서 서류를 평가한다.", "심사자는 신청 단체 이름을 확인한 뒤 서류를 검토한다.", "identifying information", "신원을 드러내는 정보", "심사에 필요한 정보", "잘못 기록된 내용",
    ],
    [
      "If the panel gives two proposals the same score, priority will go to the group that has never received this grant. Submission dates play no part in breaking ties.",
      "위원회 점수가 같으면 이 지원금을 받은 적이 없는 단체를 우대합니다. 동점을 가릴 때 제출 날짜는 고려하지 않습니다.",
      "동점일 때는 먼저 낸 단체보다 이 지원금을 처음 받을 단체가 유리하다.", "동점인 경우 접수 시간이 빠른 단체가 우선한다.", "breaking ties", "동점 간의 순위를 정하는 일", "심사를 중단하는 일", "협력 관계를 끊는 일",
    ],
    [
      "The initial decision is subject to review. If you find an error in the score sheet, you may request a second assessment within five working days of receiving it.",
      "최초 결정은 재검토될 수 있습니다. 채점표에서 오류를 발견하면 받은 날부터 근무일 기준 5일 이내에 재평가를 요청할 수 있습니다.",
      "채점표에서 오류가 확인되면 기한 내 재평가를 신청할 수 있다.", "첫 심사 결과는 채점 오류가 있어도 변경할 수 없다.", "subject to review", "재검토될 수 있는", "검토 대상에서 제외되는", "최종 확정된",
    ],
    [
      "Only applicants on the shortlist will receive a phone call. Everyone else will receive written feedback, which may be useful if you apply again next year.",
      "최종 후보에 오른 신청자에게만 전화로 연락합니다. 그 외에는 모두 서면 의견을 받으며, 내년에 다시 신청할 때 도움이 될 수 있습니다.",
      "최종 후보에 들지 못한 신청자도 서면으로 의견을 받는다.", "전화 연락이 없는 신청자는 어떠한 평가 의견도 받지 못한다.", "shortlist", "최종 후보 명단", "참가 대기자 명단", "선정된 수상자 명단",
    ],
    [
      "Our panel will publish its recommendations in May. A recommendation allows a project to enter the final round but does not guarantee that money will be awarded.",
      "위원회가 5월에 추천 명단을 공개합니다. 추천을 받으면 최종 심사에 진출할 수 있지만 지원금 지급이 보장되지는 않습니다.",
      "5월에 추천된 사업이라도 최종 심사에서 탈락할 수 있다.", "추천 명단에 오르는 즉시 지원금이 확정된다.", "guarantee", "보장하다", "보상하다", "요청하다",
    ],
    [
      "A committee member who has worked with your group will step aside during discussion of your proposal. A substitute will take that member's place for this decision.",
      "여러분의 단체와 함께 일한 적이 있는 위원은 해당 제안의 논의에서 빠집니다. 이번 결정에는 그 위원을 대신할 사람이 참여합니다.",
      "신청 단체와 함께 일했던 위원은 그 단체의 제안 심사에서 교체된다.", "단체와의 협업 경험이 있는 위원이 대표로 해당 제안을 평가한다.", "step aside", "관여하지 않고 물러나다", "결정을 미루다", "책임자가 되다",
    ],
    [
      "Our reviewers will first check that all required documents are present. A proposal missing a required item will be returned without a score, regardless of its merits.",
      "심사자들은 먼저 필수 서류가 모두 있는지 확인합니다. 필수 항목이 빠진 제안은 장점이 아무리 많아도 채점 없이 반송됩니다.",
      "제안 자체가 우수해도 필수 서류가 빠지면 점수를 받지 못한다.", "내용이 뛰어나면 필수 서류가 없어도 채점을 받을 수 있다.", "regardless of", "관계없이", "덕분에", "고려하여",
    ],
    [
      "When the review is complete, all applicants will receive a notice on the same day. Please check the application portal rather than waiting for a letter in the mail.",
      "심사가 끝나면 모든 신청자가 같은 날 통지를 받습니다. 우편물을 기다리지 말고 신청 사이트를 확인해 주세요.",
      "심사 결과는 신청 사이트에서 확인하도록 안내한다.", "심사 결과는 먼저 우편으로 발송되므로 사이트를 볼 필요가 없다.", "application portal", "신청 전용 사이트", "신청 담당자", "심사위원단",
    ],
    [
      "The judges will score expected impact and feasibility separately. A high score for impact cannot compensate for a score below the minimum required for feasibility.",
      "심사자들은 기대 효과와 실현 가능성을 따로 평가합니다. 기대 효과 점수가 높아도 실현 가능성 점수가 최소 기준 미만인 경우 이를 만회할 수 없습니다.",
      "실현 가능성에 대한 최소 점수는 기대 효과 평가와 별개로 충족해야 한다.", "기대 효과 점수가 높으면 실현 가능성의 최저 기준을 면제받는다.", "compensate for", "부족한 점을 만회하다", "금전적으로 보상하다", "효과를 증명하다",
    ],
  ],
};

const research: Series = {
  middlePrompt: "조사에 참여할 때 유의할 점으로 옳은 것은?",
  finalPrompt: "조사 자료나 결과의 처리 방식에 관해 옳은 것은?",
  openings: [
    [
      "횡단보도", "Does the green light last long enough to cross safely? Our pedestrian survey looks beyond average walking speed to consider the extra time required by someone pushing a stroller.",
      "보행 신호가 안전하게 길을 건널 만큼 오래 켜져 있나요? 이번 보행자 조사는 평균 보행 속도에서 더 나아가 유모차를 미는 사람에게 필요한 추가 시간을 살펴봅니다.",
      "Whose Walking Speed Should Set the Signal?", "The Fastest Walking Route to the Station",
    ],
    [
      "야간 공원", "The parks office wants to know why well-lit paths sometimes feel unsafe after sunset. We suspect that a lack of clear exits may matter as much as the brightness of the lamps.",
      "공원관리소는 조명이 밝은 산책로도 해가 지면 때때로 불안하게 느껴지는 이유를 알고자 합니다. 출구가 눈에 띄지 않는 점도 조명의 밝기만큼 중요할 수 있다고 봅니다.",
      "Beyond Lighting: What Makes a Path Feel Safe?", "Calculating the Electricity Cost of Park Lamps",
    ],
    [
      "배달 포장", "A container can be easy to recycle and still be awkward to clean. Our waste reduction team is studying whether the effort needed to rinse delivery boxes affects how residents dispose of them.",
      "재활용하기 쉬운 용기라도 씻기는 힘들 수 있습니다. 폐기물 감량팀은 배달 용기를 헹구는 수고가 주민들의 처리 방식에 영향을 미치는지 조사합니다.",
      "When Washing a Container Gets in the Way of Recycling", "Setting Prices for Reusable Delivery Boxes",
    ],
    [
      "원격 근무", "For many residents, working from home has not eliminated travel. The transport institute is exploring whether a single trip to the office has been replaced by several shorter journeys during the day.",
      "많은 주민이 재택근무를 해도 이동은 사라지지 않았습니다. 교통연구원은 한 번의 출근이 하루 중 여러 번의 짧은 이동으로 바뀌었는지 살펴봅니다.",
      "Where Do People Go When They Work from Home?", "A Plan to Restore Daily Office Attendance",
    ],
    [
      "주민 소식지", "Our communications team is investigating which parts of the neighborhood bulletin readers remember a week later. A story that draws attention at first glance may not be the one that stays with people.",
      "홍보팀에서는 독자가 일주일 뒤에도 동네 소식지의 어느 부분을 기억하는지 조사합니다. 첫눈에 관심을 끄는 기사가 오래 기억에 남는 기사와 다를 수 있기 때문입니다.",
      "What Stays with Readers After a Week?", "Increasing the Number of Weekly Bulletins",
    ],
    [
      "무인 발급기", "Queue lengths at city hall have fallen since the new machines were installed. We want to learn whether residents who need help operating the machines now spend longer finding a staff member.",
      "시청에 새 기기를 설치한 후 대기 줄이 짧아졌습니다. 기기 사용에 도움이 필요한 주민들이 직원을 찾는 데 전보다 오래 걸리는지 알아보고자 합니다.",
      "A Shorter Line but a Longer Search for Help?", "Replacing All City Hall Staff with Machines",
    ],
    [
      "아침 소음", "The same sound can be pleasant at noon and disturbing at dawn. Our neighborhood noise study asks how the timing of deliveries affects residents in buildings above shops.",
      "한낮에 듣기 좋은 소리도 새벽에는 방해가 될 수 있습니다. 동네 소음 조사에서는 배달 시각이 상가 위층에 사는 주민들에게 어떤 영향을 미치는지 묻습니다.",
      "The Hour of Delivery and the Experience of Noise", "Measuring the Speed of Delivery Trucks",
    ],
    [
      "디지털 예약", "Our recreation department is comparing the experiences of residents who try to reserve sports facilities online. We are particularly interested in people who give up before reaching the payment screen.",
      "생활체육 담당 부서에서 온라인으로 체육 시설을 예약하려는 주민들의 경험을 비교합니다. 특히 결제 화면에 이르기 전에 예약을 포기한 사람들에게 관심이 있습니다.",
      "Where Online Bookings Break Down", "The Most Popular Way to Pay for Sportswear",
    ],
    [
      "도로명 주소", "Local historians are documenting how people give directions since the introduction of street numbers. They hope to discover which familiar landmarks people still mention when guiding a stranger.",
      "지역 역사가들은 도로명과 건물 번호가 도입된 뒤 사람들이 길을 알려 주는 방식을 기록하고 있습니다. 낯선 사람에게 길을 안내할 때 여전히 언급하는 익숙한 지형지물을 찾고자 합니다.",
      "Old Landmarks in a New Address System", "A Proposal to Rename Historic Buildings",
    ],
    [
      "통학 동행", "The school district is examining why some parents walk their children to school even when a bus is available. Time spent talking on the way may be one reason.",
      "교육구는 통학버스가 있어도 일부 학부모가 자녀와 함께 걸어서 등교하는 이유를 살펴봅니다. 가는 길에 함께 이야기하는 시간이 한 가지 이유일 수 있습니다.",
      "What Families Gain from Walking to School", "A New Fare System for School Buses",
    ],
    [
      "마을 놀이터", "Our design team wants to understand how children use the spaces between pieces of playground equipment. Open areas intended for moving around may become important places for imaginative play.",
      "디자인팀은 아이들이 놀이터 기구 사이의 공간을 어떻게 쓰는지 알아보고자 합니다. 이동용으로 비워 둔 곳이 상상 놀이를 위한 중요한 공간이 될 수도 있습니다.",
      "Play in the Spaces Between the Swings", "How to Install New Equipment in a Small Yard",
    ],
    [
      "공유 세탁실", "The housing office is studying the unwritten rules of shared laundry rooms. We want to hear how neighbors decide when it is acceptable to move someone else's finished load.",
      "주택관리소에서는 공동 세탁실의 암묵적 규칙을 조사하고 있습니다. 세탁이 끝난 이웃의 빨래를 언제 옮겨도 되는지 주민들이 어떻게 판단하는지 듣고 싶습니다.",
      "Laundry Room Rules That No One Wrote Down", "Selecting More Efficient Washing Machines",
    ],
    [
      "진료 안내문", "The community clinic is testing whether appointment reminders are easy to understand. We are looking at the difference between knowing the date and knowing what to bring to the visit.",
      "보건소는 진료 예약 안내문을 이해하기 쉬운지 조사합니다. 예약 날짜를 아는 것과 진료를 받으러 갈 때 무엇을 가져갈지 아는 것의 차이에 주목합니다.",
      "Does a Reminder Tell You More Than the Date?", "Why Clinics Should Shorten Every Appointment",
    ],
    [
      "해안 산책로", "We are collecting residents' observations of the waterfront through the seasons. The planning office wants to know which public spaces remain attractive even after the summer visitors have gone.",
      "계절별 해안가의 모습에 관해 주민들이 관찰한 내용을 모으고 있습니다. 기획실에서는 여름 관광객이 떠난 후에도 어떤 공공장소가 여전히 매력적인지 알고자 합니다.",
      "The Appeal of the Waterfront Beyond Summer", "Predicting the Peak Week for Beach Tourism",
    ],
    [
      "도서 기부", "Why do some households keep books that nobody reads? Our library study looks at whether knowing who might receive a donated book makes it easier to part with it.",
      "어떤 가정에서는 왜 아무도 읽지 않는 책을 계속 보관할까요? 도서관에서는 기부한 책을 누가 받을지 알면 책을 떠나보내기가 더 쉬워지는지 살펴봅니다.",
      "An Imagined Reader and the Decision to Donate", "Selecting Books for a Private Collection",
    ],
  ],
  developments: [
    [
      "To avoid getting several accounts of the same experience, we accept one entry per household. Please decide together which adult will speak on behalf of your household.",
      "같은 경험이 여러 번 보고되는 것을 막기 위해 가구당 한 건만 받습니다. 가구를 대표해 답할 성인 한 명을 함께 정해 주세요.",
      "같은 집에 사는 성인들은 한 사람을 대표로 정해 응답한다.", "같은 가구에 사는 성인이 각각 따로 응답해야 한다.", "on behalf of", "대표하여", "제외하고", "의견에 반대하여",
    ],
    [
      "For the first time, we are seeking accounts from people who have lived here for less than a year. Long-term residents need not respond to this particular round.",
      "이번에 처음으로 이곳에 산 지 1년이 채 안 된 분들의 경험을 모집합니다. 오래 거주한 주민들은 이번 차수에는 응답할 필요가 없습니다.",
      "이번 조사에서 찾는 참가자는 거주 기간이 1년 미만인 주민이다.", "이번에는 이 지역에 최소 1년간 거주한 사람이 조사 대상이다.", "particular round", "특정 조사 차수", "해당 조사 지역", "최종 검토 단계",
    ],
    [
      "Please base your answers on what you have observed within the past month. Earlier experiences, however vivid, may reflect conditions that have since changed.",
      "최근 한 달 이내에 관찰한 내용을 바탕으로 답해 주세요. 아무리 생생하더라도 이전의 경험은 그 뒤 달라진 상황을 반영할 수 있습니다.",
      "기억이 뚜렷해도 최근 한 달보다 앞선 사례는 응답에서 제외한다.", "한 달이 지난 사례라도 가장 생생한 기억부터 선택해야 한다.", "vivid", "생생한", "오래된", "모호한",
    ],
    [
      "If writing an account is difficult, call our office to arrange a conversation. An interviewer will fill in the same form and read the entry back to you for confirmation.",
      "글로 경험을 적기 어렵다면 사무실에 전화해 면담을 예약하세요. 조사원이 같은 양식을 작성한 뒤 확인을 위해 내용을 다시 읽어 드립니다.",
      "직접 기록하기 어려우면 조사원이 받아 적은 내용을 듣고 확인할 수 있다.", "면담으로 참여한 사람도 양식을 직접 다시 작성해야 한다.", "read the entry back", "기록한 내용을 다시 읽어 주다", "기록을 돌려보내다", "다시 작성해 달라고 요청하다",
    ],
    [
      "We need both favorable and unfavorable accounts. If you encountered no difficulty, describe what went smoothly instead of leaving the space for comments empty.",
      "긍정적 경험과 부정적 경험이 모두 필요합니다. 어려움이 없었다면 의견란을 비워 두지 말고 무엇이 순조로웠는지 적어 주세요.",
      "불편한 점이 없어도 잘된 부분을 의견란에 기록하도록 권한다.", "문제가 전혀 없었던 주민은 의견란을 공란으로 남겨야 한다.", "favorable", "긍정적인", "부정적인", "객관적인",
    ],
    [
      "Residents may write in any of the languages listed on our website. Use one language throughout your response so that a single translator can handle the entire account.",
      "웹사이트에 나열된 어느 언어로든 작성할 수 있습니다. 번역자 한 사람이 전체 내용을 맡을 수 있도록 답변 내내 한 언어만 사용해 주세요.",
      "제시된 언어 중 하나를 골라 답변 전체에 일관되게 써야 한다.", "질문마다 다른 언어를 골라 여러 언어를 섞어 답하도록 한다.", "throughout", "처음부터 끝까지", "시작할 때만", "마지막에만",
    ],
    [
      "You may pause while completing the questionnaire. Save the code shown at the top of the form, as you will need it to resume where you left off.",
      "설문지를 작성하는 도중에 멈춰도 됩니다. 이어서 작성하려면 양식 위쪽의 코드가 필요하니 저장해 두세요.",
      "설문 작성을 중단했다가 이어 하려면 화면의 코드를 보관해야 한다.", "설문을 잠시라도 중단하면 처음부터 다시 작성해야 한다.", "resume", "다시 시작해 이어 가다", "처음부터 다시 쓰다", "내용을 요약하다",
    ],
    [
      "We are asking for a concrete example before we ask for your opinion. Describing an incident first helps us distinguish what happened from your interpretation of it.",
      "의견을 묻기 전에 구체적인 예를 요청합니다. 사건을 먼저 묘사하면 일어난 일과 그에 대한 해석을 구분하는 데 도움이 됩니다.",
      "참가자는 자신의 해석을 쓰기에 앞서 실제 사례부터 기술한다.", "먼저 의견을 밝히고 나서 꼭 필요한 경우에만 사례를 든다.", "a concrete example", "구체적인 사례", "개인적인 의견", "막연한 예측",
    ],
    [
      "To ensure that each district is heard, we accept responses until a separate quota is reached in each area. The form may therefore close earlier in your district than elsewhere.",
      "각 구의 의견이 반영되도록 지역별로 정한 인원이 찰 때까지 응답을 받습니다. 따라서 다른 곳보다 여러분의 구에서 설문이 더 일찍 마감될 수 있습니다.",
      "어느 구에 사는지에 따라 참여할 수 있는 기간이 달라질 수 있다.", "전체 응답자 수가 목표에 도달할 때 모든 구가 동시에 마감한다.", "quota", "할당된 인원", "응답 기한", "제출 수수료",
    ],
    [
      "Please do not consult other participants while preparing your response. We want an independent account, even when you and a neighbor remember the same incident differently.",
      "답변을 준비할 때 다른 참가자와 상의하지 마세요. 이웃과 같은 사건을 다르게 기억할 때도 각자의 독립적인 설명을 듣고자 합니다.",
      "같은 일을 다르게 기억하더라도 이웃과 답을 맞출 필요가 없다.", "같은 사건에 대한 기억이 다르면 함께 논의해 하나로 통일한다.", "independent account", "독자적인 설명", "공통된 결론", "공동으로 작성한 기록",
    ],
  ],
  endings: [
    [
      "When we report the results, we will give each district equal weight. Otherwise a few districts with particularly high response rates could dominate the overall picture.",
      "결과를 발표할 때 각 구에 같은 가중치를 부여합니다. 그러지 않으면 응답률이 특히 높은 일부 구가 전체 양상을 좌우할 수 있기 때문입니다.",
      "응답이 많이 들어온 구라고 해서 최종 결과에 더 큰 영향력을 갖지는 않는다.", "참여율이 높은 구일수록 결과에 더 큰 가중치를 준다.", "equal weight", "동일한 가중치", "참여도에 따른 비중", "실제 물리적 무게",
    ],
    [
      "Some comments may appear in our report, but we will remove references to specific streets and workplaces. Even a quotation without a name can reveal who made it.",
      "일부 의견이 보고서에 실릴 수 있지만 구체적인 거리명과 직장명은 삭제합니다. 이름이 없는 인용문도 누가 말했는지 드러낼 수 있기 때문입니다.",
      "응답자를 짐작하게 할 수 있는 직장명도 인용문에서 뺀다.", "이름만 지우면 구체적인 직장명은 반드시 원문 그대로 싣는다.", "reveal", "드러내다", "보호하다", "삭제하다",
    ],
    [
      "Our first report will describe the range of experiences rather than rank them. We cannot tell how common an experience is simply by counting mentions in voluntary responses.",
      "첫 보고서는 경험에 순위를 매기기보다 다양한 경험의 범위를 소개합니다. 자발적인 응답에서 언급 횟수를 세는 것만으로는 어떤 경험이 얼마나 흔한지 알 수 없습니다.",
      "첫 보고서에서는 언급 빈도만으로 경험의 흔한 정도를 판단하지 않는다.", "자발적 응답에서 자주 언급될수록 실제로 흔한 경험이라고 단정한다.", "counting mentions", "언급 횟수를 세는 것", "응답자의 수를 제한하는 것", "언급 순위를 발표하는 것",
    ],
    [
      "We will publish an outline of our findings online, followed by a discussion at the library. Suggestions from that discussion will help us decide which questions to ask next year.",
      "조사 결과 요약을 온라인으로 공개한 뒤 도서관에서 토론을 엽니다. 그 자리에서 나온 제안은 내년 질문을 정하는 데 활용합니다.",
      "결과 요약이 공개된 뒤에 열리는 토론이 다음 해 조사 설계에 쓰인다.", "도서관 토론이 끝나기 전에는 조사 결과 요약을 공개하지 않는다.", "findings", "조사 결과", "후속 모임", "공개 토론",
    ],
    [
      "The research team will compare the responses with last year's figures only where the wording of a question has remained the same. New questions will be analyzed separately.",
      "연구팀은 문구가 그대로인 질문에 한해서만 응답을 지난해 수치와 비교합니다. 새로 넣은 질문은 따로 분석합니다.",
      "전년도와 질문 문구가 달라진 항목은 연도별 직접 비교에서 제외한다.", "의도가 같으면 질문 문구가 바뀌어도 전년도 수치와 직접 비교한다.", "wording", "표현 방식", "응답자의 연령", "질문 순서",
    ],
    [
      "Once the report is complete, the original responses will be destroyed. We will retain only tables showing totals for groups large enough to protect the identity of individual participants.",
      "보고서가 완성되면 응답 원본은 폐기합니다. 참가자 개인의 신원이 보호될 만큼 큰 집단의 합계를 담은 표만 보관합니다.",
      "보고서 작성 후에는 일정 규모 이상의 집단별 합계만 보존한다.", "집단별 합계와 함께 모든 응답 원본을 영구 보관한다.", "retain", "보관하다", "삭제하다", "공개하다",
    ],
    [
      "Two researchers will classify each response independently. When they disagree, a third reader will examine the full account before assigning it to a category.",
      "연구자 두 명이 각각 독립적으로 응답을 분류합니다. 의견이 다르면 제3의 검토자가 전체 내용을 살펴본 뒤 해당 범주를 정합니다.",
      "처음 분류한 두 사람의 판단이 다르면 다른 사람이 원문을 검토한다.", "연구자 두 명의 의견이 다르면 해당 응답을 자동으로 폐기한다.", "classify", "분류하다", "폐기하다", "공개하다",
    ],
    [
      "The final report will distinguish between results from the city center and those from outlying areas. A single average might conceal an important difference in local experience.",
      "최종 보고서는 도심과 외곽의 결과를 구분합니다. 하나의 평균으로는 지역 경험의 중요한 차이가 가려질 수 있습니다.",
      "지역 간 차이가 묻히지 않도록 도심과 외곽의 결과를 따로 제시한다.", "지역별 차이는 무시하고 전체 평균만 공개한다.", "conceal", "감추다", "강조하다", "바로잡다",
    ],
    [
      "A draft report will be available for public comment for two weeks. We will correct factual errors before releasing the final version and list the corrections in an appendix.",
      "보고서 초안은 2주 동안 공개해 의견을 받습니다. 최종본을 내기 전에 사실관계 오류를 바로잡고 수정 사항을 부록에 나열합니다.",
      "초안에 대한 의견을 받은 뒤 바로잡은 사실관계를 부록에 기록한다.", "초안에 오류가 확인돼도 최종본을 낼 때까지 수정하지 않는다.", "appendix", "부록", "초안", "설문지",
    ],
    [
      "We will use the results to select a few issues for direct observation. A frequently reported problem is a useful lead, but does not by itself explain the cause.",
      "결과를 바탕으로 직접 관찰할 사안을 몇 가지 선정합니다. 자주 보고되는 문제는 유용한 단서이지만 그 자체로 원인을 설명하지는 못합니다.",
      "자주 나온 문제도 원인을 밝히려면 추가로 관찰할 필요가 있다.", "언급 횟수만 확인하면 원인을 확정할 수 있어 후속 조사는 없다.", "a useful lead", "유용한 단서", "확정된 원인", "최종 해결책",
    ],
  ],
};

const facilities: Series = {
  middlePrompt: "공간을 예약하거나 입실할 때 지켜야 할 사항은?",
  finalPrompt: "시설 이용 중이나 퇴실 전에 지켜야 할 사항은?",
  openings: [
    [
      "마을 녹음실", "Local storytellers can now book a soundproof room at the community archive. The room has two microphones facing each other, making it ideal for recording conversations with older relatives.",
      "마을 기록관에 지역 이야기를 전할 주민들이 예약할 수 있는 방음실이 생겼습니다. 마이크 두 개가 서로 마주 보고 있어 연세가 많은 친척과의 대화를 녹음하기에 좋습니다.",
      "A Quiet Space for Recording Family Stories", "A Public Broadcast of Famous Speeches",
    ],
    [
      "공동 조리실", "The health center has opened its demonstration kitchen to neighborhood groups. Adjustable counters allow cooks of different heights to prepare a meal together without having to work at separate tables.",
      "보건소가 조리 시범실을 동네 모임에 개방했습니다. 높이 조절이 가능한 조리대 덕분에 키가 다른 사람들도 따로 떨어지지 않고 함께 식사를 준비할 수 있습니다.",
      "A Kitchen That Adapts to Its Cooks", "A Delivery Service for Prepared Meals",
    ],
    [
      "모의 면접실", "Looking for a place to rehearse a job interview with a friend? Our career center offers a practice room with a camera that lets you review your posture afterward.",
      "친구와 면접을 연습할 곳을 찾고 계신가요? 취업지원센터에는 연습 후에 자신의 자세를 살펴볼 수 있도록 카메라가 달린 면접 연습실이 있습니다.",
      "See Yourself as an Interviewer Might", "Meet Employers at a Recruitment Fair",
    ],
    [
      "제품 촬영실", "Small business owners may use a photography studio above the market office. A table with a curved white background helps you take clear pictures of products for an online store.",
      "소상공인은 시장 관리실 위층의 사진 촬영실을 이용할 수 있습니다. 흰 배경이 곡선으로 이어지는 탁자에서 온라인 상점에 올릴 제품 사진을 깔끔하게 찍을 수 있습니다.",
      "A Studio for Local Sellers to Showcase Products", "An Exhibition of Historic Market Photographs",
    ],
    [
      "아동 놀이방", "Our family center offers a playroom for children accompanied by adults. Low shelves make it easy for children to choose a toy and put it back without help.",
      "가족센터에 어른과 함께 온 어린이들을 위한 놀이방이 있습니다. 선반이 낮아 아이들이 도움 없이 장난감을 고르고 제자리에 놓기 쉽습니다.",
      "A Playroom Where Children Can Choose for Themselves", "Leaving Children in the Care of Center Staff",
    ],
    [
      "가상 회의실", "Residents who lack a reliable internet connection at home may use the video conference room at our branch library. A large screen allows several people to join the same remote meeting.",
      "집에서 인터넷이 안정적으로 연결되지 않는 주민은 분관에 마련된 화상 회의실을 이용할 수 있습니다. 대형 화면으로 여러 명이 같은 원격 회의에 참여할 수 있습니다.",
      "Joining an Online Meeting from the Library", "Free Home Internet Installation for Residents",
    ],
    [
      "옷 수선실", "The repair center now provides a sewing room for residents who want to alter their own clothes. A wall of mirrors lets you check the fit from several angles.",
      "수선센터에 자기 옷을 직접 고치려는 주민을 위한 재봉실이 생겼습니다. 벽면 거울을 통해 여러 각도에서 옷이 맞는지 확인할 수 있습니다.",
      "A Shared Room for Altering Your Own Clothes", "Drop Off Your Clothes for Professional Cleaning",
    ],
    [
      "음악 합주실", "An unused classroom in the old school has been converted into a rehearsal room for local bands. Thick curtains absorb echoes that once made it difficult to hear other players.",
      "옛 학교의 빈 교실이 지역 밴드의 합주실로 바뀌었습니다. 예전에는 울림 때문에 다른 연주자의 소리를 듣기 어려웠지만 이제 두꺼운 커튼이 이를 흡수합니다.",
      "An Old Classroom Gets a New Sound", "A School Concert Open to the Public",
    ],
    [
      "활자 인쇄실", "Writers can print small batches of original work in the arts center's printing room. Hand presses let beginners see exactly how ink moves from raised letters onto paper.",
      "작가들은 예술센터 인쇄실에서 자신의 작품을 소량 인쇄할 수 있습니다. 수동 인쇄기로 초보자도 볼록한 활자에서 종이로 잉크가 옮겨 가는 과정을 직접 볼 수 있습니다.",
      "Hands-On Printing for Local Writers", "A Digital Library for Published Authors",
    ],
    [
      "무용 연습실", "Our new dance room has a floor that absorbs the impact of repeated jumps. Members of amateur dance groups may use it to practice routines before a performance.",
      "새 무용실에는 반복해서 뛸 때의 충격을 흡수하는 바닥이 설치돼 있습니다. 아마추어 무용 동호회원들은 이곳에서 공연 전 안무를 연습할 수 있습니다.",
      "A Practice Floor for Community Dancers", "A Competition to Select Professional Dancers",
    ],
    [
      "모형 제작실", "The planning center has a model room where residents can test ideas for the town square. Movable blocks represent trees and benches so designs can be changed in seconds.",
      "도시계획센터에는 주민들이 마을 광장에 대한 아이디어를 시험할 수 있는 모형실이 있습니다. 나무와 벤치를 나타내는 블록을 옮겨 순식간에 설계를 바꿀 수 있습니다.",
      "Rearrange a Town Square in Miniature", "Building a Permanent Bench in the Square",
    ],
    [
      "점자 자료실", "The accessibility center offers a room where volunteers can prepare raised maps for visitors with limited vision. A special printer produces lines of different heights to distinguish roads from rivers.",
      "접근성지원센터에 자원봉사자가 시각이 불편한 방문객을 위해 입체 지도를 만들 수 있는 공간이 있습니다. 특수 프린터가 도로와 하천을 구분하도록 높이가 다른 선을 찍어 냅니다.",
      "A Place to Make Maps People Can Feel", "Learning to Read a Road Map on Screen",
    ],
    [
      "축제 준비실", "Neighborhood teams can use a craft room at the festival office to make decorations. The tables fold against the wall to create enough floor space for long banners.",
      "마을 단체는 축제 사무국의 공작실에서 장식을 만들 수 있습니다. 탁자를 벽 쪽으로 접으면 바닥에 긴 현수막을 펼 만한 공간이 생깁니다.",
      "Room to Create Festival Decorations", "A Schedule of Outdoor Festival Performances",
    ],
    [
      "학습 토론실", "The library has set up a discussion room for study groups that need to speak aloud. Sliding panels covered in writing material let students compare several solutions side by side.",
      "도서관은 소리 내어 말할 필요가 있는 학습 모임을 위해 토론실을 마련했습니다. 글씨를 쓸 수 있는 미닫이식 판이 있어 여러 풀이를 나란히 비교할 수 있습니다.",
      "A Room for Thinking Out Loud Together", "New Rules for Silence in Reading Areas",
    ],
    [
      "기록 복원실", "Our heritage office has a room where families can copy fragile documents without pressing them flat. An overhead scanner captures both pages of a book while it rests in a cradle.",
      "문화유산 담당 부서에 가족들이 손상되기 쉬운 문서를 눌러 펴지 않고 복사할 수 있는 방이 있습니다. 책을 받침대에 올리면 위쪽 스캐너가 양쪽 면을 함께 촬영합니다.",
      "Copying Old Pages Without Damaging Them", "Replacing Paper Records with New Originals",
    ],
  ],
  developments: [
    [
      "A reservation made online remains provisional until a staff member checks the requested hours. Wait for a second email before treating the time as yours.",
      "온라인 예약은 담당자가 신청 시간을 확인하기 전까지 임시 상태입니다. 두 번째 이메일을 받고 나서야 시간을 확보했다고 볼 수 있습니다.",
      "온라인 신청 후 두 번째 이메일까지 받아야 예약이 확정된다.", "온라인 신청을 마치자마자 담당자 확인 없이 시간이 확정된다.", "provisional", "잠정적인", "최종 확정된", "무효인",
    ],
    [
      "Bookings open on the first working day of the preceding month. If that month begins on a Sunday, wait until the office opens rather than calling over the weekend.",
      "예약은 이용 전 달의 첫 근무일에 시작합니다. 그달이 일요일에 시작하면 주말에 전화하지 말고 사무실이 문을 열 때까지 기다리세요.",
      "전 달의 첫날이 휴무일이면 첫 근무일까지 기다려야 한다.", "전 달 1일은 휴무일이어도 전화로 접수한다.", "working day", "근무일", "공휴일", "예약한 이용일",
    ],
    [
      "The person who made the booking must arrive first and show identification. Other members of the group cannot collect the key on that person's behalf.",
      "예약자가 먼저 도착해 신분증을 보여 줘야 합니다. 다른 일행이 예약자를 대신해 열쇠를 받을 수 없습니다.",
      "일행 중 실제로 예약한 사람이 직접 신분을 확인받아야 한다.", "일행이라면 누구나 예약자를 대신해 열쇠를 받을 수 있다.", "identification", "신분증", "추천서", "신청 양식",
    ],
    [
      "No fee is charged for the room itself. We do, however, require a refundable deposit to cover the replacement of any equipment that goes missing.",
      "공간 자체에는 이용료가 없습니다. 다만 장비 분실 시 교체 비용을 충당하기 위해 환급 가능한 보증금을 받습니다.",
      "공간 이용료가 없어도 장비 분실에 대비한 보증금은 내야 한다.", "보증금은 공간 이용료에 포함되므로 돌려받을 수 없다.", "refundable", "돌려받을 수 있는", "돌려받을 수 없는", "추가로 납부하는",
    ],
    [
      "During school holidays, each group is limited to one booking a week. This limit applies to the whole group even if different members make the requests.",
      "방학 중에는 단체별로 한 주에 한 번만 예약할 수 있습니다. 신청하는 사람이 바뀌어도 단체 전체에 같은 제한이 적용됩니다.",
      "방학에는 대표자를 바꿔도 같은 단체가 한 주에 두 번 예약할 수 없다.", "방학에는 신청자만 바꾸면 같은 단체도 매일 예약할 수 있다.", "applies to", "적용된다", "면제된다", "대신한다",
    ],
    [
      "First-time users must watch a safety demonstration in person. Returning users can proceed directly to the room after signing in at the reception desk.",
      "처음 이용하는 사람은 현장에서 안전 시범을 봐야 합니다. 재방문자는 안내 데스크에서 서명한 뒤 바로 입실해도 됩니다.",
      "이전에 이용한 사람은 접수대에서 서명하면 안전 시범을 다시 보지 않아도 된다.", "방문 횟수와 관계없이 입실할 때마다 안전 시범을 봐야 한다.", "returning users", "재방문 이용자", "처음 방문한 사람", "예약을 취소한 사람",
    ],
    [
      "If nobody checks in within fifteen minutes of the reserved time, the room becomes available to others. A call in advance will extend that period by ten minutes.",
      "예약 시각부터 15분 안에 아무도 도착을 알리지 않으면 다른 사람이 이용할 수 있습니다. 미리 전화하면 대기 시간을 10분 연장해 드립니다.",
      "미리 전화했다면 예약 시각에서 20분이 지나 도착해도 연장된 시간 안에 든다.", "사전에 연락해도 예약 시각 15분 뒤에는 예외 없이 예약이 취소된다.", "extend", "연장하다", "단축하다", "확정하다",
    ],
    [
      "To change a booking, edit the original request instead of submitting a new one. The system rejects a second request while the first is still active.",
      "예약을 변경할 때는 새로 신청하지 말고 기존 신청을 수정하세요. 첫 신청이 유효한 동안에는 시스템이 두 번째 신청을 거부합니다.",
      "예약 변경은 아직 유효한 기존 신청을 직접 수정하는 방식으로 한다.", "새 신청을 제출하면 기존 예약을 자동으로 대체한다.", "rejects", "거부한다", "접수한다", "대체한다",
    ],
    [
      "Groups using the room for a public event must provide a contact number for visitors. Private gatherings need only supply the name of the person responsible.",
      "공개 행사에 공간을 쓰는 단체는 방문객이 문의할 전화번호를 제공해야 합니다. 비공개 모임은 책임자의 이름만 제출하면 됩니다.",
      "비공개 모임은 공개 행사와 달리 방문객용 전화번호가 필요 없다.", "비공개 모임도 방문객용 전화번호를 필수로 등록해야 한다.", "public event", "일반에 공개되는 행사", "비공개 모임", "직원 교육",
    ],
    [
      "You can reserve the room for up to three hours at a time. Please include the time needed to set up and clean up when choosing your hours.",
      "한 번에 최대 세 시간까지 예약할 수 있습니다. 예약 시간을 고를 때 준비와 정리에 필요한 시간도 포함해 주세요.",
      "세 시간을 예약했다면 준비와 정리도 그 안에 마쳐야 한다.", "예약한 세 시간과 별도로 준비와 정리 시간을 추가 제공한다.", "at a time", "한 번에", "하루 전체로", "동시에",
    ],
  ],
  endings: [
    [
      "Leave the room in its original arrangement. A photograph beside the light switch shows where each piece of furniture belongs, so there is no need to guess.",
      "방은 원래 배치대로 돌려놓으세요. 전등 스위치 옆 사진에 가구마다 자리가 나와 있어 추측할 필요가 없습니다.",
      "가구를 옮겼다면 사진을 참고해 원래 자리로 돌려놓는다.", "사용 후 가구는 다음 이용자가 원하는 대로 배치해 두어야 한다.", "original arrangement", "원래 배치", "예정된 일정", "기존 이용료",
    ],
    [
      "Report any fault you notice, even if you can still use the equipment. Write a description in the log by the door rather than attempting a repair yourself.",
      "장비를 계속 쓸 수 있더라도 이상을 발견하면 신고하세요. 직접 수리하려 하지 말고 출입문 옆 기록부에 상태를 적어 주세요.",
      "작동하는 장비라도 이상이 발견되면 기록부에 남겨야 한다.", "완전히 작동을 멈춘 장비에 한해서만 이상을 기록한다.", "fault", "이상이나 결함", "개인의 책임", "사용 기록",
    ],
    [
      "During the last ten minutes of your session, a member of staff will visit to check the room. Please make sure someone remains present until the check is complete.",
      "이용 시간 마지막 10분에 직원이 방문해 공간을 점검합니다. 점검이 끝날 때까지 누군가 현장에 남아 있도록 해 주세요.",
      "퇴실 점검이 끝날 때까지 적어도 한 사람은 자리를 지켜야 한다.", "직원 점검이 시작되기 전에 일행 전원이 먼저 퇴실해야 한다.", "remains present", "현장에 남아 있다", "먼저 떠나다", "다시 방문하다",
    ],
    [
      "Pull the door firmly shut when you leave. The lock engages automatically, but only when the small red light on the inside has turned green.",
      "나갈 때 문을 단단히 당겨 닫으세요. 안쪽의 작은 빨간 불이 초록색으로 바뀌어야 잠금장치가 자동으로 작동합니다.",
      "불빛이 빨간색으로 남아 있다면 자동 잠금이 작동했다고 볼 수 없다.", "빨간 불이 켜져 있으면 문이 자동으로 잠겼다는 뜻이다.", "engages", "작동한다", "해제된다", "멈춘다",
    ],
    [
      "Store personal items in the lockers outside the room. The lockers are emptied every evening, and anything left behind is taken to the main office the next morning.",
      "개인 물품은 방 밖의 보관함에 넣으세요. 보관함은 매일 저녁 비우며, 남은 물건은 다음 날 아침 본부 사무실로 옮깁니다.",
      "전날 보관함에 두고 온 물건은 다음 날 아침 본부로 옮겨진다.", "보관함에 놓고 간 물건은 일주일 동안 그 안에 그대로 둔다.", "left behind", "두고 간", "미리 예약한", "기부한",
    ],
    [
      "You may take photographs of your own work inside the room. Obtain permission from anyone who appears in the background before sharing an image, even within a private group.",
      "실내에서 자신의 작업물을 촬영해도 됩니다. 비공개 모임 안에서라도 사진을 공유하려면 배경에 나온 사람 모두의 허락을 먼저 받으세요.",
      "비공개 모임에서 사진을 공유할 때도 배경에 나온 사람의 허락이 필요하다.", "공개 게시물이 아니면 배경 인물의 동의 없이 사진을 공유할 수 있다.", "obtain permission", "허락을 받다", "자격을 취득하다", "허락을 철회하다",
    ],
    [
      "Staff provide basic materials in the cabinet marked for shared use. Please return unused supplies to that cabinet and take any materials you brought yourself home with you.",
      "공용이라고 표시된 수납장에 기본 재료가 있습니다. 쓰지 않은 공용 재료는 그곳에 돌려놓고 직접 가져온 재료는 집으로 가져가세요.",
      "쓰고 남은 공용 재료는 원래 수납장에 돌려놓아야 한다.", "남은 공용 재료를 모두 집으로 가져가도록 권장한다.", "shared use", "공동 사용", "개인 소장", "대여 전용",
    ],
    [
      "If you need more time, ask the attendant before your session ends. An extension is possible only when the next group has canceled and no one is waiting.",
      "시간이 더 필요하면 이용이 끝나기 전에 담당자에게 문의하세요. 다음 모임이 취소하고 대기자도 없을 때만 연장할 수 있습니다.",
      "다음 예약이 취소됐어도 대기자가 있다면 연장이 불가능하다.", "다음 모임이 취소하면 대기자가 있어도 시간을 늘릴 수 있다.", "an extension", "시간 연장", "요금 감면", "연결 통로",
    ],
    [
      "Before leaving, note the number of people who actually used the room. We base our annual report on attendance rather than on the group size stated at registration.",
      "나가기 전에 실제로 방을 이용한 인원수를 적어 주세요. 연례 보고서는 예약에 적힌 인원이 아니라 실제 참석 인원을 바탕으로 작성합니다.",
      "예약 인원과 참석 인원이 다르면 실제 참석 인원을 기록한다.", "참석자 수가 달라져도 예약 인원을 그대로 보고한다.", "annual report", "연례 보고서", "예약 신청서", "출석 명단",
    ],
    [
      "Please keep the passage to the rear exit clear throughout your visit. Even boxes awaiting collection should be placed in the marked area beside the windows.",
      "이용하는 동안 뒤쪽 출구로 가는 통로를 비워 두세요. 수거 대기 중인 상자도 창문 옆에 표시된 곳에 두어야 합니다.",
      "곧 수거될 상자라도 출구 통로에 놓을 수 없다.", "수거가 예정된 상자만큼은 통로에 임시로 쌓아도 된다.", "awaiting collection", "수거를 기다리는", "분류가 끝난", "출입을 방해하는",
    ],
  ],
};

type Pair = [english: string, korean: string];
type Proposal = [problem: Pair, response: Pair];

const proposals: Proposal[] = [
  [
    ["At a busy clinic, patients often joined the wrong line because both counters looked exactly alike.", "붐비는 진료소에서 두 창구의 모습이 똑같아 환자들이 종종 잘못된 줄에 섰다."],
    ["To prevent this confusion, a nurse suggested marking each counter with a different shape and printing the same shape on the patient's ticket.", "이 혼동을 막기 위해 한 간호사가 창구마다 다른 도형을 표시하고 환자 번호표에도 같은 도형을 인쇄하자고 제안했다."],
  ],
  [
    ["A city library found that its most popular books often sat on the reservation shelf long after readers had changed their minds.", "시립도서관에서는 독자들이 대출 의사를 바꾼 뒤에도 인기 도서들이 예약 서가에 오래 머무르는 일이 잦았다."],
    ["A librarian proposed a way to release such books sooner by adding a cancellation button to every reservation reminder.", "사서 한 명이 예약 안내문마다 취소 버튼을 넣어 그런 책을 더 빨리 다른 사람에게 제공하자고 제안했다."],
  ],
  [
    ["During the summer, people waiting at a bus terminal tended to crowd into a narrow patch of shade.", "여름에는 버스 터미널에서 기다리는 사람들이 그늘이 진 좁은 구역으로 몰리곤 했다."],
    ["Noticing this pattern, a driver proposed moving several benches under a long roof on the opposite side of the platform.", "이런 경향을 본 한 운전기사가 승강장 반대편 긴 지붕 아래로 벤치 몇 개를 옮기자고 제안했다."],
  ],
  [
    ["Several customers at a farmers' market said they avoided unfamiliar vegetables because they did not know how to prepare them.", "농산물 직판장을 찾은 몇몇 손님은 낯선 채소의 조리법을 몰라 구매를 꺼린다고 말했다."],
    ["In response, a grower put forward a plan to display a simple recipe next to each of these vegetables.", "이에 한 재배 농가가 그런 채소마다 옆에 간단한 조리법을 게시하자는 계획을 내놓았다."],
  ],
  [
    ["Parents collecting children after school often blocked the entrance while looking for a particular class among hundreds of students.", "방과 후 자녀를 데리러 온 학부모들이 수백 명의 학생 가운데 특정 반을 찾느라 출입구를 막는 일이 잦았다."],
    ["To keep the entrance clear, a teacher recommended assigning each class a separate meeting point in the yard.", "출입구를 비워 두기 위해 한 교사가 운동장에 학급별로 서로 다른 만남 장소를 정하자고 권했다."],
  ],
  [
    ["The town museum had many visitors in the morning but very few during the hour before closing.", "마을 박물관은 오전에는 관람객이 많았지만 문을 닫기 전 한 시간 동안에는 관람객이 거의 없었다."],
    ["A guide suggested using that quiet hour for a short tour designed for people on their way home from work.", "한 안내원이 그 한산한 한 시간에 퇴근하는 사람들을 위한 짧은 해설 프로그램을 운영하자고 제안했다."],
  ],
  [
    ["Many applications for housing assistance were returned because residents forgot to sign the last page of a lengthy form.", "긴 양식의 마지막 쪽에 주민들이 서명하는 것을 잊어 주거 지원 신청서가 여럿 반송되었다."],
    ["To reduce the number of returns, a clerk proposed putting a checklist of required signatures on the front page.", "반송 건수를 줄이기 위해 담당 직원이 첫 쪽에 필수 서명 확인표를 넣자고 제안했다."],
  ],
  [
    ["At the art school, students frequently bought new paint while half-full containers of the same color stood unused in other rooms.", "미술학교 학생들은 다른 교실에 같은 색 물감이 절반이나 남아 있는데도 새 물감을 자주 샀다."],
    ["One student saw a chance to reduce this waste and proposed a common shelf for leftover paint.", "한 학생이 이런 낭비를 줄일 수 있다고 보고 남은 물감을 모아 두는 공용 선반을 제안했다."],
  ],
  [
    ["Visitors to the lake often missed the last ferry because the posted departure times could be seen only at the dock.", "호수 방문객들은 선착장에서만 게시된 출발 시각을 볼 수 있어 마지막 배를 놓치곤 했다."],
    ["To give walkers more warning, a ranger recommended displaying the final departure time at the start of each trail as well.", "산책객들이 더 일찍 알 수 있도록 관리원이 각 산책로 입구에도 마지막 출발 시각을 게시하자고 제안했다."],
  ],
  [
    ["Residents rarely reported broken streetlights because describing the exact location of a lamp over the phone was surprisingly difficult.", "가로등의 정확한 위치를 전화로 설명하기가 의외로 어려워 주민들이 고장 신고를 거의 하지 않았다."],
    ["An engineer suggested solving the problem by attaching a short identification number to every pole at eye level.", "한 기술자는 기둥마다 눈높이에 짧은 식별 번호를 붙여 이 문제를 해결하자고 제안했다."],
  ],
  [
    ["A local pool lost many adult beginners who felt uncomfortable practicing next to experienced swimmers in the same lane.", "지역 수영장에서는 같은 레인에서 숙련된 수영인 옆에서 연습하는 것을 부담스러워하는 성인 초보자들이 많이 그만뒀다."],
    ["An instructor therefore proposed reserving one lane for these beginners during the first hour of public swimming.", "이에 한 강사가 자유 수영 첫 한 시간 동안 이 초보자들을 위해 한 레인을 따로 배정하자고 제안했다."],
  ],
  [
    ["The community newspaper received few letters from teenagers, even though many of its articles concerned young people.", "지역 신문에는 청소년 관련 기사가 많았지만 청소년 독자가 보낸 편지는 거의 없었다."],
    ["To encourage those readers to respond, an editor suggested accepting short voice messages in addition to written letters.", "그 독자들의 참여를 늘리려고 한 편집자는 편지 외에 짧은 음성 메시지도 받자고 제안했다."],
  ],
  [
    ["New tenants in a large apartment complex kept putting cardboard in the wrong bin because the labels had faded in the sun.", "큰 아파트 단지에서 안내 표시가 햇볕에 바래 새 입주자들이 자꾸 판지를 잘못된 수거함에 넣었다."],
    ["The manager recommended replacing these labels with metal plates bearing a picture of an item that belonged in each bin.", "관리자는 이 표시를 각 수거함에 들어갈 물건의 그림이 새겨진 금속판으로 교체하자고 권했다."],
  ],
  [
    ["Visitors at the district office struggled to hear their numbers called over the noise of the crowded waiting area.", "구청 방문객들은 복잡한 대기 공간의 소음 때문에 자신의 번호를 부르는 소리를 듣기 어려웠다."],
    ["A receptionist proposed displaying those numbers on a screen that could be seen from every seat in the room.", "한 접수 직원이 대기실 어느 자리에서나 보이는 화면에 그 번호들을 표시하자고 제안했다."],
  ],
  [
    ["The public garden attracted many photographers, some of whom stepped on young plants while trying to get a better angle.", "공공 정원에는 많은 사진가가 왔고 그중 일부는 더 나은 각도를 찾다가 어린 식물을 밟았다."],
    ["To protect the plants without banning photography, a gardener suggested marking safe spots that offered a clear view.", "정원사는 촬영을 금지하지 않고 식물을 보호하기 위해 시야가 좋은 안전한 지점을 표시하자고 제안했다."],
  ],
];

const trials: Pair[] = [
  ["A committee approved a trial of this idea on condition that staff keep a daily record of any unexpected difficulties.", "위원회는 직원들이 예상하지 못한 어려움을 매일 기록하는 조건으로 이 아이디어의 시범 운영을 승인했다."],
  ["Rather than adopt the proposal permanently, the director arranged for a brief test and invited regular users to comment on it.", "책임자는 제안을 영구 채택하는 대신 단기간 시험해 보고 평소 이용자들에게 의견을 달라고 했다."],
  ["The board agreed to put this suggestion into practice for a month, with volunteers observing how people responded to the change.", "위원회는 이 제안을 한 달간 실행하고 자원봉사자들이 변화에 대한 사람들의 반응을 관찰하기로 했다."],
  ["This recommendation received enough support for a small experiment. An independent observer visited several times to document the results.", "이 방안은 소규모 실험을 할 만큼 지지를 얻었다. 독립적인 관찰자가 여러 차례 찾아와 결과를 기록했다."],
  ["At first the managers doubted that the proposed change would help, but they agreed to try it during the busiest part of the year.", "처음에 관리자들은 제안된 변화가 도움이 될지 의심했지만 연중 가장 바쁜 시기에 시험하기로 했다."],
  ["To judge whether the idea was practical, staff introduced it temporarily and measured the time they spent dealing with complaints.", "직원들은 그 아이디어가 실용적인지 판단하기 위해 임시로 도입하고 불만 처리에 들인 시간을 측정했다."],
  ["An anonymous vote on the suggestion resulted in a decision to run a pilot, funded entirely from the existing budget.", "그 제안을 무기명 표결에 부친 결과 기존 예산만으로 시범 사업을 진행하기로 했다."],
  ["Supporters of this approach obtained permission to try it for a limited period. They asked an outside team to assess its effects.", "이 접근법의 지지자들은 기간을 한정해 시험할 허가를 얻었다. 이들은 외부 팀에 효과 평가를 의뢰했다."],
  ["The planning team tested the proposal on a temporary basis, comparing the experience of first-time visitors with that of returning users.", "기획팀은 새로 온 사람들과 기존 이용자들의 경험을 비교하며 이 제안을 임시로 시험했다."],
  ["After a lively debate about the suggestion, the staff launched a trial and kept the old procedure available in case it was needed again.", "제안에 관한 활발한 논의를 거쳐 직원들은 시범 운영을 시작하고 필요할 경우에 대비해 기존 방식도 다시 쓸 수 있게 해 두었다."],
];

const verdicts: Pair[] = [
  ["By the end of the trial, the original problem had become rare enough for the board to make the change permanent.", "시범 운영이 끝날 무렵 처음 문제가 드물어져 위원회는 변경 사항을 정식으로 채택했다."],
  ["The results of the test were encouraging, yet the director wanted evidence from another season before making a lasting commitment.", "시험 결과는 고무적이었지만 책임자는 장기적인 결정을 내리기 전에 다른 계절의 근거도 보고 싶어 했다."],
  ["When the pilot ended, the improvement proved too small to justify the cost. The team went back to the previous arrangement.", "시범 운영이 끝나자 개선 폭이 비용을 정당화하기에는 너무 작다는 점이 드러났다. 담당자들은 이전 방식으로 돌아갔다."],
  ["The trial revealed an unexpected benefit. Staff spent less time answering routine questions and had more time to deal with unusual requests.", "시범 운영에서 뜻밖의 이점이 드러났다. 직원들은 일상적인 질문에 답하는 시간이 줄어 특이한 요청을 처리할 시간이 늘었다."],
  ["At the end of the test, most participants favored keeping the change, although several called for clearer instructions on how it worked.", "시험이 끝났을 때 대부분의 참가자가 변화를 유지하는 데 찬성했지만 몇 명은 이용 방법을 더 명확히 안내해 달라고 했다."],
  ["Once the trial was over, a review of the evidence showed that the new arrangement helped newcomers more than regular users.", "시범 운영이 끝난 뒤 근거를 검토해 보니 새 방식은 기존 이용자보다 처음 온 사람에게 더 도움이 되었다."],
  ["The pilot produced mixed results, so the committee extended it instead of immediately choosing between the new arrangement and the old one.", "시범 운영의 결과가 엇갈려 위원회는 새 방식과 옛 방식 중 하나를 즉시 고르는 대신 시범 운영을 연장했다."],
  ["After the test, complaints rose again as soon as the old arrangement returned. This persuaded a majority to restore the new one.", "시험 뒤 옛 방식으로 돌아가자마자 불만이 다시 늘었다. 이에 다수는 새 방식을 다시 도입하자는 쪽으로 돌아섰다."],
  ["The final evaluation of the trial found that the problem had declined on weekdays but persisted on especially crowded days.", "시범 운영을 최종 평가한 결과 평일에는 문제가 줄었지만 특히 붐비는 날에는 여전히 남아 있었다."],
  ["As soon as the experiment ended, a neighboring district requested a copy of the results before deciding whether to adopt a similar solution.", "실험이 끝나자마자 인근 지역은 비슷한 해결책의 채택 여부를 결정하기 전에 결과 사본을 요청했다."],
];

type Claim = [supported: string, contradicted: string];

const issues: [Claim, Claim][] = [
  [["진료소의 두 창구는 겉모습이 같았다.", "두 창구는 처음부터 모양이 확연히 달랐다."], ["간호사는 번호표에도 도형을 넣자고 했다.", "간호사는 색이 다른 의자로 창구를 구별하자고 했다."]],
  [["읽을 생각이 바뀐 사람의 책도 예약 서가에 남아 있었다.", "예약 도서는 대출 의사와 관계없이 곧바로 일반 서가로 돌아갔다."], ["사서는 알림을 받으면 예약을 취소할 수 있도록 하자고 했다.", "사서는 취소를 막기 위해 알림을 없애자고 했다."]],
  [["사람들이 좁은 그늘에 몰렸다.", "기다리는 사람은 대부분 그늘을 피했다."], ["운전기사는 지붕 아래로 벤치를 옮기자고 했다.", "운전기사는 기존 지붕을 철거하자고 했다."]],
  [["조리법을 몰라 구매를 꺼리는 손님이 있었다.", "손님들은 조리법은 잘 알지만 높은 가격이 문제라고 했다."], ["제안된 방안은 해당 채소 옆에 조리법을 붙이는 것이었다.", "농가는 낯선 채소 판매를 중단하자고 했다."]],
  [["자녀의 반을 찾는 학부모들이 출입구를 막곤 했다.", "학생 수가 적어 학부모들이 자녀를 금방 찾았다."], ["교사는 운동장의 만남 장소를 반별로 구분하자고 했다.", "교사는 모든 반이 출입구 한 곳에서 만나자고 했다."]],
  [["폐관 직전 한 시간의 관람객은 적었다.", "폐관 직전이 하루 중 가장 붐볐다."], ["안내원은 퇴근길에 참여할 만한 프로그램을 제안했다.", "안내원은 개관 직후 학생 단체를 위한 투어를 제안했다."]],
  [["마지막 쪽의 서명이 빠진 신청서가 많았다.", "첫 쪽에 잘못된 주소를 쓴 것이 반송 원인이었다."], ["직원은 첫 쪽에 확인표를 두자고 했다.", "직원은 마지막 쪽의 서명 요건을 없애자고 했다."]],
  [["다른 교실의 물감이 남아도 새 물감을 사는 경우가 잦았다.", "다른 교실의 물감을 모두 써야 새 물감을 살 수 있었다."], ["한 학생이 남은 물감을 공유하자고 했다.", "한 학생이 남은 물감을 즉시 폐기하자고 했다."]],
  [["기존 시간표는 선착장에서만 볼 수 있었다.", "기존 시간표는 산책로 어디에서나 볼 수 있었다."], ["관리원은 산책로 입구에서도 막배 시간을 알리자고 했다.", "관리원은 배의 출발을 한 시간 늦추자고 했다."]],
  [["가로등 위치를 전화로 설명하기 어려웠다.", "주민들이 고장 신고를 자주 해 전화가 폭주했다."], ["기술자는 기둥 눈높이에 번호를 붙이자고 했다.", "기술자는 가로등 꼭대기에 거리 이름을 적자고 했다."]],
  [["숙련자와 연습하는 것을 부담스러워한 초보자가 있었다.", "초보자들은 숙련자와 연습할 기회가 없어서 떠났다."], ["강사는 자유 수영 첫 시간에 초보자 전용 레인을 제안했다.", "강사는 자유 수영을 숙련자 전용으로 바꾸자고 했다."]],
  [["청소년 관련 기사는 많아도 청소년의 편지는 드물었다.", "청소년의 독자 편지는 많았지만 관련 기사가 거의 없었다."], ["편집자는 독자 편지 외에 음성도 받자고 했다.", "편집자는 서면 의견을 아예 받지 않기로 제안했다."]],
  [["햇볕에 바랜 표시로 분리배출에 혼선이 생겼다.", "표시가 선명했지만 수거함이 자주 옮겨져 혼선이 생겼다."], ["관리자는 물건 그림을 새긴 금속판을 제안했다.", "관리자는 수거함의 모든 그림과 글자를 없애자고 했다."]],
  [["대기 공간의 소음 때문에 호출을 듣기 힘들었다.", "방문객들이 안내 화면의 글씨가 작아 번호를 읽지 못했다."], ["접수 직원은 어느 자리에서도 번호를 볼 수 있게 하자고 했다.", "접수 직원은 번호 호출 대신 이름을 크게 부르자고 했다."]],
  [["사진을 찍다가 어린 식물을 밟는 사람이 있었다.", "사진 촬영 금지 후 정원에 방문객이 전혀 없었다."], ["정원사는 촬영을 허용하되 안전한 지점을 표시하자고 했다.", "정원사는 정원 내 모든 촬영을 금지하자고 했다."]],
];

const trialClaims: Claim[] = [
  ["시범 운영 조건에 날마다 어려움을 기록하는 일이 포함되었다.", "위원회는 문제가 생겨도 일지를 작성하지 말라고 했다."],
  ["책임자는 단기 시험에 대한 기존 이용자의 의견을 구했다.", "책임자는 기존 이용자를 시험 평가에서 배제했다."],
  ["자원봉사자들은 한 달간 운영하는 방안에 대한 반응을 관찰했다.", "위원회가 정한 첫 시험 기간은 일 년이었다."],
  ["독립적인 관찰자가 현장을 여러 차례 찾았다.", "결과를 기록한 관찰자는 단 한 번만 방문했다."],
  ["관리자들은 가장 바쁜 시기에 시험해 보기로 했다.", "관리자들은 한산한 시기에만 시험하기로 했다."],
  ["직원들은 불만 처리에 걸리는 시간을 쟀다.", "직원들은 불만 처리 시간을 측정하지 않기로 했다."],
  ["시범 사업에는 기존 예산만 사용했다.", "새 보조금을 받은 뒤에야 시범 사업을 시작했다."],
  ["외부 팀에 효과 평가를 요청했다.", "평가는 내부 지지자들만 맡기로 했다."],
  ["기획팀은 처음 온 사람과 기존 이용자의 경험을 비교했다.", "기획팀은 신규 이용자의 경험만 조사했다."],
  ["시험 기간 중에도 기존 방식으로 돌아갈 여지를 남겼다.", "시험을 시작하자마자 기존 방식을 다시 쓸 수 없게 했다."],
];

const verdictClaims: Claim[] = [
  ["위원회는 개선 효과를 보고 변경을 정식 채택했다.", "위원회는 문제가 더 심해져 새 방식을 폐기했다."],
  ["책임자는 다른 계절의 자료도 확인하려 했다.", "책임자는 다른 계절을 살펴볼 필요 없이 바로 결정했다."],
  ["비용에 비해 개선이 미미해 예전 방식으로 돌아갔다.", "효과가 비용을 크게 웃돌아 새 방식을 영구 채택했다."],
  ["일상적인 질문에 쓰는 시간이 줄었다.", "일상적인 질문에 답하는 시간이 오히려 늘어났다."],
  ["여러 참가자가 더 명확한 설명을 원했다.", "참가자 대다수가 새 방식의 폐지를 원했다."],
  ["새 방식은 기존 이용자보다 처음 온 사람에게 더 유리했다.", "새 방식은 처음 온 사람보다 기존 이용자에게 더 유리했다."],
  ["결과가 엇갈려 시범 기간을 연장했다.", "위원회는 시험을 연장하지 않고 새 방식을 즉시 확정했다."],
  ["옛 방식으로 돌아가자 불만이 다시 늘었다.", "예전 방식으로 돌아가자 불만이 완전히 사라졌다."],
  ["특히 사람이 많은 날에는 문제가 남아 있었다.", "혼잡한 날의 문제가 완전히 사라졌다고 평가했다."],
  ["이웃 지역이 시험 결과를 요청했다.", "이웃 지역은 결과를 보기 전에 똑같은 방식을 이미 도입했다."],
];

type Rule = [description: Pair, claim: Claim];

const contests: Rule[] = [
  [
    ["For the harbor festival, design a flag that a child could draw from memory. Use no more than three colors and avoid written words entirely.", "항구 축제에 쓸 깃발을 어린이도 기억해 그릴 수 있도록 디자인해 주세요. 색은 세 가지 이내로 쓰고 글자는 전혀 넣지 마세요."],
    ["깃발에는 글자를 넣을 수 없다.", "깃발에는 세 가지 이상의 색과 축제 이름이 필수다."],
  ],
  [
    ["To mark the station's anniversary, submit a photograph taken from a train window. The image should show a change in the landscape along the route.", "역 개통 기념으로 열차 창밖을 찍은 사진을 보내 주세요. 노선을 따라 달라지는 풍경을 사진에 담아야 합니다."],
    ["열차 안에서 창밖의 풍경을 촬영하는 과제다.", "승강장에서 정차한 열차를 찍어야 한다."],
  ],
  [
    ["Our library is seeking a poster that encourages adults to read aloud to children. The design must still be clear when reduced to the size of a postcard.", "도서관은 어른들이 아이에게 책을 읽어 주도록 권하는 포스터를 공모합니다. 엽서 크기로 줄여도 내용이 선명해야 합니다."],
    ["포스터는 엽서 크기로 축소해도 알아보기 쉬워야 한다.", "어린이가 혼자 조용히 책 읽는 습관을 홍보하는 공모전이다."],
  ],
  [
    ["We invite young filmmakers to tell a story about kindness in a minute or less. The film must communicate its message without spoken dialogue.", "젊은 영화인들을 대상으로 친절에 관한 1분 이내의 이야기를 공모합니다. 영화는 말로 주고받는 대화 없이 메시지를 전달해야 합니다."],
    ["대사 없이도 뜻이 전달되는 영화여야 한다.", "영화는 반드시 1분을 넘고 대화가 포함되어야 한다."],
  ],
  [
    ["Our public gardens need a sign explaining why some autumn leaves remain on the ground. Show how fallen leaves can shelter insects through the winter.", "공공 정원에서는 일부 낙엽을 땅에 남기는 이유를 설명할 표지판이 필요합니다. 낙엽이 겨울 동안 곤충을 어떻게 보호하는지 보여 주세요."],
    ["낙엽이 곤충에게 하는 역할을 알려야 한다.", "모든 낙엽을 즉시 치우라고 촉구하는 표지판을 모집한다."],
  ],
  [
    ["The city is collecting short poems for the backs of bus tickets. Capture a moment from an ordinary journey in no more than four lines.", "시에서는 버스표 뒷면에 실을 짧은 시를 모읍니다. 일상 속 이동의 한순간을 네 줄 이내로 담아 주세요."],
    ["일상의 이동을 그린 네 줄 이하의 시를 모집한다.", "관광지를 소개하는 다섯 줄 이상의 시를 모집한다."],
  ],
  [
    ["Can you turn food scraps into a picture of your favorite animal? Make your picture from materials that would otherwise be discarded, then send a photograph of it.", "남은 식재료로 좋아하는 동물을 그릴 수 있나요? 버려질 재료로 그림을 만든 다음 사진을 찍어 보내 주세요."],
    ["버려질 재료로 만든 동물 그림을 사진으로 제출한다.", "재료로 만든 작품 실물을 반드시 우편으로 보내야 한다."],
  ],
  [
    ["Our fire department seeks a comic strip showing a family choosing a meeting place outside their home. Tell the whole story in exactly six panels.", "소방서에서 가족이 집 밖의 집결 장소를 정하는 모습을 그린 만화를 모집합니다. 이야기를 정확히 여섯 칸에 담아 주세요."],
    ["만화는 정확히 여섯 칸으로 구성해야 한다.", "칸 수와 무관하게 집 안의 대피 장소를 묘사하면 된다."],
  ],
  [
    ["Design a bookmark that doubles as a guide to the local night sky. Include at least two groups of stars visible without a telescope in spring.", "동네 밤하늘 안내서로도 쓸 수 있는 책갈피를 디자인하세요. 봄철에 망원경 없이 볼 수 있는 별 무리를 최소 두 개 넣으세요."],
    ["봄에 맨눈으로 보이는 별 무리가 두 개 이상 필요하다.", "망원경으로만 관찰할 수 있는 별을 한 개만 넣어야 한다."],
  ],
  [
    ["The language center is looking for an illustrated guide to a local expression that puzzles visitors. Show both its literal meaning and the way residents actually use it.", "언어센터는 방문객들이 어려워하는 지역 표현의 그림 안내서를 모집합니다. 말 그대로의 뜻과 주민들이 실제로 쓰는 방식을 모두 보여 주세요."],
    ["지역 표현의 문자적 의미와 실제 쓰임이 모두 필요하다.", "지역 표현의 문자적 뜻은 제외해야 한다."],
  ],
  [
    ["Help us choose a new emblem for the riverside trail. It should represent a species native to the area and work equally well in color and in black and white.", "강변 산책로의 새 상징을 고르는 데 참여해 주세요. 지역 토종 생물을 표현하고 컬러와 흑백에서 모두 잘 보여야 합니다."],
    ["흑백으로도 잘 보이는 지역 토종 생물을 소재로 삼는다.", "지역에 없는 외래 생물을 컬러로만 표현해야 한다."],
  ],
  [
    ["Submit an original board game about planning a neighborhood. A full game should take less than half an hour and require nothing more than paper and a pencil.", "동네 계획을 주제로 직접 만든 보드게임을 제출하세요. 한 판에 30분 미만이 걸리며 종이와 연필만으로 진행할 수 있어야 합니다."],
    ["종이와 연필만으로 30분 미만에 한 판을 끝낼 수 있어야 한다.", "한 판이 30분 이상 걸리는 게임만 받는다."],
  ],
  [
    ["Our radio station wants an audio portrait of the city before sunrise. Record the sounds of three different places without adding any music or narration.", "방송국은 해 뜨기 전 도시의 모습을 소리로 담은 작품을 찾습니다. 음악이나 해설을 덧붙이지 말고 서로 다른 세 장소의 소리를 녹음하세요."],
    ["세 곳의 소리 외에 별도 음악이나 해설을 덧붙이면 안 된다.", "녹음 장소마다 별도 음악과 설명을 넣어야 한다."],
  ],
  [
    ["The market association invites cooks to develop a recipe that uses two vegetables grown in the district. It must be possible to prepare the dish without an oven.", "시장 상인회에서는 지역에서 재배한 채소 두 가지를 활용한 조리법을 공모합니다. 오븐 없이도 만들 수 있는 요리여야 합니다."],
    ["지역 채소 두 가지로 오븐 없이 만들 수 있는 요리가 대상이다.", "오븐으로 굽는 단계가 반드시 있어야 한다."],
  ],
  [
    ["Enter our design challenge by drawing a bench that two strangers could share comfortably. Show where each person could put a bag without blocking the path.", "모르는 두 사람이 편하게 함께 앉을 수 있는 벤치를 그려 디자인 공모전에 참여하세요. 통행을 방해하지 않고 각자 가방을 둘 곳도 표시해 주세요."],
    ["설계도에는 길을 막지 않는 가방 보관 공간도 표시해야 한다.", "한 사람만 앉는 벤치에 가방을 둘 공간은 생략해야 한다."],
  ],
];

const entrantRules: Rule[] = [
  [
    ["You may enter as an individual or as a team, but not both. Every team must choose one member to receive messages on its behalf.", "개인 또는 팀으로 참가할 수 있지만 두 방식으로 동시에 참가할 수는 없습니다. 각 팀은 연락을 받을 대표 한 사람을 정해야 합니다."],
    ["개인으로 응모한 사람은 팀으로 중복 참가할 수 없다.", "개인 참가자도 팀을 만들어 한 번 더 응모할 수 있다."],
  ],
  [
    ["This round is open to people who have never won a prize in this competition. A previous attempt without an award does not make you ineligible.", "이번에는 이 대회에서 수상한 적이 없는 분이 참가할 수 있습니다. 전에도 참가했지만 수상하지 못했다면 자격을 잃지 않습니다."],
    ["과거에 참가했어도 수상하지 않았다면 다시 도전할 수 있다.", "이전 참가자는 수상 여부와 관계없이 모두 제외된다."],
  ],
  [
    ["If you live outside the district but attend school here, you are eligible. Please attach a current school document instead of proof of residence.", "다른 지역에 살아도 이 지역 학교에 다닌다면 참가할 수 있습니다. 거주 증명서 대신 현재 재학 중이라는 서류를 첨부하세요."],
    ["다른 지역 거주자라도 관내 학교 재학을 증명하면 참가할 수 있다.", "관내 학교에 다니더라도 다른 지역에 살면 응모할 수 없다."],
  ],
  [
    ["There is no minimum age. Entrants under sixteen must obtain a parent's consent, while anyone aged sixteen or above may sign the form independently.", "최저 연령은 없습니다. 16세 미만은 부모의 동의를 받아야 하며 16세 이상은 스스로 양식에 서명할 수 있습니다."],
    ["만 16세라면 부모의 동의 없이 서명할 수 있다.", "만 16세까지는 예외 없이 부모의 동의가 필요하다."],
  ],
  [
    ["People employed by the organizing committee may not enter. Their relatives may participate, provided that no committee employee has helped them produce the work.", "조직위원회 직원은 참가할 수 없습니다. 직원의 친척은 위원회 직원의 도움 없이 작품을 만든 경우에 한해 참가할 수 있습니다."],
    ["위원회 직원의 도움을 받지 않은 친척은 참가할 수 있다.", "위원회 직원의 친척은 도움을 받지 않았어도 참가할 수 없다."],
  ],
  [
    ["We accept work from beginners and professionals in separate categories. Choose the professional category if you have ever been paid to produce similar work.", "초보자와 전문가의 작품은 별도 부문으로 접수합니다. 비슷한 작업으로 보수를 받은 적이 있으면 전문가 부문을 선택하세요."],
    ["비슷한 작업으로 보수를 받은 이력이 있으면 전문가 부문을 선택한다.", "전문가도 초보자와 같은 부문에서만 경쟁한다."],
  ],
  [
    ["Each entrant may send two different works. Only the first two received will be considered, so sending a third will not replace either of the earlier ones.", "서로 다른 두 작품까지 제출할 수 있습니다. 먼저 받은 두 작품만 심사하므로 세 번째 작품으로 이전 작품을 교체할 수 없습니다."],
    ["세 번째로 보낸 작품은 앞의 두 작품을 대체하지 않는다.", "세 작품을 보내면 가장 먼저 도착한 작품이 제외된다."],
  ],
  [
    ["We accept only work that has not been made public. Sharing an early version privately with a teacher for advice does not count as publication.", "공개된 적이 없는 작품만 받습니다. 조언을 얻고자 초안을 교사와 개인적으로 공유한 것은 공개로 보지 않습니다."],
    ["교사에게 개인적으로 초안을 보여 조언을 구한 작품은 응모할 수 있다.", "교사에게만 비공개로 초안을 보인 경우도 발표작으로 간주한다."],
  ],
  [
    ["All entries must be original. If you refer to a source for inspiration, mention it on the application form rather than on the work itself.", "모든 출품작은 창작물이어야 합니다. 참고한 자료가 있다면 작품 자체가 아닌 신청서에 출처를 밝혀 주세요."],
    ["참고 자료의 출처는 신청서에 적도록 한다.", "참고 자료의 출처를 작품에만 표시해야 한다."],
  ],
  [
    ["Entries must arrive through our online system. Those without a computer can use a terminal at the library, where an assistant will help with the upload.", "작품은 온라인 시스템으로 제출해야 합니다. 컴퓨터가 없는 분은 도서관 단말기를 이용할 수 있으며 담당자가 업로드를 도와드립니다."],
    ["컴퓨터가 없다면 도서관에서 온라인 제출을 도와준다.", "컴퓨터가 없는 참가자는 반드시 우편으로 제출해야 한다."],
  ],
];

const judging: Rule[] = [
  [
    ["Only the judges will see the complete set of entries. The public will vote on a selection of five finalists to choose the winner.", "전체 출품작은 심사위원만 봅니다. 심사로 추린 최종 후보 다섯 작품 중 일반인 투표로 우승작을 정합니다."],
    ["최종 다섯 후보 중 우승작을 정하는 사람은 일반 투표자들이다.", "일반 투표로 다섯 후보를 뽑고 심사위원이 우승작을 정한다."],
  ],
  [
    ["The winner may choose either a cash prize or a course of equal value. The choice must be made before the awards ceremony.", "우승자는 상금과 같은 금액의 강좌 중 하나를 고를 수 있습니다. 시상식 전에 선택을 마쳐야 합니다."],
    ["우승자는 시상식 전에 상금과 강좌 중 하나를 선택해야 한다.", "우승자는 시상식이 끝난 뒤에 상금과 강좌를 모두 받는다."],
  ],
  [
    ["The jury will not award first place if no entry meets its standard. In that case the prize money will be carried over to next year.", "기준을 충족한 작품이 없으면 심사위원단은 1등을 선정하지 않습니다. 이 경우 상금은 내년으로 이월합니다."],
    ["작품이 기준에 못 미치면 1등 상금을 내년으로 넘길 수 있다.", "기준 충족 여부와 관계없이 1등 상금은 올해 반드시 지급한다."],
  ],
  [
    ["Entrants retain ownership of their work. We will seek separate permission to use selected pieces in promotional materials after the competition has ended.", "작품의 소유권은 참가자에게 남습니다. 대회가 끝난 뒤 선정작을 홍보 자료에 쓰려면 별도로 허락을 받습니다."],
    ["선정작을 홍보에 쓰려면 주최 측은 별도 허락을 받아야 한다.", "선정과 동시에 작품 소유권은 주최 측에 넘어간다."],
  ],
  [
    ["Finalists will receive an invitation to discuss their work online. The interview is optional, and declining it will not reduce the score awarded by the judges.", "최종 후보는 온라인으로 작품 이야기를 나누자는 초대를 받습니다. 면담은 선택 사항이며 거절해도 심사 점수는 깎이지 않습니다."],
    ["최종 후보가 면담을 거절해도 감점되지 않는다.", "최종 후보가 온라인 면담에 빠지면 감점된다."],
  ],
  [
    ["The winning work will be announced in our monthly bulletin. A public exhibition featuring all shortlisted entries will open two weeks after the announcement.", "우승작은 월간 소식지에 발표합니다. 모든 최종 후보 작품을 소개하는 공개 전시회는 발표 2주 뒤에 시작합니다."],
    ["최종 후보들의 작품은 우승작 발표 2주 뒤부터 전시된다.", "전시회가 끝나고 2주 뒤에야 우승작이 발표된다."],
  ],
  [
    ["The panel will select one winner, but an additional award will go to the most inventive use of the theme. One entry can receive both honors.", "심사단이 우승작 한 편을 선정하고 주제를 가장 창의적으로 활용한 작품에 특별상을 줍니다. 한 작품이 두 상을 모두 받을 수 있습니다."],
    ["우승작도 주제 활용에 대한 특별상을 받을 수 있다.", "우승작은 특별상 대상에서 자동으로 제외된다."],
  ],
  [
    ["We will send a brief assessment to every entrant after judging. Requests for more detailed comments must reach our office within a week of that message.", "심사 후 모든 참가자에게 짧은 평가를 보냅니다. 더 자세한 의견을 원한다면 그 메시지를 받은 뒤 일주일 안에 사무실로 요청해야 합니다."],
    ["수상하지 못한 참가자도 기본적인 평가를 받는다.", "심사에 대한 간단한 의견은 수상자에게만 제공된다."],
  ],
  [
    ["Two judges will assess each entry without seeing the other's score. Only when their scores differ by more than ten points will a third judge be called in.", "두 심사위원은 서로의 점수를 보지 않고 작품을 평가합니다. 점수 차가 10점을 초과할 때만 세 번째 심사위원을 부릅니다."],
    ["두 점수가 정확히 10점 차이라면 추가 심사위원을 부르지 않는다.", "두 점수의 차이가 정확히 10점이면 세 번째 심사위원을 부른다."],
  ],
  [
    ["We will notify winners by email before releasing their names. If a winner wishes to remain anonymous, we will publish a chosen nickname instead.", "이름을 공개하기 전에 수상자에게 이메일로 알립니다. 익명을 원하면 선택한 별명으로 대신 발표합니다."],
    ["이름을 공개하고 싶지 않은 수상자는 별명을 쓸 수 있다.", "수상자는 예외 없이 실명이 먼저 공개된 뒤에 연락을 받는다."],
  ],
];

const submission: Rule[] = [
  [["We close registration at noon on Friday, not at the end of that day.", "금요일이 끝날 때까지가 아니라 정오까지만 접수합니다."], ["금요일 오후에 접수를 시도하면 이미 늦다.", "금요일 오후 5시에도 접수가 가능하다."]],
  [["Every entry will receive a reference number. Keep it in case you need to contact us.", "모든 출품작에는 접수 번호가 부여됩니다. 문의에 대비해 번호를 보관하세요."], ["문의할 때를 위해 접수 번호를 보관하도록 한다.", "수상작에만 접수 번호가 발급된다."]],
  [["There is no entry fee, even for those living outside the city center.", "도심 밖에 사는 사람도 참가비가 없습니다."], ["도심 외곽 거주자에게도 참가비를 받지 않는다.", "도심 밖 거주자에게만 참가비가 부과된다."]],
  [["Keep your name off the work itself so the judges can assess it anonymously.", "익명 심사를 위해 작품 자체에는 이름을 표시하지 마세요."], ["심사에 앞서 작품에 응모자의 이름을 표시하지 않도록 한다.", "작품 첫 부분에 실명을 써야 심사를 받을 수 있다."]],
  [["Once judging begins, you will no longer be able to withdraw your entry.", "일단 심사가 시작되면 출품을 철회할 수 없습니다."], ["심사가 시작되면 출품을 취소할 수 없다.", "심사 도중에도 참가자가 원하면 언제든 출품을 철회할 수 있다."]],
  [["We will acknowledge receipt within two working days. Contact us if no message arrives by then.", "근무일 기준 이틀 이내에 접수 사실을 알립니다. 그때까지 소식이 없다면 문의하세요."], ["근무일 기준 이틀이 지나도록 접수 연락이 없으면 문의하도록 한다.", "접수 확인 연락은 심사가 끝나고 한 달 뒤에만 보낸다."]],
  [["Send a brief description with your entry, using no more than fifty words.", "50단어 이내의 간단한 설명을 작품과 함께 보내세요."], ["작품 설명은 최대 50단어까지 허용된다.", "작품 설명은 반드시 50단어를 초과해야 한다."]],
  [["Late entries cannot be accepted, even if the delay results from a technical problem.", "기술상의 문제로 늦어져도 마감 후에는 접수하지 않습니다."], ["기술적 문제가 있어도 마감 시간을 지켜야 한다.", "기기 고장으로 인한 지연은 마감 규정에서 예외로 인정한다."]],
  [["Check your file carefully, as we cannot accept a corrected version after the deadline.", "마감 뒤에는 수정본을 받지 않으니 파일을 꼼꼼히 확인하세요."], ["마감이 지나면 수정본을 받지 않는다.", "마감 뒤에도 수정본을 한 차례 제출할 수 있다."]],
  [["We have extended the original deadline by one week at the request of several schools.", "여러 학교의 요청에 따라 기존 마감일을 일주일 연장했습니다."], ["마감은 당초 예정보다 일주일 늦춰졌다.", "여러 학교의 요청으로 마감일을 일주일 앞당겼다."]],
];

// A topic returns after 15 batches with a different rule and outcome.
// The ten passes through a topic use every development and every ending once.
function parts(index: number) {
  const topic = index % 15;
  const pass = Math.floor(index / 15);
  const middle = (topic + 3 * pass) % 10;
  const end = (middle + 2 * topic + Math.floor(topic / 5)) % 10;
  return { topic, middle, end, pass };
}

function question(seed: number, type: string, prompt: string, options: string[], explanation: string) {
  const choices = [...options];
  for (let i = choices.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return { type, prompt, choices, answer: choices.indexOf(options[0]), explanation };
}

function passage(lines: Pair[], ...questions: ReturnType<typeof question>[]) {
  return {
    passage: lines.map(([text]) => text).join(" "),
    translation: lines.map(([, ko]) => ko).join(" "),
    questions,
  };
}

function notice(series: Series, index: number, double: boolean) {
  const { topic, middle, end, pass } = parts(index);
  const [name, text, korean, heading, trap] = series.openings[topic];
  const a = series.developments[middle];
  const b = series.endings[end];
  const seed = index * 7237;
  const title = question(seed, "제목", "윗글의 제목으로 가장 적절한 것은?", [
    heading, trap, series.openings[(topic + 1 + middle) % 15][3],
    series.openings[(topic + 11 + pass % 4) % 15][4],
  ], `${korean} 이 내용을 요약한 제목은 “${heading}”이다.`);
  const pickA = (topic + pass) % 2 === 0;
  const focus = pickA ? a : b;
  const bank = pickA ? series.developments : series.endings;
  const position = pickA ? middle : end;
  const detail = question(seed + 1601, "내용 일치", pickA ? series.middlePrompt : series.finalPrompt, [
    focus[2], focus[3], bank[(position + 1 + topic % 4) % 10][2],
    bank[(position + 5 + Math.floor(topic / 4)) % 10][3],
  ], `${focus[1]} 따라서 ${focus[2]}`);
  const words = question(seed + 2213, "문맥 어휘",
    `문맥상 ‘${a[4]}’, ‘${b[4]}’의 의미를 순서대로 바르게 연결한 것은?`,
    [a[5], a[6 + topic % 2]].flatMap((first) =>
      [b[5], b[6 + Math.floor(topic / 2) % 2]].map((second) => first + " — " + second)),
    `‘${a[4]}’의 뜻은 ‘${a[5]}’, ‘${b[4]}’의 뜻은 ‘${b[5]}’이다. ${a[1]} ${b[1]}`);
  const inference = question(seed + 3329, "추론",
    `‘${name}’ 관련 글을 읽고 두 가지 사항을 모두 바르게 이해한 것은?`,
    [a[2], a[3]].flatMap((first) => [b[2], b[3]].map((second) => first + " " + second)),
    `${a[1]} ${b[1]}`);
  const mode = (topic + pass + Math.floor(pass / 4)) % 4;
  const tasks = double
    ? [[title, detail], [words, detail], [title, inference], [words, inference]][mode]
    : [[detail], [words], [inference], [title]][mode];
  return passage([[text, korean], [a[0], a[1]], [b[0], b[1]]], ...tasks);
}

function checkFacts(index: number, lines: Pair[], claims: Claim[]) {
  const { topic, pass } = parts(index);
  const target = (topic + 3 * pass) % 4;
  const negative = (Math.floor(topic / 4) + pass + target) % 2 === 0;
  const order = [target, (target + 1) % 4, (target + 2) % 4, (target + 3) % 4];
  const options = order.map((n) => claims[n][Number((n === target) === negative)]);
  return passage(lines, question(index * 4583, negative ? "내용 불일치" : "내용 일치",
    negative ? "윗글의 내용과 일치하지 않는 것은?" : "윗글의 내용과 일치하는 것은?",
    options, lines[target][1] + (negative ? " 따라서 ‘" + claims[target][1] + "’라는 설명은 맞지 않는다." : "")));
}

function pilot(index: number) {
  const { topic, middle, end } = parts(index);
  return checkFacts(index, [...proposals[topic], trials[middle], verdicts[end]],
    [...issues[topic], trialClaims[middle], verdictClaims[end]]);
}

function contest(index: number) {
  const { topic, middle, end, pass } = parts(index);
  const rules = [contests[topic], entrantRules[middle], submission[(topic + 7 * pass) % 10], judging[end]];
  return checkFacts(index, rules.map(([line]) => line), rules.map(([, claim]) => claim));
}

export function extraReading(batch: number) {
  const index = batch - 1;
  return [
    notice(invitation, index, true),
    notice(research, (index + 37) % 150, true),
    notice(correspondence, (index + 59) % 150, false),
    notice(facilities, (index + 91) % 150, false),
    pilot(index),
    contest((index + 67) % 150),
  ];
}
