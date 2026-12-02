#!/usr/bin/env node
/* 손님 지도 그림(public/assets/store-guide-map-<지점>.webp) 위 매대 자리와 찾아가는 길 — src/stores/<지점>/guideCells.js 를 만든다.
   PS-OS 손님 지도 생성기(docs/store-map-hanam · store-map-v2 build.py)가 칸마다 단 data-rack(원장 매대 코드)을 헤드리스 크롬으로 재고,
   기기 자리(data-did)마다 모든 매대까지의 길을 미리 구해 둔다. 길은 빈 바닥만 밟고, 매대에서 떨어진 통로 가운데로, 덜 꺾이게 고른다.

     node scripts/build-guide-cells.mjs <ps-os 폴더> [--png <폴더>]
       --png  같은 화면을 2704×1914 그림으로도 남긴다(그림을 새로 뽑을 때 webp 로 바꿔 넣는다)

   좌표는 그림 원본(2704×1914) px. 그림을 새로 뽑으면 이것도 같이 돌린다 */
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import http from "node:http";
import { spawn, execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PSOS = process.argv[2] && path.resolve(process.argv[2]);
const PNG = process.argv.includes("--png") ? process.argv[process.argv.indexOf("--png") + 1] : "";
if (!PSOS || !fs.existsSync(path.join(PSOS, "docs/store-map-hanam/build.py"))) { console.error("✗ PS-OS 폴더를 적어 주세요"); process.exit(1); }
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const W = 2704, H = 1914, G = 6;                       // 그림 크기 · 길 찾기 격자 한 칸(px)
const PAD = 5;                                         // 매대 둘레로 막는 폭 — 칸 사이 흰 틈으로 지나가지 않게
const CLEAR = 5, HUG = 1.6, TURN = 14;                 // 매대에서 떨어질 칸 수 · 붙어 걷는 값 · 꺾는 값
const STORES = {
  hanam: { py: "docs/store-map-hanam/build.py", here: "app", wall: 18, side: () => 40 },
  guro: { py: "docs/store-map-v2/build.py", here: "none", entrance: "엘리베이터 입구", wall: 34, side: (k) => (k[0] === "D" ? 0 : 40) },   // 기기를 모르면 엘리베이터 입구에서 출발
};
/* wall  외벽에서 이만큼은 막는다(벽 매대 뒤 틈으로 걷지 않게) · side 매대 짧은 면으로 다가갈 때 더하는 값(구로 D 벽은 짧은 면이 앞면) */
/* 길 안내에 이름을 대는 자리(손님이 아는 말만) — 지도 칸 코드 → 집기 이름(i18n markLabel) */
const WAY = { hanam: {}, guro: { 음료판매대: "음료판매대", "행사 · 파마베스트": "파마베스트", 체험존: "체험존" } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MEASURE = `document.fonts.ready.then(() => {
  const sh = [...document.querySelectorAll(".gm-map")].map((m) => m.closest(".sheet")).find((x) => x && x.getBoundingClientRect().width > 0);
  const b = sh.getBoundingClientRect(), x0 = b.x + 1, y0 = b.y + 1, map = sh.querySelector(".gm-map");
  const f = (e) => { const q = e.getBoundingClientRect(); return [(q.x - x0) * 2, (q.y - y0) * 2, q.width * 2, q.height * 2]; };
  const fl = map.querySelector(".gm-floor"), m = fl.getScreenCTM(); let poly;
  if (fl.tagName === "path") poly = fl.getAttribute("d").match(/-?[\\d.]+ -?[\\d.]+/g).map((s) => { const [x, y] = s.split(" ").map(Number); const p = new DOMPoint(x, y).matrixTransform(m); return [(p.x - x0) * 2, (p.y - y0) * 2]; });
  else { const [x, y, w, h] = f(fl); poly = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  const rects = [...map.querySelectorAll("rect")].filter((e) => !e.closest("defs") && !e.matches(".gm-floor,.gm-gap"))
    .map((e) => ({ r: f(e), code: e.dataset.rack || "", did: e.dataset.did || "", pass: e.hasAttribute("data-pass") }));
  /* 이름을 칸 오른쪽에 적은 매대(하남 26 ~ 29) — 강조와 길 끝은 이름까지 한 칸으로 본다 */
  for (const s of map.querySelectorAll(".gm-side")) { const [x, y, w, h] = f(s), m = rects.find((q) => q.code && y + h / 2 > q.r[1] && y + h / 2 < q.r[1] + q.r[3] && x > q.r[0] + q.r[2] - 2 && x < q.r[0] + q.r[2] + 40); if (m) m.wide = [m.r[0], m.r[1], x + w + 8 - m.r[0], m.r[3]]; }
  const gap = map.querySelector(".gm-gap");
  return { clip: [x0 + scrollX, y0 + scrollY], poly, rects, gap: gap && f(gap) };
})`;

/* 바닥 안이고 매대가 아닌 격자 칸 */
function grid(d, wall) {
  const cols = Math.ceil(W / G), rows = Math.ceil(H / G), shut = new Uint8Array(cols * rows);
  const inside = (x, y) => { let k = false; for (let i = 0, j = d.poly.length - 1; i < d.poly.length; j = i++) { const [a, b] = d.poly[i], [c, e] = d.poly[j]; if ((b > y) !== (e > y) && x < ((c - a) * (y - b)) / (e - b) + a) k = !k; } return k; };
  const edge = (x, y) => d.poly.some(([a, b], i) => { const [c, e] = d.poly[(i + 1) % d.poly.length], t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2 || 1))); return Math.hypot(x - a - t * (c - a), y - b - t * (e - b)) < wall; });
  const soft = new Uint8Array(cols * rows), over = d.rects.filter((q) => q.pass).map((q) => q.r);
  const solid = d.rects.filter((q) => !q.pass).map((q) => q.r);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (c + 0.5) * G, y = (r + 0.5) * G;
    if (over.some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h)) soft[r * cols + c] = 1;
    if (!inside(x, y) || edge(x, y) || solid.some(([a, b, w, h]) => x > a - PAD && x < a + w + PAD && y > b - PAD && y < b + h + PAD)) shut[r * cols + c] = 1;
  }
  /* 막힌 칸까지의 거리(CLEAR 까지만) */
  const far = new Uint8Array(cols * rows).fill(CLEAR + 1); let q = [];
  for (let i = 0; i < shut.length; i++) if (shut[i]) { far[i] = 0; q.push(i); }
  for (let n = 1; n <= CLEAR; n++) { const nx = []; for (const i of q) { const c = i % cols, r = (i / cols) | 0; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = c + dc, b = r + dr; if (a < 0 || b < 0 || a >= cols || b >= rows) continue; const k = b * cols + a; if (far[k] > n) { far[k] = n; nx.push(k); } } } q = nx; }
  return { cols, rows, shut, far, soft };
}
/* 출발점에서 모든 칸까지 — 방향까지 상태로 두어 꺾는 값을 센다 */
function flood({ cols, rows, shut, far, soft }, from) {
  const N = cols * rows, cost = new Float64Array(N * 4).fill(Infinity), prev = new Int32Array(N * 4).fill(-1), D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const heap = []; const up = (i) => { while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const push = (v) => { heap.push(v); up(heap.length - 1); };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; const a = 2 * i + 1, b = a + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
  let best = -1, bd = Infinity;
  for (let i = 0; i < N; i++) if (!shut[i]) { const dd = Math.hypot(((i % cols) + 0.5) * G - from[0], (((i / cols) | 0) + 0.5) * G - from[1]); if (dd < bd) { bd = dd; best = i; } }
  for (let k = 0; k < 4; k++) { cost[best * 4 + k] = 0; push([0, best * 4 + k]); }
  while (heap.length) {
    const [v, s] = pop(); if (v > cost[s]) continue;
    const i = s >> 2, k = s & 3, c = i % cols, r = (i / cols) | 0;
    for (let n = 0; n < 4; n++) {
      const a = c + D[n][0], b = r + D[n][1]; if (a < 0 || b < 0 || a >= cols || b >= rows) continue;
      const j = b * cols + a; if (shut[j]) continue;
      const w = v + 1 + (CLEAR + 1 - far[j]) * HUG * 0.5 + soft[j] * 1.5 + (n === k ? 0 : TURN), t = j * 4 + n;
      if (w < cost[t]) { cost[t] = w; prev[t] = s; push([w, t]); }
    }
  }
  return { cost, prev };
}
/* 매대 앞 — 칸의 네 변 가운데 절반 바로 앞 빈 칸 가운데 가장 가까운 곳 */
function reach(g, fl, [x, y, w, h], side) {
  let best = -1, bc = Infinity;
  const tb = h > w ? side : 0, lr = w > h ? side : 0;
  const look = (px, py, more) => { const c = Math.floor(px / G), r = Math.floor(py / G); if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return; const i = r * g.cols + c; if (g.shut[i]) return; for (let k = 0; k < 4; k++) if (fl.cost[i * 4 + k] + more < bc) { bc = fl.cost[i * 4 + k] + more; best = i * 4 + k; } };
  for (const o of [PAD + G * 0.6, PAD + G * 1.6]) for (let t = 0.5, n = 0; n < 5; n++, t = 0.5 + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.1) { look(x + w * t, y - o, tb); look(x + w * t, y + h + o, tb); look(x - o, y + h * t, lr); look(x + w + o, y + h * t, lr); }
  /* 앞면이 모두 막힌 모서리 칸(구로 D5) — 가장 가까운 빈 바닥까지 */
  if (best < 0) { let bd = Infinity; for (let i = 0; i < g.shut.length; i++) { if (g.shut[i]) continue; const px = ((i % g.cols) + 0.5) * G, py = (((i / g.cols) | 0) + 0.5) * G, dd = Math.hypot(Math.max(x - px, 0, px - x - w), Math.max(y - py, 0, py - y - h)); for (let k = 0; k < 4; k++) if (dd < 90 && dd + fl.cost[i * 4 + k] * 0.001 < bd) { bd = dd + fl.cost[i * 4 + k] * 0.001; best = i * 4 + k; } } }
  return best;
}
function path_(g, fl, s, from, [x, y, w, h]) {
  const p = []; for (; s >= 0; s = fl.prev[s]) p.push([(((s >> 2) % g.cols) + 0.5) * G, ((((s >> 2) / g.cols) | 0) + 0.5) * G]);
  p.reverse(); const [ex, ey] = p[p.length - 1];
  if (Math.hypot(p[0][0] - from[0], p[0][1] - from[1]) > 50) p.unshift(from);
  /* 끝은 매대 가장자리까지 — 칸 안 이름을 가리지 않게 */
  p.push([Math.max(x, Math.min(x + w, ex)), Math.max(y, Math.min(y + h, ey))]);
  const out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) { const a = out[out.length - 1], b = p[i], n = p[i + 1]; if (!((Math.abs(a[0] - b[0]) < 0.1 && Math.abs(b[0] - n[0]) < 0.1) || (Math.abs(a[1] - b[1]) < 0.1 && Math.abs(b[1] - n[1]) < 0.1))) out.push(b); }
  out.push(p[p.length - 1]);
  /* 출발점에서 통로까지 짧게 비스듬한 첫 마디는 직각으로 */
  if (out.length > 2 && Math.abs(out[0][0] - out[1][0]) > 1 && Math.abs(out[0][1] - out[1][1]) > 1) {
    const vert = Math.abs(out[1][0] - out[2][0]) < 0.1; out.splice(1, 1, vert ? [out[1][0], out[0][1]] : [out[0][0], out[1][1]]);
  }
  return out;
}
const near = (pts, [x, y, w, h], d = 70) => { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, e] = pts[i], n = Math.ceil(Math.hypot(c - a, e - b) / 10) || 1; for (let k = 0; k <= n; k++) { const px = a + ((c - a) * k) / n, py = b + ((e - b) * k) / n; if (px > x - d && px < x + w + d && py > y - d && py < y + h + d) return i + k / n; } } return 0; };

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "guide-"));
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]), m = /^\/catalog\/crew\/_a-(\w+)\.html$/.exec(u);
  fs.readFile(m ? path.join(tmp, m[1] + ".html") : path.join(PSOS, path.normalize(u)), (e, b) => { r.writeHead(e ? 404 : 200, u.endsWith(".html") ? { "content-type": "text/html; charset=utf-8" } : {}); r.end(b || ""); }); });
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const ch = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + path.join(tmp, "chrome"), "--no-first-run", "about:blank"], { stdio: "ignore" });
try {
  let cp; for (let i = 0; i < 100 && !cp; i++) { await sleep(200); try { cp = fs.readFileSync(path.join(tmp, "chrome/DevToolsActivePort"), "utf8").split("\n")[0]; } catch {} }
  if (!cp) throw new Error("크롬이 켜지지 않습니다");
  for (const [store, S] of Object.entries(STORES)) {
    execFileSync("python3", [S.py], { cwd: PSOS, env: { ...process.env, HERE: S.here, OUT: path.join(tmp, store + ".html") }, stdio: "ignore" });
    const t = await (await fetch(`http://127.0.0.1:${cp}/json/new?about:blank`, { method: "PUT" })).json();
    const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const P = new Map();
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (P.has(m.id)) { P.get(m.id)(m.result || m.error); P.delete(m.id); } };
    const c = (method, params = {}) => new Promise((r) => { P.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const ev = async (x) => (await c("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true })).result?.value;
    await c("Emulation.setDeviceMetricsOverride", { width: 1354, height: 1000, deviceScaleFactor: 2, mobile: false });
    await c("Page.enable"); await c("Page.navigate", { url: `http://127.0.0.1:${srv.address().port}/catalog/crew/_a-${store}.html?embed=guest` });
    await sleep(3000); await ev('document.getElementById("vt-guest")?.click()'); await sleep(1500);
    const d = await ev(MEASURE); if (!d) throw new Error(store + " 지도를 못 쟀습니다");
    if (PNG) { const s = await c("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: d.clip[0], y: d.clip[1], width: W / 2, height: H / 2, scale: 1 } }); fs.writeFileSync(path.join(PNG, `store-guide-map-${store}.png`), Buffer.from(s.data, "base64")); }

    const CELLS = {}, FROM = {};
    for (const q of d.rects) { for (const k of q.code.split("|").filter(Boolean)) CELLS[k] = (q.wide || q.r).map(Math.round); if (q.did) FROM[q.did] = [q.r[0] + q.r[2] / 2, q.r[1] + q.r[3] / 2]; }
    if (S.entrance) FROM[""] = [d.gap[0] + d.gap[2] / 2, d.gap[1] - 40];
    const g = grid(d, S.wall), ROUTES = {}; let miss = [];
    for (const [did, from] of Object.entries(FROM)) {
      const fl = flood(g, from); ROUTES[did] = {};
      for (const [code, r] of Object.entries(CELLS)) {
        const s = reach(g, fl, r, S.side(code)); if (s < 0) { miss.push(did + "→" + code); continue; }
        const pts = path_(g, fl, s, from, r);
        const pass = Object.entries(WAY[store]).filter(([k]) => k !== code && CELLS[k]).map(([k, n]) => [near(pts, CELLS[k]), n]).filter(([at]) => at > 1.2).sort((a, b) => a[0] - b[0]).map(([, n]) => n).slice(0, 2);
        ROUTES[did][code] = [pts.flat().map(Math.round), ...(pass.length ? [pass] : [])];
      }
    }
    const out = path.join(ROOT, "src/stores", store, "guideCells.js");
    fs.writeFileSync(out, `/* 자동 생성 — 손대지 않는다. scripts/build-guide-cells.mjs 가 PS-OS 손님 지도에서 잰 값(그림 ${W}×${H} px).\n   CELLS 매대 코드 → [x, y, 폭, 높이] · ROUTES 기기 → 매대 → [꺾이는 점 x, y, …], [지나는 자리] */\n`
      + `export const CELLS = {\n${Object.entries(CELLS).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join("\n")}\n};\n`
      + `export const ROUTES = {\n${Object.entries(ROUTES).map(([k, o]) => `  ${JSON.stringify(k)}: {\n${Object.entries(o).map(([a, b]) => `    ${JSON.stringify(a)}: ${JSON.stringify(b)},`).join("\n")}\n  },`).join("\n")}\n};\n`);
    console.log(`✓ ${store} — 칸 ${Object.keys(CELLS).length} · 출발 ${Object.keys(FROM).length} · 길 못 찾음 ${miss.length}${miss.length ? " " + miss.join(", ") : ""}`);
  }
} finally { ch.kill(); srv.close(); await sleep(400); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
process.exit(0);
