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
      info.append(el("b", "", show.title), el("span", "", show.venue));
      const mark = el("span", "mark", SITE.stamp);
      mark.setAttribute("aria-hidden", "true");
      ticket.append(input, date, info, mark);
      tickets.append(ticket);
    }
    section.append(el("h2", "", name), tickets);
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

// ── 이미지 그리기 ──────────────────────────────
const DISPLAY = '"Black Han Sans", sans-serif';
const BODY = '"IBM Plex Sans KR", sans-serif';

function fitText(ctx, text, width) {
  if (ctx.measureText(text).width <= width) return text;
  const chars = [...text];
  while (chars.length && ctx.measureText(chars.join("") + "…").width > width) chars.pop();
  return chars.join("") + "…";
}

function drawTicket(ctx, show, x, y, w, h) {
  const checked = seen.has(show.id);
  const d = dateParts(show.date);
  const color = checked ? SITE.colors.ink : "#fff";
  ctx.fillStyle = checked ? "#fff" : "rgba(255,255,255,.1)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();

  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  const middle = y + h / 2 + 1;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(x + 112, y + 4);
  ctx.lineTo(x + 112, y + h - 4);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = `400 25px ${DISPLAY}`;
  ctx.fillText(d.main, x + 12, middle);
  ctx.font = `400 17px ${BODY}`;
  ctx.fillText(d.sub, x + 86, middle);

  // 공연명과 공연장이 한 줄에 들어갈 때까지 글자를 줄입니다.
  const textX = x + 124;
  const textWidth = w - 124 - (checked ? 60 : 12);
  const gap = show.venue ? 10 : 0;
  let size = 22, titleWidth, venueWidth;
  do {
    ctx.font = `400 ${size * 0.82}px ${BODY}`;
    venueWidth = ctx.measureText(show.venue).width;
    ctx.font = `600 ${size}px ${BODY}`;
    titleWidth = ctx.measureText(show.title).width;
    size -= 0.5;
  } while (titleWidth + gap + venueWidth > textWidth && size >= 14);
  size += 0.5;
  const title = fitText(ctx, show.title, textWidth - gap - venueWidth);
  ctx.fillText(title, textX, middle);
  titleWidth = ctx.measureText(title).width;
  ctx.font = `400 ${size * 0.82}px ${BODY}`;
  ctx.fillText(show.venue, textX + titleWidth + gap, middle);

  if (checked) {
    ctx.save();
    ctx.translate(x + w - 32, y + h / 2);
    ctx.rotate(-0.24);
    ctx.strokeStyle = ctx.fillStyle = SITE.colors.stamp;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.font = `400 16px ${DISPLAY}`;
    ctx.fillText(SITE.stamp, 0, 1, 37);
    ctx.restore();
  }
  ctx.textBaseline = "alphabetic";
}

async function drawImage(items) {
  const name = $("name").value.trim();
  const heading = name ? `${name}의 ${SITE.title}` : SITE.title;
  const allText = heading + SITE.stamp + SITE.footer + "0123456789.개중일월화수목금토…" +
    items.map((s) => s.title + s.venue + s.group).join("");
  // 폰트를 못 받아도 기본 글꼴로 이미지를 만듭니다.
  await Promise.allSettled([
    document.fonts.load(`400 32px ${DISPLAY}`, allText),
    document.fonts.load(`400 20px ${BODY}`, allText),
    document.fonts.load(`600 25px ${BODY}`, allText),
  ]);

  const W = 1080, PAD = 40, GAP = 8, ROW = 56;
  const cols = items.length > 8 ? 2 : 1;
  const colW = (W - PAD * 2 - GAP * (cols - 1)) / cols;
  const sections = groups(items);
  const top = 122;
  const bottom = SITE.footer ? 64 : 32;
  const height = top + bottom + sections.reduce(
    (sum, [, list]) => sum + 44 + Math.ceil(list.length / cols) * (ROW + GAP) + 12, 0);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = SITE.colors.background;
  ctx.fillRect(0, 0, W, height);

  ctx.fillStyle = "#fff";
  const total = `${shows.length}개 중 ${seenShows().length}개`;
  ctx.font = `600 28px ${BODY}`;
  const totalWidth = ctx.measureText(total).width;
  ctx.fillText(total, W - PAD - totalWidth, 88);
  const headingWidth = W - PAD * 2 - totalWidth - 24;
  let size = 62;
  do { ctx.font = `400 ${size}px ${DISPLAY}`; size -= 2; }
  while (ctx.measureText(heading).width > headingWidth && size > 32);
  ctx.fillText(fitText(ctx, heading, headingWidth), PAD, 88);

  let y = top;
  for (const [group, list] of sections) {
    ctx.fillStyle = "#fff";
    ctx.font = `400 28px ${DISPLAY}`;
    ctx.fillText(fitText(ctx, group, W - PAD * 2), PAD, y + 28);
    y += 44;
    list.forEach((show, i) => drawTicket(
      ctx, show,
      PAD + (i % cols) * (colW + GAP),
      y + Math.floor(i / cols) * (ROW + GAP),
      colW, ROW));
    y += Math.ceil(list.length / cols) * (ROW + GAP) + 12;
  }
  if (SITE.footer) {
    ctx.fillStyle = "#fff";
    ctx.font = `400 20px ${BODY}`;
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

document.title = $("title").textContent = SITE.title;
$("description").textContent = SITE.description;
$("footer").textContent = SITE.footer;
$("name").value = store.get(NAME) || "";
const css = document.documentElement.style;
css.setProperty("--bg", SITE.colors.background);
css.setProperty("--ink", SITE.colors.ink);
css.setProperty("--stamp", SITE.colors.stamp);
renderList();
updateCount();
fitRows();
document.fonts.ready.then(fitRows);
addEventListener("resize", fitRows);
