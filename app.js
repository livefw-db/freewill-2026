const $ = (id) => document.getElementById(id);
const CHECKS = "freewill-checklist:checks";
const VIEW = "freewill-checklist:view";
const NAME = "freewill-checklist:name";

// 저장이 막힌 브라우저에서도 체크 자체는 동작하도록 감쌉니다.
const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch {} },
};

function loadChecks() {
  try {
    const saved = JSON.parse(store.get(CHECKS));
    return new Set(Array.isArray(saved) ? saved : []);
  } catch { return new Set(); }
}

const seen = loadChecks();
const shows = [...SHOWS].sort((a, b) => a.date.localeCompare(b.date));
const seenShows = () => shows.filter((s) => seen.has(s.id));
let blob = null;
let imageUrl = null;
let renderId = 0;

function dateParts(date) {
  const [year, month, day] = date.split("-");
  const weekday = "일월화수목금토"[new Date(Date.UTC(+year, month - 1, +day)).getUTCDay()];
  return { main: `${month}.${day}`, sub: weekday };
}

const venueText = (show) => (show.venue ? `@${show.venue}` : "");

function groups(items) {
  const map = new Map();
  for (const show of items) {
    if (!map.has(show.group)) map.set(show.group, []);
    map.get(show.group).push(show);
  }
  return [...map];
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// 도트 그림. 화면과 이미지가 같은 그림을 씁니다.
const CHECK = [
  "......X",
  ".....XX",
  "X...XXX",
  "XX.XXX.",
  "XXXXX..",
  ".XXX...",
  "..X....",
];
// 포스터가 없는 공연에 넣는 음표
const NOTE = [
  "...XXXXXX",
  "...XXXXXX",
  "...X....X",
  "...X....X",
  "...X....X",
  ".XXX..XXX",
  "XXXX.XXXX",
  "XXXX.XXXX",
  ".XX...XX.",
];
// 지역 앞에 붙는 핀
const PIN = [
  "...XXX...",
  "..XXXXX..",
  ".XXX.XXX.",
  ".XX...XX.",
  ".XXX.XXX.",
  "..XXXXX..",
  "...XXX...",
  "...XXX...",
  "....X....",
];
const PIN_COLOR = "#d00000";
function eachDot(art, draw) {
  art.forEach((row, y) => [...row].forEach((dot, x) => { if (dot === "X") draw(x, y); }));
}

function dotIcon(art) {
  let path = "";
  eachDot(art, (x, y) => { path += `M${x} ${y}h1v1h-1z`; });
  const icon = el("span");
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = `<svg viewBox="0 0 ${art.length} ${art.length}" shape-rendering="crispEdges"><path fill="currentColor" d="${path}"/></svg>`;
  return icon;
}
function pinIcon() {
  const pin = dotIcon(PIN);
  pin.className = "pin";
  return pin;
}
function checkMark() {
  const mark = dotIcon(CHECK);
  mark.className = "mark";
  return mark;
}

const WEEKDAYS = [..."일월화수목금토"];
const pad = (n) => String(n).padStart(2, "0");

// 공연이 있는 달만 모읍니다.
function months() {
  return [...new Set(shows.map((show) => show.date.slice(0, 7)))].map((key) => {
    const [year, month] = key.split("-").map(Number);
    const offset = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const days = Array.from({ length: count }, (_, i) => {
      const date = `${key}-${pad(i + 1)}`;
      return { day: i + 1, items: shows.filter((show) => show.date === date) };
    });
    return { key, label: `${month}월`, offset, days, rows: Math.ceil((offset + count) / 7) };
  });
}

function openDetail(show) {
  const d = dateParts(show.date);
  $("detail-title").textContent = show.title;
  $("detail-info").textContent = `${show.date.slice(0, 4)}.${d.main} (${d.sub}) ${venueText(show)}`;
  const { address, map } = VENUES[show.venue] ?? {};
  $("detail-place").replaceChildren();
  $("detail-place").hidden = !address;
  if (address) {
    const place = el(map ? "a" : "span", "place");
    place.append(pinIcon(), el("span", "", address));
    if (map) {
      place.append(el("u", "", "지도 보기"));
      place.href = `https://place.map.kakao.com/${map}`;
      place.target = "_blank";
      place.rel = "noopener";
    }
    $("detail-place").append(place);
  }
  $("detail-poster").hidden = !show.poster;
  if (show.poster) {
    $("detail-poster").src = `img/${show.poster}`;
    $("detail-poster").alt = `${show.title} 포스터`;
  }
  $("detail-link").hidden = !show.insta;
  if (show.insta) $("detail-link").href = show.insta;
  $("detail").showModal();
}

function showInfo(show) {
  const info = el("span", "info");
  info.append(el("b", "", show.title), el("span", "", venueText(show)));
  return info;
}
function showDate(show) {
  const d = dateParts(show.date);
  const date = el("span", "date");
  date.append(el("b", "", d.main), d.sub);
  return date;
}

// 캘린더는 체크와 상관없이 어떤 공연이 있었는지 한 달씩 보여줍니다.
const MONTHS = months();
// 이번 달까지 중에서 가장 최근 달을 먼저 엽니다.
const now = new Date();
const thisMonth = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
let monthIndex = Math.max(0, MONTHS.findLastIndex((month) => month.key <= thisMonth));

function monthButton(text, label, step) {
  const button = el("button", "", text);
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.disabled = !MONTHS[monthIndex + step];
  button.addEventListener("click", () => {
    monthIndex += step;
    renderCalendar();
    fitRows();
    const next = $("calendar").querySelectorAll(".pager button")[step < 0 ? 0 : 1];
    (next.disabled ? $("calendar").querySelector(".pager button:enabled") : next)?.focus({ preventScroll: true });
  });
  return button;
}

function renderCalendar() {
  $("calendar").replaceChildren();
  if (!MONTHS.length) return;
  const { label, offset, days, rows, key } = MONTHS[monthIndex];
  const card = el("section", "month");
  // 한 달이 한 화면에 들어오도록 한 주의 높이를 계산할 때 씁니다.
  card.style.setProperty("--weeks", rows);
  card.style.setProperty("--shows", days.reduce((sum, d) => sum + d.items.length, 0));
  const grid = el("div", "days");
  const list = el("ul", "shows");
  for (const weekday of WEEKDAYS) grid.append(el("span", "weekday", weekday));
  for (const { day, items } of days) {
    let cell = el("span", "", String(day));
    if (items.length) {
      const [show] = items;
      cell = el("button", "day");
      cell.type = "button";
      cell.setAttribute("aria-label", `${label} ${day}일 ${show.title}`);
      if (show.poster) {
        const poster = el("img");
        poster.loading = "lazy";
        poster.alt = "";
        poster.src = `img/s/${show.poster}`;
        cell.append(poster);
      } else {
        cell.append(dotIcon(NOTE));
      }
      cell.append(el("b", "", String(day)));
      cell.addEventListener("click", () => openDetail(show));
    }
    if (day === 1) cell.style.gridColumnStart = offset + 1;
    grid.append(cell);
    for (const show of items) {
      const row = el("li");
      const open = el("button");
      open.type = "button";
      open.append(showDate(show), showInfo(show));
      open.addEventListener("click", () => openDetail(show));
      row.append(open);
      if (show.insta) {
        const link = el("a", "", "공지");
        link.href = show.insta;
        link.target = "_blank";
        link.rel = "noopener";
        link.setAttribute("aria-label", `${show.title} 인스타 공지`);
        row.append(link);
      }
      list.append(row);
    }
  }
  const pager = el("div", "pager");
  const title = el("h2", "", `${key.slice(0, 4)}년 ${label}`);
  title.setAttribute("aria-live", "polite");
  pager.append(monthButton("◀", "이전 달", -1), title, monthButton("▶", "다음 달", 1));
  card.append(pager, grid, list);
  $("calendar").append(card);
}

// ── 결산 ──────────────────────────────────────
function countBy(items, pick) {
  const map = new Map();
  for (const item of items) map.set(pick(item), (map.get(pick(item)) || 0) + 1);
  return [...map].sort((a, b) => b[1] - a[1]);
}

const monthName = (date) => `${+date.slice(5, 7)}월`;

// 1위가 여럿이면 함께 보여줍니다.
function topFact(label, counts, unit) {
  const max = counts[0][1];
  const names = counts.filter(([, count]) => count === max).map(([name]) => name);
  const value = names.length <= 3 ? names.join(", ") : `${names[0]} 외 ${names.length - 1}${unit}`;
  return [label, value, `${names.length > 1 ? "각 " : ""}${max}번`];
}
function showFact(label, show) {
  const d = dateParts(show.date);
  return [label, show.title, `${d.main} ${d.sub} ${venueText(show)}`];
}

// 화면과 이미지가 같은 내용을 쓰도록 결산 내용을 한곳에서 만듭니다.
function reportSummary() {
  const items = seenShows();
  if (!items.length) return null;
  const percent = Math.round((items.length / shows.length) * 100);
  const facts = [
    topFact("가장 많이 간 공연장", countBy(items.filter((s) => s.venue), (s) => s.venue), "곳"),
    topFact("가장 많이 간 달", countBy(items, (s) => monthName(s.date)), "개 달"),
    showFact("첫 공연", items[0]),
  ];
  if (items.length > 1) facts.push(showFact("마지막 공연", items.at(-1)));
  return {
    title: "내 결산", big: `${items.length}번`,
    text: `올해 공연 ${shows.length}번 중 ${percent}%를 다녀왔어요`,
    progress: items.length, facts,
  };
}

// "서울 마포구 …"에서 "마포구"
const areaOf = (show) => VENUES[show.venue]?.address?.split(" ")[1];
const AREA_CHART = "지역별 공연 수";
function bandSummary() {
  const venues = countBy(shows.filter((s) => s.venue), (s) => s.venue);
  const first = +shows[0].date.slice(5, 7), last = +shows.at(-1).date.slice(5, 7);
  const perMonth = new Map(countBy(shows, (s) => monthName(s.date)));
  const perWeekday = new Map(countBy(shows, (s) => dateParts(s.date).sub));
  return {
    title: "밴드의 2026년", big: `${shows.length}번`,
    text: `공연장 ${venues.length}곳에서 공연했어요`,
    columns: [
      ["월별 공연 수", Array.from({ length: last - first + 1 }, (_, i) => [`${first + i}월`, perMonth.get(`${first + i}월`) || 0])],
      ["요일별 공연 수", WEEKDAYS.map((weekday) => [weekday, perWeekday.get(weekday) || 0])],
    ],
    bars: [
      ["공연장별 공연 수", venues],
      [AREA_CHART, countBy(shows.filter(areaOf), areaOf)],
    ],
    facts: [
      showFact("첫 공연", shows[0]),
      showFact("마지막 공연", shows.at(-1)),
    ],
  };
}

function chartBlock(title, className, rows, fill) {
  const block = el("div", "chart");
  const list = el("ul", className);
  const max = Math.max(...rows.map(([, count]) => count));
  for (const [name, count] of rows) {
    const row = el("li");
    row.style.setProperty("--size", count / max);
    fill(row, name, String(count));
    list.append(row);
  }
  const heading = el("h3", "", title);
  if (list.querySelector("button")) heading.append(el("small", "", "달을 누르면 캘린더로 이동해요"));
  if (list.querySelector("a")) heading.append(el("small", "", "누르면 공연장 인스타그램으로 이동해요"));
  block.append(heading, list);
  return block;
}

function renderSummary(target, summary) {
  target.replaceChildren();
  const box = el("div", "summary");
  if (!summary) {
    const empty = el("div", "empty");
    const go = el("button", "", "체크하러 가기");
    go.type = "button";
    go.addEventListener("click", () => setView("list"));
    empty.append(el("p", "", "다녀온 공연을 체크하면 결산이 나와요."), go);
    box.append(empty);
    target.append(el("h2", "summary-title", "내 결산"), box);
    return;
  }
  const hero = el("div", "hero");
  hero.append(el("b", "", summary.big), el("span", "", summary.text));
  if (summary.progress) {
    const progress = el("div", "progress");
    progress.setAttribute("aria-hidden", "true");
    shows.forEach((_, i) => progress.append(el("i", i < summary.progress ? "on" : "")));
    hero.append(progress);
  }
  box.append(hero);
  for (const [title, rows] of summary.columns ?? []) {
    box.append(chartBlock(title, "columns", rows, (row, name, count) => {
      // 공연이 있는 달은 누르면 그 달 캘린더로 이동합니다.
      const index = MONTHS.findIndex((month) => month.label === name);
      let column = row;
      if (index >= 0) {
        column = el("button");
        column.type = "button";
        column.setAttribute("aria-label", `${name} 공연 ${count}번, 캘린더 보기`);
        column.addEventListener("click", () => openMonth(index));
        row.append(column);
      }
      column.append(count, el("i"), el("span", "", name));
    }));
  }
  for (const [title, rows] of summary.bars ?? []) {
    box.append(chartBlock(title, "bars", rows, (row, name, count) => {
      const bar = el("div");
      bar.append(el("i"), count);
      let line = row;
      const insta = VENUES[name]?.insta;
      if (insta) {
        line = el("a");
        line.href = `https://www.instagram.com/${insta}/`;
        line.target = "_blank";
        line.rel = "noopener";
        line.setAttribute("aria-label", `${name} 공연 ${count}번, 인스타그램 보기`);
        row.append(line);
      }
      const text = el("span", "", name);
      if (title === AREA_CHART) text.prepend(pinIcon());
      line.append(text, bar);
    }));
  }
  const facts = el("dl", "facts");
  for (const [label, value, note] of summary.facts) {
    const row = el("div"), text = el("dd");
    text.append(el("b", "", value), note);
    row.append(el("dt", "", label), text);
    facts.append(row);
  }
  box.append(facts);
  target.append(el("h2", "summary-title", summary.title), box);
}

const VIEWS = ["list", "calendar", "report", "band"];
let view = VIEWS.includes(store.get(VIEW)) ? store.get(VIEW) : "list";
function setView(next) {
  view = next;
  store.set(VIEW, view);
  showView();
}
function openMonth(index) {
  monthIndex = index;
  renderCalendar();
  setView("calendar");
  scrollTo(0, 0);
  document.querySelector("[data-view=calendar]").focus({ preventScroll: true });
}
// 내 체크 기록으로 만드는 화면인지
const usesChecks = () => view === "list" || view === "report";
function showView() {
  for (const id of VIEWS) $(id).hidden = view !== id;
  $("reset").hidden = $("scope").hidden = view !== "list";
  document.querySelector(".name").hidden = !usesChecks();
  if (view === "report") renderSummary($("report"), reportSummary());
  document.querySelectorAll("[data-view]").forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.view === view)));
  updateCount();
  fitRows();
}

function renderList() {
  for (const [name, items] of groups(shows)) {
    const section = el("section");
    const tickets = el("div", "tickets");
    for (const show of items) {
      const ticket = el("label", "ticket");
      const input = el("input");
      input.type = "checkbox";
      input.checked = seen.has(show.id);
      input.addEventListener("change", () => {
        input.checked ? seen.add(show.id) : seen.delete(show.id);
        saveChecks();
      });
      ticket.append(input, checkMark(), showDate(show), showInfo(show));
      tickets.append(ticket);
    }
    if (name) section.append(el("h2", "", name));
    section.append(tickets);
    $("list").append(section);
  }
}

// 긴 공연명은 한 줄에 들어갈 때까지 글자를 줄입니다.
function fitRows() {
  for (const info of document.querySelectorAll(".info")) {
    let size = 14;
    info.style.fontSize = "";
    while (info.scrollWidth > info.clientWidth && size > 9) {
      size -= 0.5;
      info.style.fontSize = `${size}px`;
    }
  }
}

function updateCount() {
  const count = seenShows().length;
  $("count").textContent = usesChecks() ? `${shows.length}개 중 ${count}개` : `공연 ${shows.length}개`;
  $("reset").disabled = count === 0;
  $("make").disabled = usesChecks() && count === 0;
}

function saveChecks() {
  store.set(CHECKS, JSON.stringify([...seen]));
  updateCount();
}

// ── 이미지 그리기 ──────────────────────────────
const FONT = "Galmuri11, monospace";

function fitText(ctx, text, width) {
  if (ctx.measureText(text).width <= width) return text;
  const chars = [...text];
  while (chars.length && ctx.measureText(chars.join("") + "…").width > width) chars.pop();
  return chars.join("") + "…";
}

// 창 테두리. raised면 튀어나오고 아니면 들어간 모양입니다.
function bevel(ctx, x, y, w, h, raised, fill = SITE.colors.window) {
  const D = 3;
  const [topLeft, bottomRight, innerTop, innerBottom] = raised
    ? ["#fff", "#0a0a0a", "#dfdfdf", "#808080"]
    : ["#808080", "#fff", "#0a0a0a", "#dfdfdf"];
  const rect = (color, ...box) => { ctx.fillStyle = color; ctx.fillRect(...box); };
  rect(bottomRight, x, y, w, h);
  rect(topLeft, x, y, w - D, h - D);
  rect(innerBottom, x + D, y + D, w - D * 2, h - D * 2);
  rect(innerTop, x + D, y + D, w - D * 3, h - D * 3);
  rect(fill, x + D * 2, y + D * 2, w - D * 4, h - D * 4);
}

// 바탕화면 위에 창 하나를 그립니다. 안쪽 내용은 y = FRAME.top부터 들어갑니다.
const FRAME = { width: 1080, out: 24, side: 48, top: 108, bottom: 108 };
function drawWindow(height, heading, status) {
  const { width: W, out, side } = FRAME;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = SITE.colors.desktop;
  ctx.fillRect(0, 0, W, height);
  bevel(ctx, out, out, W - out * 2, height - out * 2, true);

  const barX = out + 9, barY = out + 9, barW = W - out * 2 - 18, barH = 63;
  const gradient = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  gradient.addColorStop(0, SITE.colors.title);
  gradient.addColorStop(1, SITE.colors.titleEnd);
  ctx.fillStyle = gradient;
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = "#fff";
  const room = barW - 200;
  ctx.font = `700 36px ${FONT}`;
  if (ctx.measureText(heading).width > room) ctx.font = `700 24px ${FONT}`;
  ctx.fillText(fitText(ctx, heading, room), barX + 18, barY + 44);

  const buttonY = barY + 9, buttonX = (i) => barX + barW - 9 - (3 - i) * 51;
  for (let i = 0; i < 3; i++) bevel(ctx, buttonX(i), buttonY, 48, 45, true);
  ctx.fillStyle = "#000";
  ctx.fillRect(buttonX(0) + 12, buttonY + 29, 18, 5);
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 3;
  ctx.strokeRect(buttonX(1) + 13.5, buttonY + 11.5, 20, 20);
  ctx.fillRect(buttonX(1) + 12, buttonY + 10, 23, 6);
  for (let i = 0; i < 7; i++) {
    ctx.fillRect(buttonX(2) + 12 + i * 3, buttonY + 12 + i * 3, 6, 3);
    ctx.fillRect(buttonX(2) + 30 - i * 3, buttonY + 12 + i * 3, 6, 3);
  }

  ctx.font = `400 24px ${FONT}`;
  ctx.fillStyle = "#000";
  ctx.fillText(fitText(ctx, SITE.footer, 600), side, height - 54);
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(status, Math.round(W - side - ctx.measureText(status).width), height - 54);
  return { canvas, ctx };
}

function dottedLine(ctx, x, y, w) {
  ctx.fillStyle = "#b0b0b0";
  for (let dx = 0; dx < w; dx += 6) ctx.fillRect(x + dx, y, 3, 2);
}

function drawTicket(ctx, show, x, y, w, h) {
  const checked = seen.has(show.id);
  const d = dateParts(show.date);
  if (checked) {
    ctx.fillStyle = SITE.colors.title;
    ctx.fillRect(x, y, w, h);
  }
  const boxX = x + 12, boxY = y + (h - 36) / 2;
  bevel(ctx, boxX, boxY, 36, 36, false, "#fff");
  ctx.fillStyle = "#000";
  if (checked) eachDot(CHECK, (dx, dy) => ctx.fillRect(boxX + 7 + dx * 3, boxY + 8 + dy * 3, 3, 3));

  // 갈무리 글꼴은 12의 배수 크기에서 도트가 또렷합니다.
  ctx.fillStyle = checked ? "#fff" : "#000";
  const baseline = y + h / 2 + 9;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(d.main, x + 66, baseline);
  ctx.font = `400 24px ${FONT}`;
  ctx.fillText(d.sub, x + 150, baseline);

  const venue = venueText(show);
  const textX = x + 196;
  const textWidth = w - 208;
  const venueWidth = venue ? Math.ceil(ctx.measureText(venue).width) + 16 : 0;
  ctx.font = `700 24px ${FONT}`;
  const title = fitText(ctx, show.title, textWidth - venueWidth);
  ctx.fillText(title, textX, baseline);
  const venueX = Math.round(textX + ctx.measureText(title).width + 16);
  ctx.font = `400 24px ${FONT}`;
  ctx.fillText(venue, venueX, baseline);
}

function loadPoster(show) {
  return new Promise((resolve) => {
    // 파일을 더블클릭해 연 화면에서는 브라우저가 그림 저장을 막아서 포스터를 뺍니다.
    if (!show.poster || location.protocol === "file:") return resolve(null);
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = `img/s/${show.poster}`;
  });
}

const CAL = { cellW: 138, cellH: 172, head: 60, line: 64, foot: 6 };
function monthLayout(month) {
  const grid = month.rows * CAL.cellH;
  const items = month.days.flatMap((d) => d.items);
  return { ...month, grid, items, height: CAL.head + grid + 12 + items.length * CAL.line + CAL.foot };
}

function drawMonth(ctx, month, posters, x, y, w, h) {
  bevel(ctx, x, y, w, h, false, "#fff");
  const left = x + Math.round((w - CAL.cellW * 7) / 2);
  const centerText = (text, column, baseline) => ctx.fillText(
    text, Math.round(left + column * CAL.cellW + (CAL.cellW - ctx.measureText(text).width) / 2), baseline);
  ctx.fillStyle = "#808080";
  ctx.fillRect(x + 6, y + 6, w - 12, 48);
  ctx.font = `400 24px ${FONT}`;
  ctx.fillStyle = "#fff";
  WEEKDAYS.forEach((weekday, i) => centerText(weekday, i, y + 39));

  for (const { day, items } of month.days) {
    const index = month.offset + day - 1;
    const column = index % 7;
    const week = Math.floor(index / 7);
    const top = y + CAL.head + week * CAL.cellH;
    if (!items.length) {
      ctx.fillStyle = "#000";
      ctx.font = `400 24px ${FONT}`;
      centerText(String(day), column, top + CAL.cellH / 2 + 10);
      continue;
    }
    const boxX = left + column * CAL.cellW + 3, boxY = top + 3, boxW = CAL.cellW - 6, boxH = CAL.cellH - 6;
    ctx.fillStyle = SITE.colors.window;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    const poster = posters.get(items[0].id);
    if (poster) {
      const scale = Math.max(boxW / poster.width, boxH / poster.height);
      const sw = boxW / scale, sh = boxH / scale;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(poster, (poster.width - sw) / 2, (poster.height - sh) / 2, sw, sh, boxX, boxY, boxW, boxH);
    } else {
      ctx.fillStyle = SITE.colors.title;
      eachDot(NOTE, (dx, dy) => ctx.fillRect(boxX + 30 + dx * 8, boxY + 47 + dy * 8, 8, 8));
    }
    ctx.font = `700 36px ${FONT}`;
    ctx.fillStyle = SITE.colors.title;
    ctx.fillRect(boxX, boxY, Math.ceil(ctx.measureText(String(day)).width) + 12, 40);
    ctx.fillStyle = "#fff";
    ctx.fillText(String(day), boxX + 6, boxY + 33);
  }

  let lineY = y + CAL.head + month.grid + 12;
  for (const show of month.items) {
    dottedLine(ctx, left, lineY, CAL.cellW * 7);
    const venue = venueText(show);
    const textX = left + 176, room = CAL.cellW * 7 - 184;
    // 길면 도트가 깨지지 않는 한 단계 작은 크기로 씁니다.
    let size = 48, venueWidth, titleWidth;
    do {
      size -= 12;
      ctx.font = `400 ${size}px ${FONT}`;
      venueWidth = Math.ceil(ctx.measureText(venue).width) + 16;
      ctx.font = `700 ${size}px ${FONT}`;
      titleWidth = ctx.measureText(show.title).width;
    } while (titleWidth + venueWidth > room && size > 24);
    const title = fitText(ctx, show.title, room - venueWidth);
    const baseline = lineY + (size === 36 ? 46 : 42);
    ctx.fillStyle = "#000";
    ctx.fillText(title, textX, baseline);
    const venueX = Math.round(textX + ctx.measureText(title).width + 16);
    ctx.font = `400 ${size}px ${FONT}`;
    ctx.fillText(venue, venueX, baseline);
    ctx.fillStyle = SITE.colors.title;
    ctx.font = `700 36px ${FONT}`;
    ctx.fillText(dateParts(show.date).main, left + 8, lineY + 46);
    ctx.font = `400 24px ${FONT}`;
    ctx.fillText(dateParts(show.date).sub, left + 132, lineY + 44);
    lineY += CAL.line;
  }
}

function toBlob(canvas) {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}

async function drawCalendarImage() {
  const month = monthLayout(MONTHS[monthIndex]);
  const label = `${month.key.slice(0, 4)}년 ${month.label}`;
  const allText = SITE.title + SITE.footer + label + "0123456789.@공연개월일화수목금토…" + month.items.map((s) => s.title + s.venue).join("");
  const [loaded] = await Promise.all([
    Promise.all(month.items.map(async (show) => [show.id, await loadPoster(show)])),
    Promise.allSettled([
      document.fonts.load(`400 24px ${FONT}`, allText),
      document.fonts.load(`700 24px ${FONT}`, allText),
    ]),
  ]);
  const { width: W, side, top, bottom } = FRAME;
  const { canvas, ctx } = drawWindow(top + 84 + month.height + bottom, SITE.title, `공연 ${month.items.length}개`);
  ctx.fillStyle = "#000";
  ctx.font = `700 60px ${FONT}`;
  ctx.fillText(label, Math.round((W - ctx.measureText(label).width) / 2), top + 60);
  drawMonth(ctx, month, new Map(loaded), side - 6, top + 84, W - side * 2 + 12, month.height);
  return toBlob(canvas);
}

function imageHeading() {
  const name = $("name").value.trim();
  return name ? `${name}의 ${SITE.title}` : SITE.title;
}

async function drawSummaryImage(summary, heading, status) {
  const { columns = [], bars = [], facts, progress } = summary;
  const allText = heading + SITE.footer + status + summary.title + summary.big + summary.text +
    "0123456789…" + [facts, columns, bars].flat(4).join("");
  await Promise.allSettled([
    document.fonts.load(`400 24px ${FONT}`, allText),
    document.fonts.load(`700 24px ${FONT}`, allText),
  ]);
  const { width: W, side, top, bottom } = FRAME;
  const heroH = progress ? 324 : 228;
  const COLUMNS = 400;
  const barsH = (rows) => 92 + rows.length * 48;
  const FACT = 112;
  const boxTop = top + 84, boxHeight = 12 + heroH + columns.length * COLUMNS + bars.reduce((sum, [, rows]) => sum + barsH(rows), 0) + facts.length * FACT;
  const { canvas, ctx } = drawWindow(boxTop + boxHeight + bottom, heading, status);
  const left = side + 30, inner = W - side * 2 - 60, labelW = 312;
  const text = (value, x, y, weight, size, color = "#000") => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  };
  const centered = (value, center, y, weight, size, color) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    text(value, Math.round(center - ctx.measureText(value).width / 2), y, weight, size, color);
  };
  const { title: navy } = SITE.colors;
  const rule = (y) => dottedLine(ctx, side, y, W - side * 2);

  centered(summary.title, W / 2, top + 60, 700, 60);
  bevel(ctx, side - 6, boxTop, W - side * 2 + 12, boxHeight, false, "#fff");
  let y = boxTop + 6;
  centered(summary.big, W / 2, y + 128, 700, 120, navy);
  centered(summary.text, W / 2, y + 192, 400, 36);
  if (progress) {
    bevel(ctx, left, y + 228, inner, 66, false, "#fff");
    const step = (inner - 24 + 6) / shows.length;
    ctx.fillStyle = navy;
    for (let i = 0; i < progress; i++) {
      const x = Math.round(left + 12 + i * step);
      ctx.fillRect(x, y + 240, Math.round(left + 12 + (i + 1) * step) - 6 - x, 42);
    }
  }
  y += heroH;

  for (const [title, rows] of columns) {
    rule(y);
    text(title, left, y + 50, 700, 24);
    const max = Math.max(...rows.map(([, count]) => count));
    const base = y + 332, step = inner / rows.length;
    rows.forEach(([name, count], i) => {
      const center = left + step * (i + 0.5), size = Math.round((count / max) * 210);
      ctx.fillStyle = navy;
      ctx.fillRect(Math.round(center - 30), base - size, 60, size);
      centered(String(count), center, base - size - 12, 400, 24);
      centered(name, center, base + 36, 400, 24);
    });
    ctx.fillStyle = "#808080";
    ctx.fillRect(left, base, inner, 3);
    y += COLUMNS;
  }
  for (const [title, rows] of bars) {
    rule(y);
    text(title, left, y + 50, 700, 24);
    const max = rows[0][1], indent = title === AREA_CHART ? 38 : 0;
    rows.forEach(([name, count], i) => {
      const rowY = y + 74 + i * 48, size = Math.round((count / max) * (inner - labelW - 60));
      ctx.font = `400 24px ${FONT}`;
      text(fitText(ctx, name, labelW - 20 - indent), left + indent, rowY + 29, 400, 24);
      if (indent) {
        ctx.fillStyle = PIN_COLOR;
        eachDot(PIN, (dx, dy) => ctx.fillRect(left + dx * 3, rowY + 6 + dy * 3, 3, 3));
      }
      ctx.fillStyle = navy;
      ctx.fillRect(left + labelW, rowY + 4, size, 32);
      text(String(count), left + labelW + size + 14, rowY + 29, 400, 24);
    });
    y += barsH(rows);
  }
  for (const [label, value, note] of facts) {
    rule(y);
    text(label, left, y + 50, 400, 24);
    let size = 36;
    ctx.font = `700 36px ${FONT}`;
    if (ctx.measureText(value).width > inner - labelW) { size = 24; ctx.font = `700 24px ${FONT}`; }
    text(fitText(ctx, value, inner - labelW), left + labelW, y + 53, 700, size);
    text(note, left + labelW, y + 90, 400, 24);
    y += FACT;
  }
  return toBlob(canvas);
}

async function drawImage(items) {
  const heading = imageHeading();
  const allText = heading + SITE.footer + "0123456789.@개중일월화수목금토…" +
    items.map((s) => s.title + s.venue + s.group).join("");
  // 폰트를 못 받아도 기본 글꼴로 이미지를 만듭니다.
  await Promise.allSettled([
    document.fonts.load(`400 24px ${FONT}`, allText),
    document.fonts.load(`700 24px ${FONT}`, allText),
  ]);

  const ROW = 54;
  const { width: W, side, top, bottom } = FRAME;
  const sections = groups(items);
  const boxHeight = 12 + sections.reduce((sum, [group, list]) => sum + (group ? 44 : 0) + list.length * ROW, 0);
  const { canvas, ctx } = drawWindow(top + boxHeight + bottom, heading, `${shows.length}개 중 ${seenShows().length}개`);
  bevel(ctx, side - 6, top, W - side * 2 + 12, boxHeight, false, "#fff");

  let y = top + 6;
  for (const [group, list] of sections) {
    if (group) {
      ctx.fillStyle = "#000";
      ctx.font = `700 24px ${FONT}`;
      ctx.fillText(fitText(ctx, group, W - side * 2 - 24), side + 12, y + 31);
      y += 44;
    }
    list.forEach((show, i) => {
      drawTicket(ctx, show, side, y, W - side * 2, ROW);
      if (i) dottedLine(ctx, side, y, W - side * 2);
      y += ROW;
    });
  }
  return toBlob(canvas);
}

const imageName = () => ({
  list: "my-concerts.png",
  calendar: `freewill-${MONTHS[monthIndex].key}.png`,
  report: "my-report.png",
  band: "freewill-report.png",
})[view];
function makeImage(scope) {
  if (view === "calendar") return drawCalendarImage();
  if (view === "report") return drawSummaryImage(reportSummary(), imageHeading(), `${shows.length}개 중 ${seenShows().length}개`);
  if (view === "band") return drawSummaryImage(bandSummary(), SITE.title, `공연 ${shows.length}개`);
  return drawImage(scope === "all" ? shows : seenShows());
}
const imageFile = () => new File([blob], imageName(), { type: "image/png" });

async function refreshImage() {
  const id = ++renderId;
  const scope = document.querySelector("[name=scope]:checked").value;
  $("message").textContent = "";
  try {
    const result = await makeImage(scope);
    if (id !== renderId) return;
    blob = result;
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = URL.createObjectURL(blob);
    $("preview").src = $("save").href = imageUrl;
    $("save").download = imageName();
    $("share").hidden = !navigator.canShare?.({ files: [imageFile()] });
  } catch (error) {
    console.error(error);
    if (id === renderId) $("message").textContent = "이미지를 만들지 못했어요. 닫고 다시 시도해 주세요.";
  }
}

$("make").addEventListener("click", async () => {
  $("make").disabled = true;
  await refreshImage();
  updateCount();
  $("dialog").showModal();
});
document.querySelectorAll("[name=scope]").forEach((r) => r.addEventListener("change", refreshImage));
document.querySelectorAll("[data-close]").forEach((button) =>
  button.addEventListener("click", () => button.closest("dialog").close()));
$("share").addEventListener("click", async () => {
  try {
    await navigator.share({ files: [imageFile()] });
  } catch (error) {
    if (error.name !== "AbortError") $("message").textContent = "공유하지 못했어요. 이미지를 저장한 뒤 올려 주세요.";
  }
});
$("reset").addEventListener("click", () => $("confirm").showModal());
$("confirm-yes").addEventListener("click", () => {
  $("confirm").close();
  seen.clear();
  document.querySelectorAll(".ticket input").forEach((input) => { input.checked = false; });
  saveChecks();
});
$("name").addEventListener("input", () => store.set(NAME, $("name").value));

document.title = SITE.title;
$("title").textContent = SITE.title;
$("footer").textContent = SITE.footer;
$("name").value = store.get(NAME) || "";
const css = document.documentElement.style;
css.setProperty("--desktop", SITE.colors.desktop);
css.setProperty("--window", SITE.colors.window);
css.setProperty("--title", SITE.colors.title);
css.setProperty("--title-end", SITE.colors.titleEnd);
renderList();
renderCalendar();
renderSummary($("band"), bandSummary());
showView();
document.querySelectorAll("[data-view]").forEach((button) =>
  button.addEventListener("click", () => setView(button.dataset.view)));
document.fonts.ready.then(fitRows);
addEventListener("resize", fitRows);
