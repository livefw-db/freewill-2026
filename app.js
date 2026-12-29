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

// 체크하면 찍히는 네 갈래 별. 화면과 이미지가 같은 그림을 씁니다.
const STAR = [
  "....X....",
  "....X....",
  "...XXX...",
  "..XXXXX..",
  "XXXXXXXXX",
  "..XXXXX..",
  "...XXX...",
  "....X....",
  "....X....",
];
function eachDot(draw) {
  STAR.forEach((row, y) => [...row].forEach((dot, x) => { if (dot === "X") draw(x, y); }));
}

function starMark() {
  let path = "";
  eachDot((x, y) => { path += `M${x} ${y}h1v1h-1z`; });
  const mark = el("span", "mark");
  mark.setAttribute("aria-hidden", "true");
  mark.innerHTML = `<svg viewBox="0 0 9 9" shape-rendering="crispEdges"><path fill="currentColor" d="${path}"/></svg>`;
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
  const showWeeks = new Set(days.filter((d) => d.items.length).map((d) => Math.floor((offset + d.day - 1) / 7)));
  // 한 달이 한 화면에 들어오도록 포스터 높이를 계산할 때 씁니다.
  card.style.setProperty("--tall", showWeeks.size);
  card.style.setProperty("--short", rows - showWeeks.size);
  card.style.setProperty("--shows", days.reduce((sum, d) => sum + d.items.length, 0));
  const grid = el("div", "days");
  const list = el("ul", "shows");
  for (const weekday of WEEKDAYS) grid.append(el("span", "", weekday));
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
        cell.append(starMark());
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

let view = store.get(VIEW) === "calendar" ? "calendar" : "list";
function showView() {
  $("list").hidden = view !== "list";
  $("calendar").hidden = view !== "calendar";
  $("reset").hidden = $("scope").hidden = document.querySelector(".name").hidden = view === "calendar";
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
      ticket.append(input, starMark(), showDate(show), showInfo(show));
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
  const calendar = view === "calendar";
  $("count").textContent = calendar ? `공연 ${shows.length}개` : `${shows.length}개 중 ${count}개`;
  $("reset").disabled = count === 0;
  $("make").disabled = !calendar && count === 0;
}

function saveChecks() {
  store.set(CHECKS, JSON.stringify([...seen]));
  updateCount();
}

// 화면 너비에 맞춰 배경 그림을 다시 그립니다.
let sceneSize = "";
function renderScene() {
  const DOT = 3;
  const cols = Math.ceil(innerWidth / DOT / 2) * 2;
  const rows = Math.ceil($("scene").clientHeight / DOT);
  if (`${cols}x${rows}` === sceneSize) return;
  sceneSize = `${cols}x${rows}`;
  const canvas = drawScene(cols, rows, SITE.colors);
  canvas.style.width = `${cols * DOT}px`;
  $("scene").replaceChildren(canvas);
}

// ── 이미지 그리기 ──────────────────────────────
const FONT = "Galmuri11, monospace";

function fitText(ctx, text, width) {
  if (ctx.measureText(text).width <= width) return text;
  const chars = [...text];
  while (chars.length && ctx.measureText(chars.join("") + "…").width > width) chars.pop();
  return chars.join("") + "…";
}

// 모서리가 계단처럼 깎인 상자
function dotBox(ctx, x, y, w, h, dot) {
  ctx.beginPath();
  ctx.rect(x + dot * 2, y, w - dot * 4, dot);
  ctx.rect(x + dot, y + dot, w - dot * 2, dot);
  ctx.rect(x, y + dot * 2, w, h - dot * 4);
  ctx.rect(x + dot, y + h - dot * 2, w - dot * 2, dot);
  ctx.rect(x + dot * 2, y + h - dot, w - dot * 4, dot);
  ctx.fill();
}

function drawTicket(ctx, show, x, y, w, h) {
  const checked = seen.has(show.id);
  const d = dateParts(show.date);
  const color = checked ? SITE.colors.ink : "#fff";
  ctx.fillStyle = checked ? SITE.colors.ink : "rgba(24,54,168,.82)";
  dotBox(ctx, x, y, w, h, 4);
  if (checked) {
    ctx.fillStyle = "#fff";
    dotBox(ctx, x + 4, y + 4, w - 8, h - 8, 4);
  }

  const boxX = x + 16, boxY = y + (h - 36) / 2;
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = 4;
  ctx.strokeRect(boxX + 2, boxY + 2, 32, 32);
  if (checked) {
    ctx.fillRect(boxX, boxY, 36, 36);
    ctx.fillStyle = SITE.colors.check;
    eachDot((dx, dy) => ctx.fillRect(boxX + 5 + dx * 3, boxY + 5 + dy * 3, 3, 3));
    ctx.fillStyle = color;
  }

  // 갈무리 글꼴은 12의 배수 크기에서 도트가 또렷합니다.
  const baseline = y + h / 2 + 9;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(d.main, x + 72, baseline);
  ctx.font = `400 24px ${FONT}`;
  ctx.fillText(d.sub, x + 160, baseline);

  const venue = venueText(show);
  const textX = x + 208;
  const textWidth = w - 224;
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

const CAL = { width: 1080, pad: 40, cellW: 138, tall: 172, short: 56, head: 72, line: 64, foot: 14 };
// 공연이 있는 주만 포스터가 들어가도록 높게 잡습니다.
function monthLayout(month) {
  const weeks = Array(month.rows).fill(CAL.short);
  month.days.forEach(({ day, items }) => {
    if (items.length) weeks[Math.floor((month.offset + day - 1) / 7)] = CAL.tall;
  });
  const grid = weeks.reduce((sum, h) => sum + h, 0);
  const items = month.days.flatMap((d) => d.items);
  return { ...month, weeks, grid, items, height: CAL.head + grid + 12 + items.length * CAL.line + CAL.foot };
}

function drawMonth(ctx, month, posters, x, y, w, h) {
  ctx.fillStyle = "rgba(24,54,168,.86)";
  dotBox(ctx, x, y, w, h, 4);
  const left = x + Math.round((w - CAL.cellW * 7) / 2);
  const centerText = (text, column, baseline) => ctx.fillText(
    text, Math.round(left + column * CAL.cellW + (CAL.cellW - ctx.measureText(text).width) / 2), baseline);
  ctx.font = `400 24px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,.8)";
  WEEKDAYS.forEach((weekday, i) => centerText(weekday, i, y + 46));

  for (const { day, items } of month.days) {
    const index = month.offset + day - 1;
    const column = index % 7;
    const week = Math.floor(index / 7);
    const top = y + CAL.head + month.weeks.slice(0, week).reduce((sum, value) => sum + value, 0);
    if (!items.length) {
      ctx.fillStyle = "rgba(255,255,255,.8)";
      ctx.font = `400 24px ${FONT}`;
      centerText(String(day), column, top + month.weeks[week] / 2 + 10);
      continue;
    }
    const boxX = left + column * CAL.cellW + 3, boxY = top + 3, boxW = CAL.cellW - 6, boxH = CAL.tall - 6;
    ctx.fillStyle = SITE.colors.ink;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    const poster = posters.get(items[0].id);
    if (poster) {
      const scale = Math.max(boxW / poster.width, boxH / poster.height);
      const sw = boxW / scale, sh = boxH / scale;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(poster, (poster.width - sw) / 2, (poster.height - sh) / 2, sw, sh, boxX, boxY, boxW, boxH);
    } else {
      ctx.fillStyle = SITE.colors.check;
      eachDot((dx, dy) => ctx.fillRect(boxX + 30 + dx * 8, boxY + 47 + dy * 8, 8, 8));
    }
    ctx.font = `700 36px ${FONT}`;
    ctx.fillStyle = SITE.colors.ink;
    ctx.fillRect(boxX, boxY, Math.ceil(ctx.measureText(String(day)).width) + 12, 40);
    ctx.fillStyle = SITE.colors.check;
    ctx.fillText(String(day), boxX + 6, boxY + 33);
  }

  let lineY = y + CAL.head + month.grid + 12;
  for (const show of month.items) {
    ctx.fillStyle = "rgba(255,255,255,.25)";
    ctx.fillRect(left, lineY, CAL.cellW * 7, 2);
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
    ctx.fillStyle = "#fff";
    ctx.fillText(title, textX, baseline);
    const venueX = Math.round(textX + ctx.measureText(title).width + 16);
    ctx.font = `400 ${size}px ${FONT}`;
    ctx.fillText(venue, venueX, baseline);
    ctx.fillStyle = SITE.colors.check;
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
  const allText = SITE.title + SITE.footer + label + "0123456789.@월일화수목금토…" + month.items.map((s) => s.title + s.venue).join("");
  const [loaded] = await Promise.all([
    Promise.all(month.items.map(async (show) => [show.id, await loadPoster(show)])),
    Promise.allSettled([
      document.fonts.load(`400 24px ${FONT}`, allText),
      document.fonts.load(`700 24px ${FONT}`, allText),
    ]),
  ]);
  const { width: W, pad: PAD } = CAL;
  const top = 160;
  const height = top + month.height + 68;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const DOT = 6, sceneRows = Math.ceil(height / DOT);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(drawScene(W / DOT, sceneRows, SITE.colors), 0, 0, W, sceneRows * DOT);

  ctx.fillStyle = SITE.colors.ink;
  ctx.font = `400 24px ${FONT}`;
  ctx.fillText(fitText(ctx, SITE.title, W - PAD * 2), PAD, 54);
  ctx.font = `700 72px ${FONT}`;
  ctx.fillText(label, PAD, 134);
  drawMonth(ctx, month, new Map(loaded), PAD, top, W - PAD * 2, month.height);

  ctx.fillStyle = "#fff";
  ctx.font = `400 24px ${FONT}`;
  ctx.fillText(fitText(ctx, SITE.footer, W - PAD * 2), PAD, height - 26);
  return toBlob(canvas);
}

async function drawImage(items) {
  const name = $("name").value.trim();
  const heading = name ? `${name}의 ${SITE.title}` : SITE.title;
  const allText = heading + SITE.footer + "0123456789.@개중일월화수목금토…" +
    items.map((s) => s.title + s.venue + s.group).join("");
  // 폰트를 못 받아도 기본 글꼴로 이미지를 만듭니다.
  await Promise.allSettled([
    document.fonts.load(`400 24px ${FONT}`, allText),
    document.fonts.load(`700 24px ${FONT}`, allText),
  ]);

  const W = 1080, PAD = 40, GAP = 8, ROW = 56;
  const sections = groups(items);
  const top = 130;
  const bottom = SITE.footer ? 64 : 32;
  const height = top + bottom + sections.reduce(
    (sum, [group, list]) => sum + (group ? 44 : 0) + list.length * (ROW + GAP) + 12, 0);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const DOT = 6;
  const sceneRows = Math.ceil(height / DOT);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(drawScene(W / DOT, sceneRows, SITE.colors), 0, 0, W, sceneRows * DOT);

  ctx.fillStyle = SITE.colors.ink;
  const total = `${shows.length}개 중 ${seenShows().length}개`;
  ctx.font = `700 24px ${FONT}`;
  const totalWidth = ctx.measureText(total).width;
  ctx.fillText(total, Math.round(W - PAD - totalWidth), 84);
  const headingWidth = W - PAD * 2 - totalWidth - 24;
  let size = 72;
  do { size -= 12; ctx.font = `700 ${size}px ${FONT}`; }
  while (ctx.measureText(heading).width > headingWidth && size > 24);
  ctx.fillText(fitText(ctx, heading, headingWidth), PAD, 84);

  let y = top;
  for (const [group, list] of sections) {
    if (group) {
      ctx.fillStyle = "#fff";
      ctx.font = `700 24px ${FONT}`;
      ctx.fillText(fitText(ctx, group, W - PAD * 2), PAD, y + 28);
      y += 44;
    }
    list.forEach((show, i) => drawTicket(
      ctx, show,
      PAD, y + i * (ROW + GAP),
      W - PAD * 2, ROW));
    y += list.length * (ROW + GAP) + 12;
  }
  if (SITE.footer) {
    ctx.fillStyle = "#fff";
    ctx.font = `400 24px ${FONT}`;
    ctx.fillText(fitText(ctx, SITE.footer, W - PAD * 2), PAD, height - 30);
  }
  return toBlob(canvas);
}

const imageName = () => (view === "calendar" ? `freewill-${MONTHS[monthIndex].key}.png` : "my-concerts.png");
const imageFile = () => new File([blob], imageName(), { type: "image/png" });

async function refreshImage() {
  const id = ++renderId;
  const scope = document.querySelector("[name=scope]:checked").value;
  $("message").textContent = "";
  try {
    const result = await (view === "calendar" ? drawCalendarImage() : drawImage(scope === "all" ? shows : seenShows()));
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
$("detail-close").addEventListener("click", () => $("detail").close());
$("close").addEventListener("click", () => $("dialog").close());
$("share").addEventListener("click", async () => {
  try {
    await navigator.share({ files: [imageFile()] });
  } catch (error) {
    if (error.name !== "AbortError") $("message").textContent = "공유하지 못했어요. 이미지를 저장한 뒤 올려 주세요.";
  }
});
$("reset").addEventListener("click", () => {
  if (!confirm("체크한 공연을 모두 해제할까요?")) return;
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
css.setProperty("--bg", SITE.colors.background);
css.setProperty("--ink", SITE.colors.ink);
css.setProperty("--check", SITE.colors.check);
css.setProperty("--sky", SITE.colors.sky);
renderList();
renderCalendar();
showView();
document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => {
  view = button.dataset.view;
  store.set(VIEW, view);
  showView();
}));
document.fonts.ready.then(fitRows);
renderScene();
addEventListener("resize", () => { fitRows(); renderScene(); });
