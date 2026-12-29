const $ = (id) => document.getElementById(id);
const CHECKS = "freewill-checklist:checks";
const VIEW = "freewill-checklist:view";
const NAME = "freewill-checklist:name";
const BEST = "freewill-checklist:best";
const BEST_TITLE = "Highlight of the Year";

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
// 올해의 공연. 체크를 풀면 고르지 않은 것으로 봅니다.
const bestShow = () => seenShows().find((s) => String(s.id) === store.get(BEST));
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

// 아이콘 그림. 화면과 이미지가 같은 그림을 씁니다.
const ICONS = {
  check: "M9.6 18.2 3.9 12.5l2-2 3.7 3.7 8.5-8.5 2 2z",
  // 포스터가 없는 공연에 넣는 음표
  note: "M9 18.2a3.2 3.2 0 1 1-2-3V5.2L19 3v12.2a3.2 3.2 0 1 1-2-3V7.6L9 9z",
  pin: "M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2z",
  prev: "M14.6 5.4 16 6.8 10.8 12l5.2 5.2-1.4 1.4L8 12z",
  next: "M9.4 5.4 8 6.8l5.2 5.2L8 17.2l1.4 1.4L16 12z",
};
function icon(name, className) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  if (className) svg.setAttribute("class", className);
  svg.innerHTML = `<path fill="currentColor" fill-rule="evenodd" d="${ICONS[name]}"/>`;
  return svg;
}
function posterImage(show) {
  if (!show.poster) return icon("note");
  const image = el("img");
  image.loading = "lazy";
  image.alt = "";
  image.src = `img/s/${show.poster}`;
  return image;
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
    place.append(icon("pin", "pin"), el("span", "", address));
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

function monthButton(iconName, label, step) {
  const button = el("button");
  button.append(icon(iconName));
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
      cell.append(posterImage(show));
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
  pager.append(monthButton("prev", "이전 달", -1), title, monthButton("next", "다음 달", 1));
  const box = el("div", "card");
  box.append(pager, grid);
  card.append(box, list);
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
    text: `올해 공연 ${shows.length}번 중 ${items.length}번, ${percent}%를 다녀왔어요`,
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
    const row = el("li", count === max ? "top" : "");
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

// 다녀온 공연 중에서 올해의 공연을 하나 고릅니다. 다시 누르면 취소됩니다.
function bestPicker() {
  const block = el("div", "chart"), list = el("div", "picks"), chosen = el("p", "chosen");
  chosen.setAttribute("aria-live", "polite");
  let best = bestShow();
  const update = () => {
    for (const button of list.children) button.setAttribute("aria-pressed", String(button.dataset.id === String(best?.id)));
    chosen.replaceChildren();
    if (!best) return;
    const d = dateParts(best.date);
    chosen.append(el("b", "", best.title), ` ${d.main} ${d.sub} ${venueText(best)}`);
  };
  for (const show of seenShows()) {
    const button = el("button");
    button.type = "button";
    button.dataset.id = show.id;
    button.setAttribute("aria-label", `${show.title} ${dateParts(show.date).main}`);
    button.append(posterImage(show));
    if (!show.poster) button.append(el("span", "", show.title));
    button.addEventListener("click", () => {
      best = best === show ? undefined : show;
      store.set(BEST, best ? best.id : "");
      update();
    });
    list.append(button);
  }
  const heading = el("h3", "", BEST_TITLE);
  heading.append(el("small", "", "가장 좋았던 공연을 골라주세요"));
  block.append(heading, list, chosen);
  update();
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
  if (summary.progress) box.append(bestPicker());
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
      if (title === AREA_CHART) text.prepend(icon("pin", "pin"));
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
  $("shape").hidden = view !== "report";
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
      const thumb = el("span", "thumb"), mark = el("span", "mark");
      mark.append(icon("check"));
      thumb.append(posterImage(show), mark);
      ticket.append(input, thumb, showDate(show), showInfo(show));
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
const FONT = 'Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const { background: BG, main: MAIN, point: POINT, ink: INK } = SITE.colors;
const SUB = "#6a7384", LINE = "#e9ecf1", TRACK = "#e6ebf4";
const BAND = `${SITE.footer} @${SITE.instagram}`;
const FAN_PAGE = `Fan page @${SITE.contact}`;
const FRAME = { width: 1080, side: 40, top: 150, bottom: 88, gap: 20, pad: 32 };
const CARD_W = FRAME.width - FRAME.side * 2;

// 폰트를 못 받아도 기본 글꼴로 이미지를 만듭니다.
function loadFonts(text) {
  return Promise.allSettled([400, 600, 700].map((weight) => document.fonts.load(`${weight} 30px ${FONT}`, text)));
}

function fitText(ctx, text, width) {
  if (ctx.measureText(text).width <= width) return text;
  const chars = [...text];
  while (chars.length && ctx.measureText(chars.join("") + "…").width > width) chars.pop();
  return chars.join("") + "…";
}

// 글자를 쓰고 너비를 돌려줍니다. width를 넘으면 min 크기까지 줄이고, 그래도 넘치면 …로 자릅니다.
function drawText(ctx, value, x, y, { size = 28, weight = 400, color = INK, align = "left", width = Infinity, min = size } = {}) {
  const setFont = () => { ctx.font = `${weight} ${size}px ${FONT}`; };
  setFont();
  while (size > min && ctx.measureText(value).width > width) { size -= 1; setFont(); }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  const text = fitText(ctx, value, width);
  ctx.fillText(text, x, y);
  return ctx.measureText(text).width;
}

function roundPath(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function box(ctx, x, y, w, h, radius, color) {
  roundPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = color;
  ctx.fill();
}
const card = (ctx, y, h) => box(ctx, FRAME.side, y, CARD_W, h, 36, "#fff");

function drawIcon(ctx, name, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.fillStyle = color;
  ctx.fill(new Path2D(ICONS[name]), "evenodd");
  ctx.restore();
}

function loadPoster(show, folder = "img/s") {
  return new Promise((resolve) => {
    // 파일을 더블클릭해 연 화면에서는 브라우저가 그림 저장을 막아서 포스터를 뺍니다.
    if (!show.poster || location.protocol === "file:") return resolve(null);
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = `${folder}/${show.poster}`;
  });
}
async function loadPosters(items) {
  return new Map(await Promise.all(items.map(async (show) => [show.id, await loadPoster(show)])));
}

// 포스터를 상자에 꽉 차게 그립니다. lit이 아니면 흑백으로 흐리게 그립니다.
function drawPoster(ctx, poster, x, y, w, h, radius, lit = true) {
  if (!poster) {
    box(ctx, x, y, w, h, radius, lit ? "#e3ebfd" : "#eceef2");
    const size = Math.min(w, h) * 0.55;
    drawIcon(ctx, "note", x + (w - size) / 2, y + (h - size) / 2, size, lit ? MAIN : "#9aa3b2");
    return;
  }
  const tile = document.createElement("canvas");
  tile.width = Math.round(w);
  tile.height = Math.round(h);
  const tileCtx = tile.getContext("2d");
  const scale = Math.max(tile.width / poster.width, tile.height / poster.height);
  const sw = tile.width / scale, sh = tile.height / scale;
  tileCtx.imageSmoothingQuality = "high";
  tileCtx.drawImage(poster, (poster.width - sw) / 2, (poster.height - sh) / 2, sw, sh, 0, 0, tile.width, tile.height);
  if (!lit) {
    // 아이폰 사파리는 캔버스 흑백 필터가 없어서 직접 계산합니다.
    const pixels = tileCtx.getImageData(0, 0, tile.width, tile.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const [r, g, b] = pixels.data.subarray(i, i + 3);
      pixels.data.fill(0.21 * r + 0.72 * g + 0.07 * b, i, i + 3);
    }
    tileCtx.putImageData(pixels, 0, 0);
  }
  ctx.save();
  roundPath(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.globalAlpha = lit ? 1 : 0.4;
  ctx.drawImage(tile, x, y, w, h);
  ctx.restore();
}

function newImage(contentHeight, heading, status) {
  const { width: W, side, top, bottom } = FRAME;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = top + contentHeight + bottom;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, canvas.height);
  const statusWidth = drawText(ctx, status, W - side - 8, 100, { size: 30, weight: 600, color: MAIN, align: "right" });
  drawText(ctx, heading, side + 8, 102, { size: 52, weight: 700, min: 34, width: W - side * 2 - 16 - statusWidth - 28 });
  const footY = canvas.height - 36;
  drawText(ctx, BAND, side + 8, footY, { size: 26, color: SUB, width: 700 });
  drawText(ctx, FAN_PAGE, W - side - 8, footY, { size: 24, color: SUB, align: "right" });
  return { canvas, ctx };
}

// 날짜, 요일, 공연명, 공연장을 한 줄로 씁니다.
function drawShowLine(ctx, show, x, baseline, width, active = true) {
  const d = dateParts(show.date);
  drawText(ctx, d.main, x, baseline, { size: 27, color: SUB });
  drawText(ctx, d.sub, x + 84, baseline, { size: 27, color: SUB });
  const room = width - 132, venue = venueText(show);
  let size = 31, titleWidth, venueWidth;
  do {
    size -= 1;
    ctx.font = `600 ${size}px ${FONT}`;
    titleWidth = ctx.measureText(show.title).width;
    ctx.font = `400 ${Math.round(size * 0.86)}px ${FONT}`;
    venueWidth = venue ? ctx.measureText(venue).width + 12 : 0;
  } while (titleWidth + venueWidth > room && size > 22);
  const used = drawText(ctx, show.title, x + 132, baseline,
    { size, weight: active ? 600 : 400, color: active ? INK : SUB, width: room - venueWidth });
  drawText(ctx, venue, x + 132 + used + 12, baseline, { size: Math.round(size * 0.86), color: SUB });
}

function drawTicket(ctx, show, poster, y, h) {
  const checked = seen.has(show.id);
  const x = FRAME.side + FRAME.pad, thumbW = 48, thumbH = 60, thumbY = y + (h - thumbH) / 2;
  drawPoster(ctx, poster, x, thumbY, thumbW, thumbH, 9, checked);
  const cx = x + thumbW, cy = thumbY + thumbH - 12;
  const circle = (radius, color) => {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  circle(19, "#fff");
  if (checked) {
    circle(16, POINT);
    drawIcon(ctx, "check", cx - 11, cy - 11, 22, "#fff");
  } else {
    circle(15, "#aab3c1");
    circle(12.5, "#fff");
  }
  drawShowLine(ctx, show, x + 86, y + h / 2 + 10, CARD_W - FRAME.pad * 2 - 86, checked);
}

async function drawImage(items) {
  const heading = imageHeading();
  const ROW = 74, GROUP = 56;
  const [posters] = await Promise.all([
    loadPosters(items),
    loadFonts(heading + BAND + FAN_PAGE + "0123456789.@개중일월화수목금토…" + items.map((s) => s.title + s.venue + s.group).join("")),
  ]);
  const sections = groups(items);
  const height = 32 + sections.reduce((sum, [group, list]) => sum + (group ? GROUP : 0) + list.length * ROW, 0);
  const { canvas, ctx } = newImage(height, heading, `${shows.length}개 중 ${seenShows().length}개`);
  card(ctx, FRAME.top, height);
  let y = FRAME.top + 16;
  for (const [group, list] of sections) {
    if (group) {
      drawText(ctx, group, FRAME.side + FRAME.pad, y + 40, { size: 28, weight: 700, width: CARD_W - FRAME.pad * 2 });
      y += GROUP;
    }
    for (const show of list) {
      drawTicket(ctx, show, posters.get(show.id), y, ROW);
      y += ROW;
    }
  }
  return toBlob(canvas);
}

async function drawCalendarImage() {
  const month = MONTHS[monthIndex];
  const items = month.days.flatMap((d) => d.items);
  const label = `${month.key.slice(0, 4)}년 ${month.label}`;
  const [posters] = await Promise.all([
    loadPosters(items),
    loadFonts(SITE.title + BAND + label + FAN_PAGE + "0123456789.@공연개월일화수목금토…" + items.map((s) => s.title + s.venue).join("")),
  ]);
  const { side, top, gap, pad } = FRAME;
  const CELL_H = 166, HEAD = 156, LINE_H = 66;
  const cellW = (CARD_W - 48) / 7;
  const gridH = HEAD + month.rows * CELL_H + 24, listH = items.length * LINE_H + 36;
  const { canvas, ctx } = newImage(gridH + gap + listH, SITE.title, `공연 ${items.length}개`);
  card(ctx, top, gridH);
  drawText(ctx, label, FRAME.width / 2, top + 76, { size: 46, weight: 700, align: "center" });
  const center = (column) => side + 24 + cellW * (column + 0.5);
  WEEKDAYS.forEach((weekday, i) => drawText(ctx, weekday, center(i), top + 134, { size: 26, color: SUB, align: "center" }));
  for (const { day, items: [show] } of month.days) {
    const index = month.offset + day - 1, column = index % 7;
    const y = top + HEAD + Math.floor(index / 7) * CELL_H;
    if (!show) {
      drawText(ctx, String(day), center(column), y + CELL_H / 2 + 10, { size: 30, color: SUB, align: "center" });
      continue;
    }
    const x = center(column) - cellW / 2 + 5;
    drawPoster(ctx, posters.get(show.id), x, y + 5, cellW - 10, CELL_H - 10, 16);
    ctx.font = `700 26px ${FONT}`;
    const badge = ctx.measureText(String(day)).width + 20;
    box(ctx, x + 8, y + 13, badge, 36, 10, "rgba(27,33,48,.82)");
    drawText(ctx, String(day), x + 18, y + 40, { size: 26, weight: 700, color: "#fff" });
  }
  const listY = top + gridH + gap;
  card(ctx, listY, listH);
  items.forEach((show, i) => drawShowLine(ctx, show, side + pad, listY + 18 + i * LINE_H + LINE_H / 2 + 10, CARD_W - pad * 2));
  return toBlob(canvas);
}

function toBlob(canvas) {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}

function imageHeading() {
  const name = $("name").value.trim();
  return name ? `${name}의 ${SITE.title}` : SITE.title;
}

async function drawSummaryImage(summary, heading, status) {
  const { columns = [], bars = [], facts, progress } = summary;
  await loadFonts(heading + BAND + status + summary.title + summary.big + summary.text +
    FAN_PAGE + "0123456789…" + [facts, columns, bars].flat(4).join(""));
  const { side, top, gap, pad } = FRAME;
  const left = side + pad + 4, inner = CARD_W - pad * 2 - 8, labelW = 290;
  const FACT = 116, COLUMNS = 370;
  const barsH = (rows) => 104 + rows.length * 50;
  const heroH = progress ? 390 : 320;
  const height = heroH + columns.length * (gap + COLUMNS) +
    bars.reduce((sum, [, rows]) => sum + gap + barsH(rows), 0) + gap + facts.length * FACT + 24;
  const { canvas, ctx } = newImage(height, heading, status);
  const cardTitle = (title, y) => drawText(ctx, title, left, y + 56, { size: 30, weight: 700 });

  let y = top;
  card(ctx, y, heroH);
  drawText(ctx, summary.title, left, y + 64, { size: 30, weight: 600, color: SUB });
  drawText(ctx, summary.big, left - 4, y + 210, { size: 150, weight: 700, color: MAIN });
  drawText(ctx, summary.text, left, y + 272, { size: 34, width: inner });
  if (progress) {
    const step = (inner + 6) / shows.length;
    shows.forEach((_, i) => box(ctx, left + i * step, y + 312, step - 6, 28, 8, i < progress ? POINT : TRACK));
  }
  y += heroH + gap;

  for (const [title, rows] of columns) {
    card(ctx, y, COLUMNS);
    cardTitle(title, y);
    const max = Math.max(...rows.map(([, count]) => count));
    const base = y + 306, step = inner / rows.length;
    rows.forEach(([name, count], i) => {
      const x = left + step * (i + 0.5), size = (count / max) * 180;
      const color = count === max ? POINT : MAIN;
      if (count) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 28, base - size, 56, size);
        ctx.clip();
        box(ctx, x - 28, base - size, 56, size + 12, 10, color);
        ctx.restore();
      }
      drawText(ctx, String(count), x, base - size - 12, { size: 26, weight: 600, align: "center" });
      drawText(ctx, name, x, base + 38, { size: 26, color: SUB, align: "center" });
    });
    ctx.fillStyle = LINE;
    ctx.fillRect(left, base, inner, 2);
    y += COLUMNS + gap;
  }
  for (const [title, rows] of bars) {
    card(ctx, y, barsH(rows));
    cardTitle(title, y);
    const max = rows[0][1], indent = title === AREA_CHART ? 38 : 0;
    rows.forEach(([name, count], i) => {
      const rowY = y + 82 + i * 50, size = (count / max) * (inner - labelW - 60);
      if (indent) drawIcon(ctx, "pin", left - 3, rowY + 7, 32, POINT);
      drawText(ctx, name, left + indent, rowY + 33, { size: 27, width: labelW - 20 - indent });
      box(ctx, left + labelW, rowY + 9, size, 28, 8, count === max ? POINT : MAIN);
      drawText(ctx, String(count), left + labelW + size + 14, rowY + 33, { size: 26, weight: 600 });
    });
    y += barsH(rows) + gap;
  }
  card(ctx, y, facts.length * FACT + 24);
  facts.forEach(([label, value, note], i) => {
    const rowY = y + 12 + i * FACT;
    drawText(ctx, label, left, rowY + 50, { size: 27, color: SUB });
    drawText(ctx, value, left + labelW, rowY + 51, { size: 33, weight: 600, min: 24, width: inner - labelW });
    drawText(ctx, note, left + labelW, rowY + 91, { size: 27, color: SUB, width: inner - labelW });
  });
  return toBlob(canvas);
}

// 인스타 스토리 크기(1080×1920). 위아래는 인스타 버튼에 가려져서 비워 둡니다.
async function drawStory(summary, best) {
  const heading = imageHeading();
  const [poster] = await Promise.all([
    best ? loadPoster(best, "img") : null,
    loadFonts(heading + BAND + summary.big + summary.text + BEST_TITLE + FAN_PAGE + "0123456789.@일월화수목금토…" +
      summary.facts.flat().join("") + (best ? best.title + best.venue : "")),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = FRAME.width;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const { side, gap } = FRAME, top = 250, bottom = 1670;
  const left = side + 44, inner = CARD_W - 88, middle = canvas.width / 2;
  drawText(ctx, heading, side + 8, 208, { size: 60, weight: 700, min: 34, width: CARD_W - 16 });
  drawText(ctx, BAND, side + 8, bottom + 58, { size: 28, color: SUB, width: 700 });
  drawText(ctx, FAN_PAGE, canvas.width - side - 8, bottom + 58, { size: 26, color: SUB, align: "right" });

  // 다녀온 횟수
  const countH = best ? 304 : 500, big = best ? 128 : 270;
  card(ctx, top, countH);
  drawText(ctx, summary.big, left - 4, top + countH - 164, { size: big, weight: 700, color: MAIN });
  drawText(ctx, summary.text, left, top + countH - 98, { size: 38, min: 28, width: inner });
  const step = (inner + 6) / shows.length;
  shows.forEach((_, i) => box(ctx, left + i * step, top + countH - 66, step - 6, 28, 8, i < summary.progress ? POINT : TRACK));
  const next = top + countH + gap;

  if (!best) {
    // 올해의 공연을 고르지 않았으면 기록을 크게 보여줍니다.
    card(ctx, next, bottom - next);
    const row = (bottom - next - 40) / summary.facts.length;
    summary.facts.forEach(([label, value, note], i) => {
      const y = next + 20 + row * (i + 0.5);
      drawText(ctx, label, left, y - 42, { size: 30, color: SUB });
      drawText(ctx, value, left, y + 12, { size: 46, weight: 700, min: 30, width: inner });
      drawText(ctx, note, left, y + 58, { size: 30, color: SUB, width: inner });
    });
    return toBlob(canvas);
  }

  // 올해의 공연
  const factH = 294, bestH = bottom - next - gap - factH;
  card(ctx, next, bestH);
  box(ctx, middle - 190, next + 28, 380, 58, 18, "#fdeadb");
  drawText(ctx, BEST_TITLE, middle, next + 68, { size: 32, weight: 700, color: "#b04a00", align: "center" });
  const areaH = bestH - 264, scale = poster ? Math.min(inner / poster.width, areaH / poster.height) : 0;
  const w = poster ? poster.width * scale : areaH * 0.8, h = poster ? poster.height * scale : areaH;
  drawPoster(ctx, poster, middle - w / 2, next + 110 + (areaH - h) / 2, w, h, 24);
  const d = dateParts(best.date);
  drawText(ctx, best.title, middle, next + bestH - 86, { size: 48, weight: 700, min: 30, width: inner, align: "center" });
  drawText(ctx, `${d.main} ${d.sub} ${venueText(best)}`, middle, next + bestH - 36, { size: 32, color: SUB, width: inner, align: "center" });

  const factY = bottom - factH, half = inner / 2;
  card(ctx, factY, factH);
  summary.facts.forEach(([label, value, note], i) => {
    const x = left + half * (i % 2), width = half - 24;
    if (i < 2) {
      // 공연장과 달은 굵게, 횟수는 작고 연하게 써서 구분합니다.
      drawText(ctx, label, x, factY + 50, { size: 26, color: SUB });
      ctx.font = `400 28px ${FONT}`;
      const room = width - ctx.measureText(note).width - 12;
      const used = drawText(ctx, value, x, factY + 98, { size: 40, weight: 700, min: 24, width: room });
      drawText(ctx, note, x + used + 12, factY + 98, { size: 28, color: SUB });
      return;
    }
    drawText(ctx, label, x, factY + 166, { size: 26, color: SUB });
    drawText(ctx, value, x, factY + 212, { size: 36, weight: 700, min: 22, width });
    drawText(ctx, note, x, factY + 254, { size: 26, color: SUB, width });
  });
  return toBlob(canvas);
}

const isStory = () => view === "report" && document.querySelector("[name=shape]:checked").value === "story";
const imageName = () => ({
  list: "my-concerts.png",
  calendar: `freewill-${MONTHS[monthIndex].key}.png`,
  report: isStory() ? "my-story.png" : "my-report.png",
  band: "freewill-report.png",
})[view];
function makeImage(scope) {
  if (view === "calendar") return drawCalendarImage();
  if (isStory()) return drawStory(reportSummary(), bestShow());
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
    $("preview").classList.toggle("story", isStory());
    $("save").download = imageName();
    $("share").hidden = !canShareImage();
    $("hint").textContent = saveHint();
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
document.querySelectorAll("[name=scope], [name=shape]").forEach((r) => r.addEventListener("change", refreshImage));
document.querySelectorAll("[data-close]").forEach((button) =>
  button.addEventListener("click", () => button.closest("dialog").close()));
// 아이폰은 웹에서 받은 파일이 사진 앱이 아니라 파일 앱에 들어갑니다.
// 그래서 저장 버튼도 공유 창을 열어 "이미지 저장"으로 사진 앱에 넣게 합니다.
const isIPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const canShareImage = () => Boolean(navigator.canShare?.({ files: [imageFile()] }));
function saveHint() {
  if (isIPhone && canShareImage()) return "이미지 저장을 누른 뒤, 열리는 창에서 '이미지 저장'을 고르면 사진 앱에 들어가요.";
  if (/Android/.test(navigator.userAgent)) return "저장한 이미지는 갤러리의 다운로드(Download) 앨범에서 볼 수 있어요. 안 되면 이미지를 길게 눌러 저장하세요.";
  return "저장 버튼이 안 되면 이미지를 길게 눌러 저장하세요.";
}
$("save").addEventListener("click", (event) => {
  if (!isIPhone || !blob || !canShareImage()) return;
  event.preventDefault();
  shareImage();
});
$("share").addEventListener("click", shareImage);
async function shareImage() {
  try {
    await navigator.share({ files: [imageFile()] });
  } catch (error) {
    if (error.name !== "AbortError") $("message").textContent = "창을 열지 못했어요. 이미지를 길게 눌러 저장해 주세요.";
  }
}
$("reset").addEventListener("click", () => $("confirm").showModal());
$("confirm-yes").addEventListener("click", () => {
  $("confirm").close();
  seen.clear();
  store.set(BEST, "");
  document.querySelectorAll(".ticket input").forEach((input) => { input.checked = false; });
  saveChecks();
});
$("name").addEventListener("input", () => store.set(NAME, $("name").value));

document.title = SITE.title;
$("title").textContent = SITE.title;
$("footer").textContent = SITE.footer;
$("insta").textContent = `@${SITE.instagram}`;
$("insta").href = `https://www.instagram.com/${SITE.instagram}/`;
$("contact").textContent = `@${SITE.contact}`;
$("contact").href = `https://www.instagram.com/${SITE.contact}/`;
$("name").value = store.get(NAME) || "";
const css = document.documentElement.style;
css.setProperty("--bg", BG);
css.setProperty("--main", MAIN);
css.setProperty("--point", POINT);
css.setProperty("--ink", INK);
renderList();
renderCalendar();
renderSummary($("band"), bandSummary());
showView();
document.querySelectorAll("[data-view]").forEach((button) =>
  button.addEventListener("click", () => setView(button.dataset.view)));
document.fonts.ready.then(fitRows);
addEventListener("resize", fitRows);
