// Share card: a 1080×1350 image of one session's rating, in Blumen's look (deep teal, topographic contours,
// Poppins / IBM Plex Sans / Space Mono). Phones get the share sheet; elsewhere the PNG downloads.
// Uses the page's globals at call time: tierOf, compass, fmtDay, hr, uvLabel.

const SHARE = {
  W: 1080, H: 1350,
  ink: "#0A2E31", deep: "#06201F", teal: "#00B0B9", aqua: "#4ECDD4", mist: "#C0CACE", slate: "#93A1A7", white: "#FFFFFF",
  tier: { epic: "#4ECDD4", go: "#6BD49A", decent: "#C9D46B", meh: "#E8B04A", skip: "#E5735E" },   // accents, by tier
  bg:   { epic: "#0A2E31", go: "#0C2E22", decent: "#252B0E", meh: "#33240C", skip: "#36150F" },   // backgrounds, by tier
  // Drop Blumen's white mark here (square PNG with transparency) and it's used in the footer.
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

// ---------- Topographic contours (seeded value noise + marching squares) ----------
function contourField(seed, cols, rows) {
  let s = seed >>> 0; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const octaves = [[5, 1], [11, 0.45], [23, 0.2], [47, 0.08]].map(([n, amp]) => {
    const g = Array.from({ length: (n + 2) * (n + 2) }, rnd); return { n, amp, g };
  });
  const sm = t => t * t * (3 - 2 * t);
  const val = (o, x, y) => {
    const fx = x * o.n, fy = y * o.n, ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy), w = o.n + 2;
    const a = o.g[iy * w + ix], b = o.g[iy * w + ix + 1], c = o.g[(iy + 1) * w + ix], d = o.g[(iy + 1) * w + ix + 1];
    return (a + (b - a) * tx) + ((c + (d - c) * tx) - (a + (b - a) * tx)) * ty;
  };
  const f = new Float32Array((cols + 1) * (rows + 1));
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    let v = 0; for (const o of octaves) v += o.amp * val(o, i / cols * 0.999, j / rows * 0.999);
    f[j * (cols + 1) + i] = v;
  }
  return f;
}
function drawContours(ctx, W, H, seed, col) {
  const cell = 9, cols = Math.ceil(W / cell), rows = Math.ceil(H / cell), f = contourField(seed, cols, rows), at = (i, j) => f[j * (cols + 1) + i];
  let lo = Infinity, hi = -Infinity; for (const v of f) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const levels = 34;
  for (let L = 1; L < levels; L++) {
    const z = lo + (hi - lo) * L / levels, major = L % 5 === 0;
    ctx.beginPath();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      const k = (a > z) | ((b > z) << 1) | ((c > z) << 2) | ((d > z) << 3);
      if (k === 0 || k === 15) continue;
      const x = i * cell, y = j * cell, lerp = (p, q) => (z - p) / (q - p);
      const T = [x + cell * lerp(a, b), y], R = [x + cell, y + cell * lerp(b, c)], B = [x + cell * lerp(d, c), y + cell], Lf = [x, y + cell * lerp(a, d)];
      const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
      switch (k) {
        case 1: case 14: seg(Lf, T); break;   case 2: case 13: seg(T, R); break;
        case 3: case 12: seg(Lf, R); break;   case 4: case 11: seg(R, B); break;
        case 6: case 9: seg(T, B); break;     case 7: case 8: seg(Lf, B); break;
        case 5: seg(Lf, T); seg(R, B); break; case 10: seg(T, R); seg(B, Lf); break;
      }
    }
    ctx.strokeStyle = hexA(col, major ? 0.26 : 0.11);
    ctx.lineWidth = major ? 2 : 1.2;
    ctx.stroke();
  }
}

// ---------- Text helpers ----------
function spaced(ctx, text, x, y, gap, align = "left") {
  const w = [...text].reduce((a, ch) => a + ctx.measureText(ch).width + gap, -gap);
  let cx = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
  const prev = ctx.textAlign; ctx.textAlign = "left";
  for (const ch of text) { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + gap; }
  ctx.textAlign = prev; return w;
}
// Repeats phrase around the whole circle, characters spaced evenly so it closes up neatly.
function ringText(ctx, phrase, cx, cy, r, start) {
  const per = ctx.measureText(phrase).width + phrase.length * 3, reps = Math.max(1, Math.floor(2 * Math.PI * r / per));
  const chars = [...phrase.repeat(reps)], step = 2 * Math.PI / chars.length;
  chars.forEach((ch, i) => {
    const a = start + i * step;
    ctx.save(); ctx.translate(cx + r * Math.cos(a), cy + r * Math.sin(a)); ctx.rotate(a + Math.PI / 2);
    ctx.fillText(ch, -ctx.measureText(ch).width / 2, 0); ctx.restore();
  });
}
const FULL_DAY = { Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };

// ---------- The card ----------
// s: { kind: "forecast" | "day", name, day, start, end, rating, wind, dir, gust, feels, rainPct, rainMm, uv, storm,
//      confidence, spark: [{ h, r, inWin }] }
async function drawShareCard(s) {
  await loadShareFonts();
  const mark = await loadShareMark();
  const { W, H } = SHARE, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d"), tier = tierOf(s.rating), tcol = SHARE.tier[tier.key] || SHARE.aqua, epic = tier.key === "epic";
  const P = 72;   // margin

  // Background: teal with contours, darker towards the bottom for legibility
  ctx.fillStyle = SHARE.bg[tier.key] || SHARE.ink; ctx.fillRect(0, 0, W, H);
  const seed = [...(s.day + s.name)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  drawContours(ctx, W, H, seed, tcol);
  const g = ctx.createLinearGradient(0, H * 0.45, 0, H); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // Eyebrow and date
  ctx.textBaseline = "alphabetic";
  ctx.font = "400 26px 'Space Mono', monospace"; ctx.fillStyle = tcol;
  spaced(ctx, "// SOUTH MELBOURNE BEACH", P, P + 26, 2.5);
  const dayLabel = fmtDay(s.day).replace(",", "").toUpperCase();
  spaced(ctx, dayLabel, W - P, P + 26, 2.5, "right");

  // Session
  const [word, part] = s.name.split(" ");
  ctx.fillStyle = SHARE.white; ctx.font = "700 76px Poppins, sans-serif";
  ctx.fillText(`${FULL_DAY[word] || word} ${part}`, P - 3, P + 150);
  ctx.fillStyle = SHARE.mist; ctx.font = "400 36px 'IBM Plex Sans', sans-serif";
  ctx.fillText(`${hr(s.start)} – ${hr(s.end)}  ·  ${s.kind === "day" ? "as it played out" : "forecast"}`, P, P + 206);

  // Big rating
  const ry = 690;
  ctx.fillStyle = SHARE.white; ctx.font = "700 320px Poppins, sans-serif";
  const num = s.rating.toFixed(1); ctx.fillText(num, P - 12, ry);
  const nw = ctx.measureText(num).width;
  ctx.fillStyle = SHARE.slate; ctx.font = "600 56px Poppins, sans-serif"; ctx.fillText("/10", P + nw - 2, ry);

  // Seal
  const cx = W - P - 158, cy = ry - 118, R = 152;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = tcol; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R - 46, 0, 2 * Math.PI); ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = tcol; ctx.font = "700 21px 'Space Mono', monospace";
  ringText(ctx, "BLUMEN CERTIFIED · ", cx, cy, R - 30, -Math.PI / 2);
  ctx.textAlign = "center"; ctx.fillStyle = SHARE.white;
  if (mark) ctx.drawImage(mark, cx - 30, cy - 78, 60, 60);
  ctx.font = `700 ${tier.label.length > 5 ? 44 : 56}px Poppins, sans-serif`;
  ctx.fillText(tier.label.toUpperCase(), cx, cy + (mark ? 40 : 20));
  ctx.restore();

  // Stats grid (3 × 2)
  const stats = [
    ["WIND", `${Math.round(s.wind)} km/h ${compass(s.dir)}`],
    ["GUSTS", s.gust != null ? `${Math.round(s.gust)} km/h` : "–"],
    ["FEELS LIKE", `${Math.round(s.feels)}°C`],
    s.kind === "day" ? ["RAIN", `${(s.rainMm ?? 0).toFixed(1)} mm`] : ["RAIN", `${Math.round((s.rainPct ?? 0) * 100)}% chance`],
    ["UV", s.uv != null ? `${Math.round(s.uv)} ${uvLabel(s.uv)}` : "–"],
    s.storm >= 0.05 ? ["STORM RISK", `${Math.round(s.storm * 100)}%`] : ["CONFIDENCE", s.confidence || "–"],
  ];
  const gx = P, gy = 790, cw = (W - 2 * P) / 3, rh = 132;
  ctx.textAlign = "left";
  stats.forEach(([k, v], i) => {
    const x = gx + (i % 3) * cw, y = gy + Math.floor(i / 3) * rh;
    ctx.fillStyle = hexA(tcol, 0.4); ctx.fillRect(x, y, 3, 96);
    ctx.fillStyle = SHARE.slate; ctx.font = "400 22px 'Space Mono', monospace"; spaced(ctx, k, x + 22, y + 28, 2);
    ctx.fillStyle = SHARE.white; let size = 44; ctx.font = `600 ${size}px Poppins, sans-serif`;
    while (ctx.measureText(v).width > cw - 40 && size > 26) { size -= 2; ctx.font = `600 ${size}px Poppins, sans-serif`; }
    ctx.fillText(v, x + 22, y + 84);
  });

  // Day curve (forecast only)
  if (s.spark?.length > 2) {
    const x0 = P, x1 = W - P, y0 = 1046, y1 = 1134, h0 = s.spark[0].h, h1 = s.spark[s.spark.length - 1].h + 1;
    const X = h => x0 + (h - h0) / (h1 - h0) * (x1 - x0), Y = r => y1 - r / 10 * (y1 - y0);
    const win = s.spark.filter(p => p.inWin);
    if (win.length) { ctx.fillStyle = hexA(tcol, 0.16); ctx.fillRect(X(win[0].h), y0 - 8, X(win[win.length - 1].h + 1) - X(win[0].h), y1 - y0 + 16); }
    ctx.beginPath(); s.spark.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](X(p.h + 0.5), Y(p.r)));
    // Line colour follows the rating, tier by tier, like the chart on the page
    const lg = ctx.createLinearGradient(0, Y(10), 0, Y(0));
    for (const [r, k] of [[10, "epic"], [8.5, "epic"], [8.5, "go"], [7, "go"], [7, "decent"], [5, "decent"], [5, "meh"], [3, "meh"], [3, "skip"], [0, "skip"]])
      lg.addColorStop((10 - r) / 10, SHARE.tier[k]);
    ctx.strokeStyle = lg; ctx.lineWidth = 5; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();
    ctx.fillStyle = SHARE.slate; ctx.font = "400 20px 'Space Mono', monospace";
    for (const p of s.spark) if (p.h % 3 === 0) { ctx.textAlign = "center"; ctx.fillText(hr(p.h), X(p.h + 0.5), y1 + 32); }
    ctx.textAlign = "left";
  }

  // Footer: Blumen
  const fy = H - P;
  ctx.fillStyle = "rgba(192,202,206,0.25)"; ctx.fillRect(P, fy - 86, W - 2 * P, 2);
  let fx = P;
  if (mark) { ctx.drawImage(mark, fx, fy - 58, 58, 58); fx += 74; }
  ctx.fillStyle = SHARE.white; ctx.font = "600 34px Poppins, sans-serif"; spaced(ctx, "BLUMEN", fx, fy - 16, 7);
  ctx.fillStyle = SHARE.slate; ctx.font = "400 20px 'Space Mono', monospace";
  spaced(ctx, "BLUMEN.COM.AU", W - P, fy - 34, 2, "right");
  ctx.font = "400 17px 'Space Mono', monospace";
  spaced(ctx, s.kind === "day" ? "ECMWF SAME-DAY RUN · OPEN-METEO" : "ECMWF ENSEMBLE · OPEN-METEO", W - P, fy - 8, 1.5, "right");

  return new Promise(ok => cv.toBlob(b => ok(b), "image/png"));
}

// ---------- Preview dialog ----------
async function openShare(s) {
  let dlg = document.getElementById("share-dlg");
  if (!dlg) {
    dlg = document.createElement("dialog"); dlg.id = "share-dlg";
    dlg.innerHTML = `<div class="share-body"><img id="share-img" alt="Share card"><p class="share-msg" id="share-msg">Making the card…</p>
      <div class="share-actions"><button id="share-go">Share</button><a id="share-save" class="ghost-btn" download>Save image</a><button id="share-close" class="ghost-btn">Close</button></div></div>`;
    document.body.append(dlg);
    dlg.querySelector("#share-close").onclick = () => dlg.close();
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  }
  const img = dlg.querySelector("#share-img"), msg = dlg.querySelector("#share-msg"), go = dlg.querySelector("#share-go"), save = dlg.querySelector("#share-save");
  img.removeAttribute("src"); msg.textContent = "Making the card…"; msg.hidden = false; go.hidden = true; save.hidden = true;
  dlg.showModal();
  let blob;
  try { blob = await drawShareCard(s); } catch (e) { msg.textContent = "Couldn't make the card."; console.error(e); return; }
  const name = `beach-volley-${s.day}-${s.name.toLowerCase().replace(/\s+/g, "-")}.png`;
  const url = URL.createObjectURL(blob);
  img.src = url; msg.hidden = true; save.href = url; save.download = name; save.hidden = false;
  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    go.hidden = false;
    go.onclick = async () => {
      try { await navigator.share({ files: [file], title: "Beach volley", text: location.href.split("#")[0] }); }
      catch (e) { if (e.name !== "AbortError") { msg.textContent = "Sharing didn't work here. Use Save image instead."; msg.hidden = false; } }
    };
  }
}

// Builders from the page's data
function shareFromBucket(b, conf) {
  const spark = (typeof forecast !== "undefined" && forecast?.hours || [])
    .filter(x => x.day === b.day && x.daylight && !isNaN(x.med))
    .map(x => ({ h: x.h, r: x.med, inWin: x.h >= b.playStart && x.h < b.playEnd }));
  return openShare({ kind: "forecast", name: b.name, day: b.day, start: b.playStart, end: b.playEnd, rating: b.med,
    wind: b.wind, dir: b.dir, gust: b.gust, feels: b.feels, rainPct: b.pRain, uv: b.uv, storm: b.pStorm, confidence: conf.replace(/ confidence.*$/i, ""), spark });
}
function shareFromPast(b) {
  const r = b.rows.find(x => x.n === 0 && !x.missing); if (!r) return;
  return openShare({ kind: "day", name: b.name, day: b.day, start: b.start, end: b.end, rating: r.score,
    wind: r.wind, dir: r.dir, gust: r.gust, feels: r.temp, rainMm: r.rain, uv: null, storm: 0, confidence: "Same-day run" });
}
