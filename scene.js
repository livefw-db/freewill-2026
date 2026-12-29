// 맨 위 배경 그림: 주황 하늘, 뻗어 나가는 가시, 별, 도트 구름.
// 화면과 공유 이미지가 같은 그림을 씁니다. 한 칸이 도트 하나입니다.
function drawScene(cols, rows, colors) {
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d");
  const dot = (x, y, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, 1, 1); };

  // 항상 같은 그림이 나오도록 고정된 난수를 씁니다.
  let seed = 26;
  const random = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const horizon = Math.round(rows * 0.66);

  ctx.fillStyle = colors.sky;
  ctx.fillRect(0, 0, cols, horizon);
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, horizon, cols, rows - horizon);

  // 한 점에서 사방으로 뻗는 꺾인 가시
  const cx = Math.round(cols / 2 + Math.min(cols * 0.27, 52));
  const cy = Math.round(horizon * 0.62);
  const spikes = 19;
  for (let i = 0; i < spikes; i++) {
    const angle = (i / spikes) * Math.PI * 2 + (random() - 0.5) * 0.22;
    const length = horizon * (0.5 + random() * 0.75);
    const bend = (random() - 0.5) * 5;
    const width = 1.6 + random() * 1.8;
    for (let t = 4; t < length; t += 0.5) {
      const k = t / length;
      const side = k < 0.45 ? bend * k : bend * (0.9 - k);
      const x = cx + Math.cos(angle) * t - Math.sin(angle) * side;
      const y = cy + Math.sin(angle) * t + Math.cos(angle) * side;
      const half = width * (1 - k);
      for (let s = -half; s <= half; s += 0.5) {
        const px = Math.round(x - Math.sin(angle) * s);
        const py = Math.round(y + Math.cos(angle) * s);
        if (py >= horizon) continue;
        dot(px, py, s > half * 0.2 || i % 3 === 0 ? colors.background : "#fff");
      }
    }
  }

  // 네 갈래 별
  const star = (x, y, r) => {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) ** 0.62 + Math.abs(dy) ** 0.62 <= r ** 0.62 + 0.05) dot(x + dx, y + dy, "#fff");
      }
    }
  };
  star(cx, cy, 9);
  star(cx - 44, Math.round(horizon * 0.2), 4);
  star(cx + 30, Math.round(horizon * 0.16), 3);

  // 가장자리에 주황 도트가 섞인 구름
  const puffs = [];
  const depth = rows - horizon;
  for (let x = -6; x < cols + 12; x += 7 + random() * 9) {
    puffs.push([x, horizon + depth * (0.1 + random() * 0.42), depth * (0.2 + random() * 0.3)]);
  }
  for (let y = horizon; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let d = -1;
      for (const [px, py, r] of puffs) d = Math.max(d, 1 - Math.hypot((x - px) * 0.8, y - py) / r);
      d += (random() - 0.5) * 0.16;
      if (d > 0.12) dot(x, y, "#fff");
      else if (d > -0.1 && (x + y) % 2 === 0) dot(x, y, colors.sky);
    }
  }
  return canvas;
}
