// 전체 배경: 위는 주황 하늘, 가운데는 도트 구름, 아래는 파랑입니다.
// 화면과 공유 이미지가 같은 그림을 씁니다. 한 칸이 도트 하나입니다.
function drawScene(cols, rows, colors) {
  const horizon = Math.round(rows * 0.44);
  const depth = rows * 0.34;
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d");

  // 좌표마다 항상 같은 값이 나오는 난수라서 구름 모양이 바뀌지 않습니다.
  const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const smooth = (t) => t * t * (3 - 2 * t);
  const noise = (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = smooth(x - ix), fy = smooth(y - iy);
    const top = hash(ix, iy) * (1 - fx) + hash(ix + 1, iy) * fx;
    const bottom = hash(ix, iy + 1) * (1 - fx) + hash(ix + 1, iy + 1) * fx;
    return top * (1 - fy) + bottom * fy;
  };
  const cloud = (x, y) =>
    noise(x / 38, y / 26) * 0.55 + noise(x / 15 + 40, y / 11) * 0.3 + noise(x / 5 + 90, y / 4) * 0.15;

  ctx.fillStyle = colors.sky;
  ctx.fillRect(0, 0, cols, horizon);
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, horizon, cols, rows - horizon);
  for (let y = horizon; y < rows; y++) {
    const fade = (y - horizon) / depth;
    for (let x = 0; x < cols; x++) {
      const density = cloud(x - cols / 2 + 500, y - horizon) - (0.33 + fade * 0.42);
      if (density > 0) ctx.fillStyle = "#fff";
      else if (density > -0.06 && (x + y) % 2 === 0) ctx.fillStyle = colors.sky;
      else continue;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}
