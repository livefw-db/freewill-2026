// ─────────────────────────────────────────────
// 이 파일만 고치면 사이트 내용이 바뀝니다.
// ─────────────────────────────────────────────

const SITE = {
  title: "2026 freewill Recap",
  footer: "밴드 프리윌",                 // 화면과 이미지 맨 아래 문구
  instagram: "live_freewill",            // 맨 아래 문구 옆에 나오는 밴드 인스타그램
  contact: "fw.db",                      // Fan page 옆에 나오는 문의용 인스타그램
  colors: {
    background: "#f1f3f6",  // 바탕
    main: "#2a66f0",        // 파랑 (버튼, 링크, 그래프)
    point: "#f26a0a",       // 주황 (다녀온 공연, 그래프 1위)
    ink: "#1b2130",         // 글자
  },
};

// id    : 공연마다 다른 번호. 공개한 뒤에는 바꾸지 마세요 (방문자의 체크 기록이 이 번호로 저장됩니다)
// date  : "연-월-일"
// title : 공연명
// venue : 공연장 (없으면 "")
// group : 묶음 제목 (예: "2026"). 같은 글자끼리 한 묶음이 됩니다. ""이면 제목 없이 나옵니다
// poster: 포스터 파일 이름. img 폴더(큰 그림)와 img/s 폴더(작은 그림)에 같은 이름으로 넣습니다 (없으면 "")
// insta : 인스타그램 공지 주소 (없으면 "")
const SHOWS = [
  { id: 1, date: "2026-04-18", title: "PET SOUNDS INDIE LIVE (데뷔\u00a0라이브)", venue: "펫사운즈", group: "", poster: "2026-04-18.jpg", insta: "https://www.instagram.com/p/DXB_UwdCUHb/" },
  { id: 2, date: "2026-04-30", title: "FRESH THURSDAY LIVE", venue: "클럽 FF", group: "", poster: "2026-04-30.jpg", insta: "https://www.instagram.com/p/DXrIJxliZ2Q/" },
  { id: 3, date: "2026-05-28", title: "Thursday Sound", venue: "클럽 FF", group: "", poster: "2026-05-28.jpg", insta: "https://www.instagram.com/p/DY3phxPidxu/" },
  { id: 4, date: "2026-07-12", title: "CLUB FREE BIRD LIVE", venue: "클럽 프리버드", group: "", poster: "2026-07-12.jpg", insta: "https://www.instagram.com/p/DaASM-GilrM/" },
  { id: 5, date: "2026-07-16", title: "Thirsty THURSDAY", venue: "클럽 FF", group: "", poster: "2026-07-16.jpg", insta: "https://www.instagram.com/p/Dax4MwVCXni/" },
  { id: 6, date: "2026-08-16", title: "RING OF FIRE", venue: "클럽 프리버드", group: "", poster: "2026-08-16.jpg", insta: "https://www.instagram.com/p/DavaQ2yT8oF/" },
  { id: 7, date: "2026-08-23", title: "Here Comes Your Man", venue: "클럽 FF", group: "", poster: "2026-08-23.jpg", insta: "https://www.instagram.com/p/DcD_gr7pRWO/" },
  { id: 8, date: "2026-08-29", title: "BAND IN CITY", venue: "듈스튜디오", group: "", poster: "2026-08-29.jpg", insta: "https://www.instagram.com/p/DcdNDh2sJVC/" },
  { id: 9, date: "2026-09-13", title: "DANCING SHOES", venue: "클럽 FF", group: "", poster: "2026-09-13.jpg", insta: "https://www.instagram.com/p/DdB8e9_CdjP/" },
  { id: 10, date: "2026-09-19", title: "늑대가 나타났다!!", venue: "클럽 프리버드", group: "", poster: "2026-09-19.jpg", insta: "https://www.instagram.com/p/Db7WUnREQ8-/" },
  { id: 11, date: "2026-10-09", title: "RING OF FIRE VOL.2", venue: "클럽 프리버드", group: "", poster: "2026-10-09.jpg", insta: "https://www.instagram.com/p/DdQM5_Jib0a/" },
  { id: 12, date: "2026-10-11", title: "All Of Rock", venue: "클럽 A.O.R", group: "", poster: "2026-10-11.jpg", insta: "https://www.instagram.com/p/DeN0GTBpJmx/" },
  { id: 13, date: "2026-10-25", title: "AFTER PARTY", venue: "합정 HERMIT", group: "", poster: "2026-10-25.jpg", insta: "https://www.instagram.com/p/DeZFIixmrLQ/" },
  { id: 14, date: "2026-10-31", title: "HALLOWEEN SPECIAL", venue: "펫사운즈", group: "", poster: "2026-10-31.jpg", insta: "https://www.instagram.com/p/De9TcxCptRc/" },
  { id: 15, date: "2026-11-01", title: "HAPPY DEATH DAY", venue: "클럽 프리버드", group: "", poster: "2026-11-01.jpg", insta: "https://www.instagram.com/p/De_PC-GCihy/" },
  { id: 16, date: "2026-11-14", title: "숨고르기", venue: "언플러그드 라운지", group: "", poster: "2026-11-14.jpg", insta: "https://www.instagram.com/p/De-7fWKpowg/" },
  { id: 17, date: "2026-11-15", title: "DRINK AND DANCE", venue: "클럽 프리버드", group: "", poster: "2026-11-15.jpg", insta: "https://www.instagram.com/p/Dfr7BN_Cjrz/" },
  { id: 18, date: "2026-11-21", title: "야간비행", venue: "클럽 프리버드", group: "", poster: "2026-11-21.jpg", insta: "https://www.instagram.com/p/DfPo2nSiGaC/" },
  { id: 19, date: "2026-11-25", title: "성동책마루 Acoustic Live", venue: "성동책마루", group: "", poster: "", insta: "" },
  { id: 20, date: "2026-12-04", title: "NO TURNING BACK", venue: "클럽 프리버드", group: "", poster: "2026-12-04.jpg", insta: "https://www.instagram.com/p/Dftw63TCRmF/" },
  { id: 21, date: "2026-12-11", title: "It's Friday, I'm in Love", venue: "클럽 FF", group: "", poster: "2026-12-11.jpg", insta: "https://www.instagram.com/p/DgkE1-mPAfQ/" },
  { id: 22, date: "2026-12-24", title: "CHRISTM★S EVE", venue: "클럽 프리버드", group: "", poster: "2026-12-24.jpg", insta: "https://www.instagram.com/p/DgwFKTvTM1A/" },
  { id: 23, date: "2026-12-31", title: "NEW YEAR'S DAY", venue: "클럽 프리버드", group: "", poster: "2026-12-31.jpg", insta: "https://www.instagram.com/p/Dg5RyAHCwP6/" },
];

// 공연장 정보. 왼쪽 이름은 위의 venue와 똑같이 적습니다. 모르는 항목은 빼도 됩니다
// address : 주소 (두 번째 단어가 지역별 공연 수에 쓰입니다), map : 카카오맵 장소 번호, insta : 인스타그램 아이디
const VENUES = {
  "클럽 프리버드": { address: "서울 마포구 와우산로17길 19-22 지하 1층", map: 25969713, insta: "clubfreebird" },
  "클럽 FF": { address: "서울 마포구 와우산로17길 12 지하 1층", map: 13494735, insta: "hongdaeff" },
  "펫사운즈": { address: "서울 용산구 회나무로 21 3층", map: 24584237, insta: "petsoundsmusicpub" },
  "듈스튜디오": { address: "서울 마포구 잔다리로 20 지하 1~2층", map: 600129017, insta: "dule_studio" },
  "클럽 A.O.R": { address: "서울 마포구 와우산로 156 지하 1층", map: 13719721, insta: "clubaor" },
  "합정 HERMIT": { address: "서울 마포구 양화로6길 27 지하 1층", map: 1333049180, insta: "hermit_kr" },
  "언플러그드 라운지": { address: "서울 마포구 와우산로29길 15 3층", map: 20000829, insta: "unplugged.lounge" },
  "성동책마루": { address: "서울 성동구 고산자로 270 성동구청 1층", map: 808929855 },
};
