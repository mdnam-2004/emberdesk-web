// A seeded, layered dusk landscape drawn in the device's native resolution.
export function paint(canvas) {
  const w = 1100,
    h = 420,
    dpr = Math.min(devicePixelRatio, 1.25);
  if (
    canvas.width === Math.floor(canvas.clientWidth * dpr) &&
    canvas.height === Math.floor(canvas.clientHeight * dpr)
  )
    return;
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  const g = canvas.getContext("2d");
  g.scale(canvas.width / w, canvas.height / h);
  let seed = 1947;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#89977f");
  sky.addColorStop(0.45, "#f0bd86");
  sky.addColorStop(1, "#da8863");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#ffdea0";
  g.beginPath();
  g.arc(831, 115, 48, 0, 2 * Math.PI);
  g.fill();
  const ridge = (x, k) =>
    [172, 210, 255, 308, 365][k] +
    Math.sin(x * 0.009 + k * 1.4) * (24 + k * 3) +
    Math.cos(x * 0.021 + k) * 12 +
    Math.sin(x * 0.042 + k) * 5;
  for (let k = 0; k < 5; k++) {
    g.fillStyle = ["#be9c78", "#aa8e6f", "#807e62", "#536d55", "#304d3d"][k];
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 2) g.lineTo(x, ridge(x, k));
    g.lineTo(w, h);
    g.fill();
    if (k < 2) continue;
    for (let x = 0; x < w; x += 3 + rand() * 8) {
      const y = ridge(x, k) + 2,
        size = (4 + rand() * 13) * (k - 1);
      for (let j = 0; j < 3; j++) {
        const tip = y - size + j * size * 0.21,
          half = size * (0.1 + 0.035 * j);
        g.beginPath();
        g.moveTo(x, tip);
        g.lineTo(x - half, tip + size * 0.54);
        g.lineTo(x + half, tip + size * 0.54);
        g.fill();
      }
    }
  }
  for (let i = 0; i < 12000; i++) {
    g.fillStyle = rand() > 0.48 ? "#fff9dc12" : "#1d302110";
    g.fillRect(rand() * w, rand() * h, 1.2, 1.2);
  }
}
