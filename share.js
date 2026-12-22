// Share card: a 1080×1350 image or short video of one session's rating, in Blumen's look
// (Poppins / IBM Plex Sans / Space Mono, tier-coloured palette).
// The background is the session's weather drawn abstractly: wind as streamlines in the real direction (calm = few long
// smooth lines, windy = dense lively flow), gustiness as turbulence and bright gust streaks, sun as a warm glow
// (UV and heat), rain as slanted streaks. The video animates the same field as drifting wind particles.
// Phones get the share sheet; elsewhere the file saves. Uses the page's globals at call time:
// tierOf, compass, fmtDay, hr, uvLabel, circMean, forecast.

const SHARE = {
  W: 1080, H: 1350, VIDEO_SECONDS: 6, FPS: 30,
  white: "#FFFFFF", mist: "#C0CACE", slate: "#93A1A7",
  tier: { epic: "#4ECDD4", go: "#6BD49A", decent: "#C9D46B", meh: "#E8B04A", skip: "#E5735E" },   // accents, by tier
  bg:   { epic: "#0A2E31", go: "#0C2E22", decent: "#252B0E", meh: "#33240C", skip: "#36150F" },   // backgrounds, by tier
  markSrc: "assets/blumen-mark.png",
  fontsCss: "https://fonts.googleapis.com/css2?family=Poppins:wght@600;700&family=IBM+Plex+Sans:wght@400;600&family=Space+Mono:wght@400;700&display=swap",
};

let shareFontsReady = null;
function loadShareFonts() {
  return shareFontsReady ??= (async () => {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = SHARE.fontsCss; document.head.append(l);
    await new Promise(ok => { l.onload = ok; l.onerror = ok; setTimeout(ok, 4000); });
    await Promise.allSettled(["700 100px Poppins", "600 40px Poppins", "400 30px 'IBM Plex Sans'", "600 30px 'IBM Plex Sans'",
      "400 24px 'Space Mono'", "700 24px 'Space Mono'"].map(f => document.fonts.load(f)));
  })();
}
let shareMark = null;
function loadShareMark() {
  return shareMark ??= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = SHARE.markSrc; });
}
const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const clamp01 = x => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const makeCanvas = () => { const c = document.createElement("canvas"); c.width = SHARE.W; c.height = SHARE.H; return c; };

// ---------- Beach map ----------
// Shoreline from Williamstown round to Elwood and the main piers (Princes, Lagoon, Kerferd Road, St Kilda), from
// OpenStreetMap (© OpenStreetMap contributors, ODbL), simplified to ~9 m. Units: 1e-5° east / south of 144.885°E, 37.795°S.
// OSM coastlines keep land on the left, so land is north and east of this line.
const COAST = { W: 144.885, N: -37.795, line: [[-1163,6554],[-1145,6594],[-1035,6673],[-1033,6706],[-1080,6834],[-851,7047],[-748,7225],[-708,7184],[-667,7208],[-691,7265],[-657,7275],[-637,7306],[-596,7315],[-528,7242],[-572,7185],[-561,7149],[-518,7124],[-432,7115],[-415,7077],[-287,7102],[-216,7089],[-145,7097],[-105,7127],[-139,7231],[-102,7255],[-81,7257],[-77,7246],[-43,7276],[-42,7257],[15,7280],[7,7325],[308,7346],[345,7332],[476,7349],[411,7332],[409,7321],[428,7281],[477,7250],[576,7238],[725,7259],[822,7297],[892,7344],[922,7384],[942,7375],[1079,7506],[1138,7505],[1220,7542],[1350,7568],[1439,7652],[1603,7726],[1791,7771],[1885,7763],[1952,7738],[1993,7700],[2023,7639],[2059,7619],[2146,7598],[2233,7596],[2296,7571],[2329,7529],[2462,7459],[2633,7340],[2811,7249],[2847,7181],[3059,7050],[3008,6999],[2873,6996],[2827,6979],[2856,6941],[2854,6912],[2760,6821],[2768,6805],[2654,6708],[2471,6654],[2456,6682],[2405,6667],[2361,6752],[2318,6738],[2332,6711],[2255,6685],[2201,6722],[2126,6697],[2112,6728],[2006,6707],[1923,6659],[1892,6675],[1846,6614],[1904,6603],[1890,6558],[1873,6516],[1854,6522],[1846,6481],[1818,6480],[1860,6473],[1856,6434],[1767,6432],[1760,6412],[1755,6339],[1805,6250],[1699,5950],[1684,5952],[1703,5942],[1660,5873],[1624,5881],[1453,5709],[1353,5626],[1131,5494],[1027,5380],[1045,5308],[1097,5261],[1164,5247],[1304,5263],[1329,5280],[1385,5375],[1464,5414],[1547,5485],[1865,5632],[1951,5660],[2048,5673],[1883,5502],[1700,5426],[1581,5352],[1539,5311],[1471,5183],[1806,5049],[2187,5424],[2200,5429],[2214,5407],[2219,5335],[2075,5262],[2075,5240],[2100,5234],[1797,4446],[2036,4405],[2097,4411],[2119,4445],[2147,4446],[2143,4598],[2147,4635],[2171,4655],[2127,4669],[2147,4703],[2171,4694],[2246,4820],[2270,4806],[2320,4848],[2352,4945],[2394,4949],[2755,5431],[2770,5434],[2938,5363],[2978,5360],[3205,5242],[3203,5220],[2838,4736],[2955,4624],[3077,4554],[3220,4499],[3322,4478],[3380,4481],[3383,4510],[3516,4483],[3576,4491],[3574,4514],[3780,4487],[3831,4501],[3831,4558],[3873,4542],[4072,4540],[4124,4543],[4171,4569],[4192,4508],[4662,4611],[4651,4665],[4586,4651],[4568,4672],[4599,4695],[4627,4687],[4737,4722],[4721,4747],[4746,4780],[4806,4777],[4832,4744],[4991,4775],[5225,4841],[5207,4858],[5371,4919],[5501,5008],[5832,5130],[6298,5331],[6589,5473],[6768,5532],[7242,5758],[7274,5777],[7266,5786],[7493,5882],[7748,6017],[7742,6025],[7771,6028],[7915,6128],[7962,6144],[8053,6241],[8128,6350],[8186,6478],[8205,6454],[8266,6436],[8364,6445],[8408,6472],[8449,6567],[8562,6663],[8562,6678],[8533,6688],[8604,6786],[8609,6837],[8577,6935],[8399,6970],[8403,6982],[8447,6975],[8504,7004],[8530,6990],[8747,7158],[8899,7304],[9031,7481],[9050,7527],[9062,7598],[9049,7661],[8911,7714],[9106,7814],[9135,8026],[9049,8033],[9050,8044],[9023,8046],[9013,7947],[9000,7949],[8995,7827],[8983,7831],[8969,7812],[8983,7806],[8846,7691],[8831,7700],[8837,7734],[8807,7749],[8845,7743],[8920,7838],[8945,7978],[8951,8152],[9052,8373],[9095,8383],[9097,8399],[9078,8402],[9069,8429],[9091,8636],[9056,8714],[9138,8766],[9145,8778],[9119,8810],[9164,8794],[9289,8879],[9483,9031],[9718,9255],[9753,9295],[9711,9342],[9765,9335],[9837,9397],[10005,9625],[10010,9636],[9983,9646],[10073,9743],[10089,9819],[10065,9817],[10092,9838],[10072,10209],[9944,10390],[9896,10426],[9917,10462],[9883,10525],[9893,10539],[9873,10546],[9838,10612],[9847,10736],[9904,10833],[9929,10996]],
  piers: [[[6619,5434],[6615,5439],[6609,5446],[6589,5473],[6484,5608],[6476,5604],[6496,5578],[6499,5579],[6577,5477],[6570,5474],[6576,5467],[6582,5458],[6596,5440],[6604,5443],[6609,5436],[6613,5431],[6619,5434]],[[5550,4975],[5450,5059],[5412,5090],[5406,5094],[5399,5097],[5394,5098],[5387,5100],[5379,5100],[5367,5099],[5359,5097],[5352,5094],[5348,5087],[5357,5087],[5353,5092],[5361,5095],[5366,5094],[5370,5097],[5376,5098],[5380,5095],[5385,5098],[5395,5096],[5398,5092],[5403,5093],[5410,5089],[5409,5084],[5418,5082],[5443,5058],[5448,5057],[5550,4975]],[[8158,6998],[8126,7003],[8106,7002],[8081,6997],[8068,6992],[8063,6989],[8062,6986],[8053,6986],[8054,6991],[8059,6996],[8069,7000],[8090,7005],[8110,7007],[8128,7007],[8159,7003],[8545,6948],[8549,6948],[8548,6942],[8505,6948],[8158,6998]],[[4193,4695],[4132,4682],[4142,4653],[4171,4569]],[[4132,4682],[4193,4695],[4247,4541],[4236,4539],[4242,4523],[4253,4526],[4256,4516],[4196,4504],[4192,4508],[4132,4682]]] };
function drawMap(ctx, col) {
  const { W, H } = SHARE, mPerPx = 6, kx = 1e-5 * 111320 * Math.cos(37.85 * Math.PI / 180), ky = 1e-5 * 111320;
  // courts at screen (640, 330): in the gap between the title and the rating
  const cxU = (LON - COAST.W) * 1e5, cyU = (COAST.N - LAT) * 1e5;
  const P = ([u, v]) => [640 + (u - cxU) * kx / mPerPx, 330 + (v - cyU) * ky / mPerPx];
  const line = COAST.line.map(P), BIG = 1e5;
  ctx.save();
  // land: the coastline closed round the north-east, north-west and west, off-canvas
  ctx.beginPath(); line.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y));
  ctx.lineTo(BIG, line[line.length - 1][1]); ctx.lineTo(BIG, -BIG); ctx.lineTo(-BIG, -BIG); ctx.lineTo(-BIG, line[0][1]); ctx.closePath();
  ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fill();
  ctx.beginPath(); line.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y));
  const ink = "rgba(255,255,255,0.3)";   // the map stays neutral: the tier colour is for the wind and the rating
  ctx.strokeStyle = ink; ctx.lineWidth = 2.5; ctx.lineJoin = "round"; ctx.stroke();
  for (const g of COAST.piers) { ctx.beginPath(); g.map(P).forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y)); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke(); }
  // courts: on the sand at the nearest point of the shoreline
  let best = null, bd = Infinity; for (const [x, y] of line) { const d = (x - 640) ** 2 + (y - 330) ** 2; if (d < bd) { bd = d; best = [x, y]; } }
  const [bx, by] = best ? [best[0] + (640 - best[0]) * 0.25, best[1] + (330 - best[1]) * 0.25] : [640, 330];
  ctx.fillStyle = SHARE.white; ctx.beginPath(); ctx.arc(bx, by, 6, 0, 2 * Math.PI); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by, 14, 0, 2 * Math.PI); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.font = "700 17px 'Space Mono', monospace"; spaced(ctx, "COURTS", bx - 24, by + 6, 2, "right");
  ctx.restore();
}

// ---------- Seeded noise ----------
function makeRng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function makeNoise(rnd, cells) {
  const n = cells + 2, g = Array.from({ length: n * n }, rnd), sm = t => t * t * (3 - 2 * t);
  return (u, v) => {
    const fx = u * cells, fy = v * cells, ix = Math.max(0, Math.min(cells, Math.floor(fx))), iy = Math.max(0, Math.min(cells, Math.floor(fy)));
    const tx = sm(fx - ix), ty = sm(fy - iy), a = g[iy * n + ix], b = g[iy * n + ix + 1], c = g[(iy + 1) * n + ix], d = g[(iy + 1) * n + ix + 1];
    const top = a + (b - a) * tx, bot = c + (d - c) * tx; return top + (bot - top) * ty;
  };
}

// ---------- Weather model: the session's weather as a flow field ----------
function weatherModel(s) {
  const { W, H } = SHARE, rnd = makeRng(s.seed);
  const wind = s.wind ?? 0, gustEx = Math.max(0, (s.gust ?? wind) - wind);
  const energy = clamp01(wind / 28), turb = clamp01(0.12 + gustEx / 22 + energy * 0.25);
  const to = ((s.dir ?? 0) + 180) * Math.PI / 180, base = Math.atan2(-Math.cos(to), Math.sin(to));   // wind blows towards dir + 180°
  const n1 = makeNoise(rnd, 3), n2 = makeNoise(rnd, 9);
  const angle = (x, y) => base + turb * 2.2 * ((n1(x / W, y / H) - 0.5) + 0.45 * (n2(x / W, y / H) - 0.5));
  const sun = clamp01(((s.uv ?? 6) / 12) * 0.7 + clamp01(((s.feels ?? 22) - 14) / 18) * 0.5) * (1 - clamp01(s.rainFrac * 1.5));
  return { rnd, energy, turb, gustEx, to, angle, sun, rainFrac: s.rainFrac };
}
function drawBackdrop(ctx, m, bg, col) {
  const { W, H } = SHARE;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  if (m.sun > 0.05) {   // warm glow in the top corner, stronger with UV and heat
    const g = ctx.createRadialGradient(W * 0.92, H * 0.04, 0, W * 0.92, H * 0.04, W * 0.95);
    g.addColorStop(0, `rgba(255,205,120,${0.32 * m.sun})`); g.addColorStop(0.35, `rgba(255,190,110,${0.12 * m.sun})`); g.addColorStop(1, "rgba(255,190,110,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (col) drawMap(ctx, col);
}
// The weather and map live in the top half; below the rating they fade into the background so the stats sit on a
// calm panel.
function drawShade(ctx, bg) {
  const { W, H } = SHARE;
  const g = ctx.createLinearGradient(0, 640, 0, 880);
  g.addColorStop(0, hexA(bg, 0)); g.addColorStop(1, hexA(bg, 0.86));
  ctx.fillStyle = g; ctx.fillRect(0, 640, W, 240);
  ctx.fillStyle = hexA(bg, 0.86); ctx.fillRect(0, 880, W, H - 880);
  const d = ctx.createLinearGradient(0, H * 0.6, 0, H); d.addColorStop(0, "rgba(0,0,0,0)"); d.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = d; ctx.fillRect(0, 0, W, H);
}

// Still image: evenly spaced streamlines through the field, gust streaks, rain.
function drawStreamlines(ctx, m, col) {
  const { W, H } = SHARE, rnd = m.rnd;
  // Evenly spaced streamlines: a line stops when it comes within `test` px of another line.
  const sep = lerp(38, 13, m.energy), test = sep * lerp(0.85, 0.5, m.energy), cell = test, gw = Math.ceil(W / cell) + 3, gh = Math.ceil(H / cell) + 3;
  const grid = Array.from({ length: gw * gh }, () => []);
  const key = (x, y) => (Math.floor(y / cell) + 1) * gw + Math.floor(x / cell) + 1;
  const free = (x, y, id) => {
    const cx = Math.floor(x / cell) + 1, cy = Math.floor(y / cell) + 1;
    for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
      if (i < 0 || j < 0 || i >= gw || j >= gh) continue;
      for (const q of grid[j * gw + i]) if (q[2] !== id && (q[0] - x) ** 2 + (q[1] - y) ** 2 < test * test) return false;
    }
    return true;
  };
  const maxSteps = Math.round(lerp(320, 110, m.energy)), step = 4, lines = [], seeds = [];
  for (let y = sep / 2; y < H; y += sep) for (let x = sep / 2; x < W; x += sep) seeds.push([x + (rnd() - 0.5) * sep, y + (rnd() - 0.5) * sep]);
  for (let i = seeds.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [seeds[i], seeds[j]] = [seeds[j], seeds[i]]; }
  for (const [sx, sy] of seeds) {
    const id = lines.length;
    if (!free(sx, sy, id)) continue;
    const trace = sign => {
      const pts = []; let x = sx, y = sy;
      for (let k = 0; k < maxSteps; k++) {
        const a = m.angle(x, y); x += Math.cos(a) * step * sign; y += Math.sin(a) * step * sign;
        if (x < -20 || y < -20 || x > W + 20 || y > H + 20 || !free(x, y, id)) break;
        pts.push([x, y]);
      }
      return pts;
    };
    const pts = [...trace(-1).reverse(), [sx, sy], ...trace(1)];
    if (pts.length < 8) continue;
    for (const [x, y] of pts) { const k = key(x, y); if (k >= 0 && k < grid.length) grid[k].push([x, y, id]); }
    lines.push(pts);
  }
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const pts of lines) {   // tapered: faint at the ends
    const chunks = 6, alpha = lerp(0.2, 0.42, rnd()), w = lerp(1.3, 2.3, rnd());
    for (let c = 0; c < chunks; c++) {
      const a = Math.floor(pts.length * c / chunks), b = Math.min(pts.length - 1, Math.floor(pts.length * (c + 1) / chunks) + 1);
      ctx.beginPath(); ctx.moveTo(pts[a][0], pts[a][1]); for (let k = a + 1; k <= b; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.strokeStyle = hexA(col, alpha * Math.sin(Math.PI * (c + 0.5) / chunks)); ctx.lineWidth = w; ctx.stroke();
    }
  }
  const gusts = Math.round(lines.length * clamp01(m.gustEx / 18) * 0.35);
  for (let g = 0; g < gusts && lines.length; g++) {
    const pts = lines[Math.floor(rnd() * lines.length)], len = Math.min(pts.length - 1, Math.round(lerp(8, 22, rnd())));
    const a = Math.floor(rnd() * Math.max(1, pts.length - len));
    ctx.beginPath(); ctx.moveTo(pts[a][0], pts[a][1]); for (let k = a + 1; k <= a + len; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.strokeStyle = hexA(col, 0.55); ctx.lineWidth = 2.6; ctx.stroke();
  }
  drawRain(ctx, m, 0);
}
function rainDrops(m) {
  if (m.rainFrac < 0.08) return [];
  const rnd = makeRng(991), n = Math.round(m.rainFrac * 520);
  return Array.from({ length: n }, () => ({ x: rnd() * SHARE.W, y: rnd() * SHARE.H, L: lerp(18, 38, rnd()), v: lerp(0.8, 1.2, rnd()) }));
}
function drawRain(ctx, m, t, drops = rainDrops(m)) {
  if (!drops.length) return;
  const vx = Math.sin(m.to) * m.energy * 0.6, vy = 1, mag = Math.hypot(vx, vy), ux = vx / mag, uy = vy / mag;
  ctx.strokeStyle = "rgba(205,220,225,0.22)"; ctx.lineWidth = 1.6; ctx.beginPath();
  for (const d of drops) {
    const fall = t * 900 * d.v, x = ((d.x + ux * fall) % SHARE.W + SHARE.W) % SHARE.W, y = ((d.y + uy * fall) % SHARE.H + SHARE.H) % SHARE.H;
    ctx.moveTo(x, y); ctx.lineTo(x + ux * d.L, y + uy * d.L);
  }
  ctx.stroke();
}

// ---------- Text helpers ----------
function spaced(ctx, text, x, y, gap, align = "left") {
  const w = [...text].reduce((a, ch) => a + ctx.measureText(ch).width + gap, -gap);
  let cx = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
  const prev = ctx.textAlign; ctx.textAlign = "left";
  for (const ch of text) { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + gap; }
  ctx.textAlign = prev; return w;
}
function ringText(ctx, phrase, cx, cy, r, start, reps) {   // evenly around the circle so it closes up neatly
  const per = ctx.measureText(phrase).width + phrase.length * 3;
  reps ??= Math.max(1, Math.floor(2 * Math.PI * r / per));
  const chars = [...phrase.repeat(reps)], step = 2 * Math.PI / chars.length;
  chars.forEach((ch, i) => {
    const a = start + i * step;
    ctx.save(); ctx.translate(cx + r * Math.cos(a), cy + r * Math.sin(a)); ctx.rotate(a + Math.PI / 2);
    ctx.fillText(ch, -ctx.measureText(ch).width / 2, 0); ctx.restore();
  });
}
function arcText(ctx, text, cx, cy, r, bottom, gap = 4) {   // centred on the top or bottom of a circle, reading upright
  const chars = [...text], w = chars.map(ch => ctx.measureText(ch).width), total = w.reduce((a, b) => a + b + gap, -gap);
  let a = (bottom ? Math.PI / 2 : -Math.PI / 2) + (bottom ? 1 : -1) * total / 2 / r;
  const prev = ctx.textBaseline; ctx.textBaseline = "middle";
  chars.forEach((ch, i) => {
    const am = a + (bottom ? -1 : 1) * w[i] / 2 / r;
    ctx.save(); ctx.translate(cx + r * Math.cos(am), cy + r * Math.sin(am)); ctx.rotate(am + (bottom ? -Math.PI / 2 : Math.PI / 2));
    ctx.fillText(ch, -w[i] / 2, 0); ctx.restore();
    a += (bottom ? -1 : 1) * (w[i] + gap) / r;
  });
  ctx.textBaseline = prev;
}
function windArrow(ctx, x, y, fromDeg, col) {   // points where the wind blows to
  ctx.save(); ctx.translate(x, y); ctx.rotate(((fromDeg + 180) % 360) * Math.PI / 180);
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 11); ctx.lineTo(0, -7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(-7, -3); ctx.lineTo(7, -3); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ---------- Foreground: text, seal, stats, curve, footer (transparent layer) ----------
function drawForeground(ctx, s, tier, tcol, mark) {
  const { W, H } = SHARE, P = 72;
  ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 14;   // lifts the text off busy backgrounds
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";

  // Header: neutral eyebrow (forecast or as it played), title, time
  ctx.font = "400 26px 'Space Mono', monospace"; ctx.fillStyle = SHARE.mist;
  spaced(ctx, `// ${s.kind === "day" ? "AS IT PLAYED" : "FORECAST"} · SOUTH MELBOURNE BEACH`, P, P + 26, 2.5);
  spaced(ctx, fmtDay(s.day).replace(",", "").toUpperCase(), W - P, P + 26, 2.5, "right");
  ctx.fillStyle = SHARE.white; ctx.font = "700 76px Poppins, sans-serif";
  ctx.fillText(s.title, P - 3, P + 150);
  ctx.fillStyle = SHARE.mist; ctx.font = "400 36px 'IBM Plex Sans', sans-serif";
  ctx.fillText(s.when, P, P + 206);

  // Storm warning, only when there is one
  if (s.storm >= 0.05) {
    const red = SHARE.tier.skip, txt = `STORM RISK ${Math.round(s.storm * 100)}%`, y = P + 238;
    ctx.font = "700 22px 'Space Mono', monospace";
    const tw = [...txt].reduce((a2, ch) => a2 + ctx.measureText(ch).width + 2, -2), wpx = tw + 66;
    ctx.save(); ctx.shadowBlur = 0;
    ctx.fillStyle = hexA(red, 0.2); ctx.strokeStyle = hexA(red, 0.7); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(P, y, wpx, 44, 22); ctx.fill(); ctx.stroke();
    ctx.fillStyle = red; ctx.beginPath();   // bolt
    ctx.moveTo(P + 26, y + 8); ctx.lineTo(P + 16, y + 25); ctx.lineTo(P + 24, y + 25); ctx.lineTo(P + 20, y + 37); ctx.lineTo(P + 33, y + 19); ctx.lineTo(P + 25, y + 19); ctx.closePath(); ctx.fill();
    spaced(ctx, txt, P + 44, y + 30, 2);
    ctx.restore();
  }

  // Rating
  const ry = 690;
  ctx.fillStyle = SHARE.white; ctx.font = "700 320px Poppins, sans-serif";
  const num = s.rating.toFixed(1); ctx.fillText(num, P - 12, ry);
  const nw = ctx.measureText(num).width;
  ctx.fillStyle = SHARE.slate; ctx.font = "600 56px Poppins, sans-serif"; ctx.fillText("/10", P + nw - 2, ry);

  // Seal: BLUMEN • CERTIFIED • once round, tier in the middle
  const cx = W - P - 158, cy = ry - 118, R = 152;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = tcol; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R - 48, 0, 2 * Math.PI); ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = tcol; ctx.font = "700 25px 'Space Mono', monospace";
  arcText(ctx, "BLUMEN", cx, cy, R - 25, false, 9); arcText(ctx, "CERTIFIED", cx, cy, R - 25, true, 6);
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + sx * (R - 25), cy, 4, 0, 2 * Math.PI); ctx.fill(); }
  ctx.textAlign = "center"; ctx.fillStyle = SHARE.white;
  const L = tier.label.length; ctx.font = `700 ${L <= 4 ? 72 : L === 5 ? 62 : 52}px Poppins, sans-serif`;
  ctx.fillText(tier.label.toUpperCase(), cx, cy + (L <= 4 ? 25 : L === 5 ? 22 : 18));
  ctx.restore();

  // Four stats (2 × 2)
  const stats = [
    ["WIND", `${Math.round(s.wind)} km/h ${compass(s.dir)}`, "arrow"],
    ["GUSTS", s.gust != null ? `${Math.round(s.gust)} km/h` : "–"],
    ["FEELS LIKE", `${Math.round(s.feels)}°C`],
    s.kind === "day" ? ["RAIN", `${(s.rainMm ?? 0).toFixed(1)} mm`] : ["RAIN", `${Math.round((s.rainPct ?? 0) * 100)}% chance`],
  ];
  const gx = P, gy = 778, cw = (W - 2 * P) / 2, rh = 128;
  ctx.textAlign = "left";
  stats.forEach(([k, v, extra], i) => {
    const x = gx + (i % 2) * cw, y = gy + Math.floor(i / 2) * rh;
    ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.fillRect(x, y, 3, 100);
    ctx.fillStyle = SHARE.slate; ctx.font = "400 22px 'Space Mono', monospace";
    const lw = spaced(ctx, k, x + 24, y + 28, 2);
    if (extra === "arrow" && s.dir != null) windArrow(ctx, x + 24 + lw + 24, y + 20, s.dir, tcol);
    ctx.fillStyle = SHARE.white; let size = 54; ctx.font = `600 ${size}px Poppins, sans-serif`;
    while (ctx.measureText(v).width > cw - 48 && size > 30) { size -= 2; ctx.font = `600 ${size}px Poppins, sans-serif`; }
    ctx.fillText(v, x + 24, y + 90);
  });

  // Day curve, coloured by rating: the whole day thin, the session thick
  if (s.spark?.length > 2) {
    const x0 = P + 10, x1 = W - P - 10, y0 = 1034, y1 = 1130, sp = s.spark, h0 = sp[0].h, h1 = sp[sp.length - 1].h + 1;
    const X = h => x0 + (h - h0) / (h1 - h0) * (x1 - x0), Y = r => y1 - r / 10 * (y1 - y0);
    const lg = ctx.createLinearGradient(0, Y(10), 0, Y(0));
    for (const [r, k] of [[10, "epic"], [8.5, "epic"], [8.5, "go"], [7, "go"], [7, "decent"], [5, "decent"], [5, "meh"], [3, "meh"], [3, "skip"], [0, "skip"]])
      lg.addColorStop((10 - r) / 10, SHARE.tier[k]);
    const pts = sp.map(p => [p.h + 0.5, p.r]), at = h => {   // rating at any time, interpolated between hour centres
      if (h <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (h <= pts[i][0]) { const [a1, b1] = pts[i - 1], [a2, b2] = pts[i]; return b1 + (b2 - b1) * (h - a1) / (a2 - a1); }
      return pts[pts.length - 1][1]; };
    ctx.save(); ctx.shadowBlur = 0; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.strokeStyle = lg;
    ctx.globalAlpha = 0.75; ctx.lineWidth = 3.5; ctx.beginPath(); pts.forEach(([h, r], i) => ctx[i ? "lineTo" : "moveTo"](X(h), Y(r))); ctx.stroke();
    const win = sp.filter(p => p.inWin);
    if (win.length) {
      const ws = win[0].h, we = win[win.length - 1].h + 1, seg = [[ws, at(ws)], ...pts.filter(([h]) => h > ws && h < we), [we, at(we)]];
      ctx.globalAlpha = 1; ctx.lineWidth = 9; ctx.beginPath(); seg.forEach(([h, r], i) => ctx[i ? "lineTo" : "moveTo"](X(h), Y(r))); ctx.stroke();
      ctx.fillStyle = SHARE.mist; ctx.font = "400 21px 'Space Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText(hr(ws), X(ws), y1 + 36); ctx.fillText(hr(we), X(we), y1 + 36);
    }
    ctx.restore(); ctx.textAlign = "left";
  }

  // Footer
  const fy = H - P;
  ctx.fillStyle = "rgba(192,202,206,0.25)"; ctx.fillRect(P, fy - 86, W - 2 * P, 2);
  let fx = P;
  if (mark) { ctx.drawImage(mark, fx, fy - 58, 58, 58); fx += 74; }
  ctx.fillStyle = SHARE.white; ctx.font = "600 34px Poppins, sans-serif"; spaced(ctx, "BLUMEN", fx, fy - 16, 7);
  ctx.fillStyle = SHARE.slate; ctx.font = "400 20px 'Space Mono', monospace";
  spaced(ctx, "BLUMEN.COM.AU", W - P, fy - 34, 2, "right");
  ctx.font = "400 17px 'Space Mono', monospace";
  spaced(ctx, "DATA: ECMWF VIA OPEN-METEO · MAP © OPENSTREETMAP", W - P, fy - 8, 1.2, "right");
}

async function prepareCard(s) {
  await loadShareFonts();
  const mark = await loadShareMark();
  const tier = tierOf(s.rating), tcol = SHARE.tier[tier.key] || SHARE.tier.epic, bg = SHARE.bg[tier.key] || SHARE.bg.epic;
  const seed = [...(s.day + s.title)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rainFrac = s.kind === "day" ? clamp01((s.rainMm ?? 0) / 2) : (s.rainPct ?? 0);
  const fg = makeCanvas(); drawForeground(fg.getContext("2d"), s, tier, tcol, mark);
  return { tier, tcol, bg, fg, model: () => weatherModel({ ...s, seed, rainFrac }) };
}

async function drawShareCard(s) {
  const c = await prepareCard(s), m = c.model(), cv = makeCanvas(), ctx = cv.getContext("2d");
  drawBackdrop(ctx, m, c.bg, c.tcol); drawStreamlines(ctx, m, c.tcol); drawShade(ctx, c.bg); ctx.drawImage(c.fg, 0, 0);
  return new Promise(ok => cv.toBlob(b => ok(b), "image/png"));
}

// ---------- Video: wind particles drifting through the same field ----------
// Preferred: WebCodecs encodes every frame at exactly 30 fps, H.264 High profile at 10 Mbps, written as a standard
// (fast-start) MP4 by mp4-muxer: smooth and clean for Instagram, Messenger, WhatsApp, iMessage. Fallback: MediaRecorder,
// which records in real time and can drop frames on slower devices.
const H264 = ["avc1.640028", "avc1.4d0028", "avc1.42e028"];   // High, Main, Baseline at level 4.0 (fits 1080×1350)
let muxerReady = null;
const loadMuxer = () => muxerReady ??= new Promise((ok, fail) => {
  if (window.Mp4Muxer) return ok();
  const js = document.createElement("script"); js.src = "assets/vendor/mp4-muxer-5.2.2.js"; js.onload = ok; js.onerror = fail; document.head.append(js);
});
async function h264Config() {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") return null;
  for (const codec of H264) {
    const cfg = { codec, width: SHARE.W, height: SHARE.H, bitrate: 10e6, framerate: SHARE.FPS, avc: { format: "avc" } };
    try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return cfg; } catch {}
  }
  return null;
}
function recorderType() {
  if (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) return null;
  for (const t of ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"]) if (MediaRecorder.isTypeSupported(t)) return t;
  return null;
}
const videoType = () => (typeof VideoEncoder !== "undefined" ? "webcodecs" : recorderType());
async function encodeFrames(cv, frame, total, cfg, onProgress) {
  await loadMuxer();
  const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), fastStart: "in-memory",
    video: { codec: "avc", width: SHARE.W, height: SHARE.H, frameRate: SHARE.FPS } });
  let failed = null;
  const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: e => { failed = e; } });
  enc.configure(cfg);
  const dt = 1e6 / SHARE.FPS;
  for (let f = 0; f < total; f++) {
    if (failed) throw failed;
    frame(f);
    const vf = new VideoFrame(cv, { timestamp: Math.round(f * dt), duration: Math.round(dt) });
    enc.encode(vf, { keyFrame: f % (SHARE.FPS * 2) === 0 }); vf.close();
    if (enc.encodeQueueSize > 6 || f % 5 === 0) { onProgress?.((f + 1) / total); await new Promise(r => setTimeout(r, 0)); }
  }
  await enc.flush(); enc.close(); if (failed) throw failed;
  muxer.finalize();
  return new Blob([muxer.target.buffer], { type: "video/mp4" });
}
async function recordShareVideo(s, onProgress) {
  const cfg = await h264Config(), type = cfg ? null : recorderType();
  if (!cfg && !type) throw new Error("Video isn't supported in this browser.");
  const c = await prepareCard(s), m = c.model(), { W, H, FPS, VIDEO_SECONDS } = SHARE;
  const cv = makeCanvas(), ctx = cv.getContext("2d");
  const base = makeCanvas(), bctx = base.getContext("2d"); drawBackdrop(bctx, m, c.bg, c.tcol);
  const trail = makeCanvas(), tctx = trail.getContext("2d");
  const rnd = makeRng(4242), n = Math.round(lerp(700, 2200, m.energy)), speed = lerp(1.6, 7, m.energy), life = Math.round(lerp(160, 60, m.energy));
  const spawn = p => { p.x = rnd() * W; p.y = rnd() * H; p.age = Math.floor(rnd() * life); return p; };
  const parts = Array.from({ length: n }, () => spawn({}));
  const drops = rainDrops(m), gusty = clamp01(m.gustEx / 18);
  const frame = f => {
    // fade old trails, then move every particle one step along the field
    tctx.globalCompositeOperation = "destination-out"; tctx.fillStyle = `rgba(0,0,0,${lerp(0.06, 0.14, m.energy)})`; tctx.fillRect(0, 0, W, H);
    tctx.globalCompositeOperation = "source-over"; tctx.lineCap = "round";
    tctx.strokeStyle = hexA(c.tcol, 0.55); tctx.lineWidth = 1.6; tctx.beginPath();
    for (const p of parts) {
      const a = m.angle(p.x, p.y), sp = speed * (1 + gusty * 0.8 * Math.sin(f * 0.11 + p.x * 0.004));
      const nx = p.x + Math.cos(a) * sp, ny = p.y + Math.sin(a) * sp;
      tctx.moveTo(p.x, p.y); tctx.lineTo(nx, ny); p.x = nx; p.y = ny;
      if (++p.age > life || nx < -10 || ny < -10 || nx > W + 10 || ny > H + 10) spawn(p), p.age = 0;
    }
    tctx.stroke();
    ctx.drawImage(base, 0, 0); ctx.drawImage(trail, 0, 0); drawRain(ctx, m, f / FPS, drops); drawShade(ctx, c.bg); ctx.drawImage(c.fg, 0, 0);
  };
  for (let f = 0; f < 40; f++) frame(f);   // warm up so the first frame already has trails

  if (cfg) {
    try { return await encodeFrames(cv, f => frame(f + 40), FPS * VIDEO_SECONDS, cfg, onProgress); }
    catch (e) { console.warn("WebCodecs failed, falling back to MediaRecorder", e); if (!recorderType()) throw e; }
  }
  const mime = type || recorderType();
  const stream = cv.captureStream(FPS), rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 10e6 }), chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise(ok => { rec.onstop = ok; });
  rec.start();
  const total = FPS * VIDEO_SECONDS, t0 = performance.now();
  await new Promise(ok => {
    let f = 40;
    const tick = () => {
      const due = Math.floor((performance.now() - t0) / 1000 * FPS) + 40;
      while (f < due && f < total + 40) frame(f++);
      onProgress?.((f - 40) / total);
      if (f - 40 >= total) ok(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop(); await done; stream.getTracks().forEach(t => t.stop());
  return new Blob(chunks, { type: mime.split(";")[0] });
}

// ---------- Preview dialog ----------
async function openShare(s) {
  let dlg = document.getElementById("share-dlg");
  if (!dlg) {
    dlg = document.createElement("dialog"); dlg.id = "share-dlg";
    dlg.innerHTML = `<div class="share-body"><img id="share-img" alt="Share card"><video id="share-vid" playsinline muted loop hidden></video>
      <p class="share-msg" id="share-msg">Making the card…</p>
      <div class="share-actions"><button id="share-go">Share</button><a id="share-save" class="ghost-btn" download>Save</a>
        <button id="share-video" class="ghost-btn">Make video</button><button id="share-close" class="ghost-btn">Close</button></div></div>`;
    document.body.append(dlg);
    dlg.querySelector("#share-close").onclick = () => dlg.close();
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  }
  const $ = id => dlg.querySelector(id), img = $("#share-img"), vid = $("#share-vid"), msg = $("#share-msg"), go = $("#share-go"), save = $("#share-save"), mk = $("#share-video");
  const base = `beach-volley-${s.day}-${s.title.toLowerCase().replace(/\s+/g, "-")}`;
  const offer = (blob, name, label) => {
    const url = URL.createObjectURL(blob), file = new File([blob], name, { type: blob.type });
    save.href = url; save.download = name; save.textContent = `Save ${label}`; save.hidden = false;
    go.hidden = !navigator.canShare?.({ files: [file] });
    go.textContent = `Share ${label}`;
    go.onclick = async () => {
      try { await navigator.share({ files: [file], title: "Beach volley", text: location.href.split("#")[0] }); }
      catch (e) { if (e.name !== "AbortError") { msg.textContent = `Sharing didn't work here. Use Save ${label} instead.`; msg.hidden = false; } }
    };
    return url;
  };
  img.hidden = false; img.removeAttribute("src"); vid.hidden = true; vid.removeAttribute("src");
  msg.textContent = "Making the card…"; msg.hidden = false; go.hidden = true; save.hidden = true;
  mk.hidden = !videoType(); mk.disabled = false; mk.textContent = "Make video";
  dlg.showModal();
  try { const png = await drawShareCard(s); img.src = offer(png, base + ".png", "image"); msg.hidden = true; }
  catch (e) { msg.textContent = "Couldn't make the card."; console.error(e); return; }
  mk.onclick = async () => {
    mk.disabled = true; go.hidden = true; save.hidden = true; msg.hidden = false;
    try {
      const blob = await recordShareVideo(s, p => { msg.textContent = `Making video… ${Math.round(p * 100)}%`; });
      const url = offer(blob, base + (blob.type === "video/mp4" ? ".mp4" : ".webm"), "video");
      img.hidden = true; vid.hidden = false; vid.src = url; vid.play().catch(() => {});
      msg.textContent = blob.type === "video/mp4" ? "" : "This browser can only make WebM, which some apps won't take. Safari or Chrome makes MP4.";
      msg.hidden = !msg.textContent; mk.hidden = true;
    } catch (e) { msg.textContent = e.message || "Couldn't record the video."; mk.disabled = false; console.error(e); }
  };
}

// ---------- Builders from the page's data ----------
const FULL_DAY = { Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
const weekday = day => new Date(day + "T12:00:00Z").toLocaleDateString("en-AU", { weekday: "long", timeZone: "UTC" });
const partOfDay = (a, b) => { const m = (a + b) / 2; return m < 11 ? "morning" : m < 15 ? "midday" : m < 18 ? "arvo" : "evening"; };
function daySpark(day, a, b) {
  return (typeof forecast !== "undefined" && forecast?.hours || [])
    .filter(x => x.day === day && x.daylight && !isNaN(x.med)).map(x => ({ h: x.h, r: x.med, inWin: x.h >= a && x.h < b }));
}
function shareFromBucket(b, conf) {
  const [w, part] = b.name.split(" ");
  return openShare({ kind: "forecast", title: `${FULL_DAY[w] || w} ${part}`, when: `${hr(b.playStart)} – ${hr(b.playEnd)}`, day: b.day,
    rating: b.med, wind: b.wind, dir: b.dir, gust: b.gust, feels: b.feels, rainPct: b.pRain, uv: b.uv, storm: b.pStorm,
    confidence: conf.replace(/ confidence.*$/i, ""), spark: daySpark(b.day, b.playStart, b.playEnd) });
}
function shareFromWindow(w) {
  const hs = forecast.hours.slice(w.i0, w.i0 + (w.end - w.start)).filter(x => !isNaN(x.med));
  if (!hs.length) return;
  const avg = f => hs.reduce((a, x) => a + f(x), 0) / hs.length, max = f => Math.max(...hs.map(f));
  const spread = avg(x => x.p75 - x.p25);
  return openShare({ kind: "forecast", title: `${weekday(w.day)} ${partOfDay(w.start, w.end)}`, when: `${hr(w.start)} – ${hr(w.end)}`, day: w.day,
    rating: w.avg, wind: avg(x => x.wind), dir: circMean(hs.map(x => x.dir)), gust: max(x => x.gust ?? 0), feels: avg(x => x.feels ?? x.temp),
    rainPct: max(x => x.pRain), uv: hs.some(x => x.uv != null) ? max(x => x.uv ?? 0) : null, storm: max(x => x.pStorm ?? 0),
    confidence: spread < 1.2 ? "High" : spread < 2.5 ? "Medium" : "Low", spark: daySpark(w.day, w.start, w.end) });
}
function shareFromPast(b) {
  const r = b.rows.find(x => x.n === 0 && !x.missing); if (!r) return;
  const [w, part] = b.name.split(" ");
  return openShare({ kind: "day", title: `${FULL_DAY[w] || w} ${part}`, when: `${hr(b.start)} – ${hr(b.end)}`, day: b.day, rating: r.score,
    wind: r.wind, dir: r.dir, gust: r.gust, feels: r.temp, rainMm: r.rain, uv: null, storm: 0, confidence: "Same-day run" });
}
