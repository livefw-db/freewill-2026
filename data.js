// ─────────────────────────────────────────────
// 이 파일만 고치면 사이트 내용이 바뀝니다.
// ─────────────────────────────────────────────

const SITE = {
  title: "프리윌 공연 체크리스트",
  description: "다녀온 프리윌 공연을 누르면 도장이 찍혀요.",
  stamp: "관람",            // 도장 글자 (2글자 권장)
  footer: "비공식 팬사이트 · 밴드 프리윌 @live_freewill",  // 화면과 이미지 맨 아래 문구
  colors: {
    background: "#2440d8",  // 배경
    ink: "#101a4d",         // 티켓 글자
    stamp: "#d9301a",       // 도장
  },
};

// id    : 공연마다 다른 번호. 공개한 뒤에는 바꾸지 마세요 (방문자의 체크 기록이 이 번호로 저장됩니다)
// date  : "연-월-일"
// title : 공연명
// venue : 공연장 (없으면 "")
// group : 묶음 제목. 투어명이나 연도 등. 같은 글자끼리 한 묶음이 됩니다
const SHOWS = [
  { id: 1, date: "2026-04-18", title: "PET SOUNDS INDIE LIVE (데뷔 라이브)", venue: "펫사운즈", group: "2026년 4월" },
  { id: 2, date: "2026-04-30", title: "FRESH THURSDAY LIVE", venue: "클럽 FF", group: "2026년 4월" },
  { id: 3, date: "2026-05-28", title: "Thursday Sound", venue: "클럽 FF", group: "2026년 5월" },
  { id: 4, date: "2026-07-12", title: "CLUB FREE BIRD LIVE", venue: "클럽 프리버드", group: "2026년 7월" },
  { id: 5, date: "2026-07-16", title: "Thirsty THURSDAY", venue: "클럽 FF", group: "2026년 7월" },
  { id: 6, date: "2026-08-16", title: "RING OF FIRE", venue: "클럽 프리버드", group: "2026년 8월" },
  { id: 7, date: "2026-08-23", title: "Here Comes Your Man", venue: "클럽 FF", group: "2026년 8월" },
  { id: 8, date: "2026-08-29", title: "BAND IN CITY", venue: "듈스튜디오", group: "2026년 8월" },
  { id: 9, date: "2026-09-13", title: "DANCING SHOES", venue: "클럽 FF", group: "2026년 9월" },
  { id: 10, date: "2026-09-19", title: "늑대가 나타났다!!", venue: "클럽 프리버드", group: "2026년 9월" },
  { id: 11, date: "2026-10-09", title: "RING OF FIRE VOL.2", venue: "클럽 프리버드", group: "2026년 10월" },
  { id: 12, date: "2026-10-11", title: "All Of Rock", venue: "클럽 A.O.R", group: "2026년 10월" },
  { id: 13, date: "2026-10-25", title: "AFTER PARTY", venue: "합정 HERMIT", group: "2026년 10월" },
  { id: 14, date: "2026-10-31", title: "HALLOWEEN SPECIAL", venue: "펫사운즈", group: "2026년 10월" },
  { id: 15, date: "2026-11-01", title: "HAPPY DEATH DAY", venue: "클럽 프리버드", group: "2026년 11월" },
  { id: 16, date: "2026-11-14", title: "숨고르기", venue: "언플러그드 라운지", group: "2026년 11월" },
  { id: 17, date: "2026-11-15", title: "DRINK AND DANCE", venue: "클럽 프리버드", group: "2026년 11월" },
  { id: 18, date: "2026-11-21", title: "야간비행", venue: "클럽 프리버드", group: "2026년 11월" },
  { id: 19, date: "2026-11-25", title: "성동북마루 Acoustic Live", venue: "성동북마루", group: "2026년 11월" },
  { id: 20, date: "2026-12-04", title: "NO TURNING BACK", venue: "클럽 프리버드", group: "2026년 12월" },
  { id: 21, date: "2026-12-11", title: "It's Friday, I'm in Love", venue: "클럽 FF", group: "2026년 12월" },
  { id: 22, date: "2026-12-24", title: "CHRISTM★S EVE", venue: "클럽 프리버드", group: "2026년 12월" },
  { id: 23, date: "2026-12-31", title: "NEW YEAR'S DAY", venue: "클럽 프리버드", group: "2026년 12월" },
];
