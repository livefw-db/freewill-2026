const $ = (id) => document.getElementById(id);
const CHECKS = "freewill-checklist:checks";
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

// 도트 체크 모양. 화면과 이미지가 같은 그림을 씁니다.
const CHECK = [
  ".........",
  "........X",
  ".......XX",
  "X.....XX.",
  "XX...XX..",
  ".XX.XX...",
  "..XXX....",
  "...X.....",
  ".........",
];
function eachDot(draw) {
  CHECK.forEach((row, y) => [...row].forEach((dot, x) => { if (dot === "X") draw(x, y); }));
}

function checkMark() {
  let path = "";
  eachDot((x, y) => { path += `M${x} ${y}h1v1h-1z`; });
  const mark = el("span", "mark");
  mark.setAttribute("aria-hidden", "true");
  mark.innerHTML = `<svg viewBox="0 0 9 9" shape-rendering="crispEdges"><path fill="currentColor" d="${path}"/></svg>`;
  return mark;
}

function renderList() {
  for (const [name, items] of groups(shows)) {
    const section = el("section");
    const tickets = el("div", "tickets");
    for (const show of items) {
      const d = dateParts(show.date);
      const ticket = el("label", "ticket");
      const input = el("input");
      input.type = "checkbox";
      input.checked = seen.has(show.id);
      input.addEventListener("change", () => {
        input.checked ? seen.add(show.id) : seen.delete(show.id);
        saveChecks();
      });
      const date = el("span", "date");
      date.append(el("b", "", d.main), d.sub);
      const info = el("span", "info");
      info.append(el("b", "", show.title), el("span", "", venueText(show)));
      ticket.append(input, checkMark(), date, info);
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
  $("count").textContent = `${shows.length}개 중 ${count}개`;
  $("make").disabled = $("reset").disabled = count === 0;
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
  if (checked) {
    ctx.fillStyle = SITE.colors.check;
    ctx.fillRect(boxX, boxY, 36, 36);
  }
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = 4;
  ctx.strokeRect(boxX + 2, boxY + 2, 32, 32);
  if (checked) eachDot((dx, dy) => ctx.fillRect(boxX + 4 + dx * 3, boxY + 4 + dy * 3, 3, 3));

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
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}

const imageFile = () => new File([blob], "my-concerts.png", { type: "image/png" });

async function refreshImage() {
  const id = ++renderId;
  const scope = document.querySelector("[name=scope]:checked").value;
  $("message").textContent = "";
  try {
    const result = await drawImage(scope === "all" ? shows : seenShows());
    if (id !== renderId) return;
    blob = result;
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = URL.createObjectURL(blob);
    $("preview").src = $("save").href = imageUrl;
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
$("description").textContent = SITE.description;
$("footer").textContent = SITE.footer;
$("name").value = store.get(NAME) || "";
const css = document.documentElement.style;
css.setProperty("--bg", SITE.colors.background);
css.setProperty("--ink", SITE.colors.ink);
css.setProperty("--check", SITE.colors.check);
css.setProperty("--sky", SITE.colors.sky);
renderList();
updateCount();
fitRows();
document.fonts.ready.then(fitRows);
renderScene();
addEventListener("resize", () => { fitRows(); renderScene(); });
