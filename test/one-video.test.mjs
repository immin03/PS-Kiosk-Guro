import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { GAP_MS, releaseVideo, setRollBusy, watchVideo } from "../src/videoGate.js";

/* 디코더를 쥔 영상 흉내 — src 를 넣으면 쥐고, src 를 지운 뒤 load() 까지 불러야 놓는다 */
const open = new Set();
let most = 0;
function fake(name) {
  const v = { name, attr: null,
    set src(s) { this.attr = s; open.add(this); most = Math.max(most, open.size); },
    getAttribute() { return this.attr; }, removeAttribute() { this.attr = null; },
    load() { if (!this.attr) open.delete(this); }, play: () => Promise.resolve(), pause() {} };
  return v;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test("배너가 장을 넘겨도 열린 영상은 늘 하나", async () => {
  most = 0;
  let stop = watchVideo(fake("a"), "a.mp4"); await wait(GAP_MS + 30);
  for (const n of ["b", "c"]) { stop(); assert.equal(open.size, 0); stop = watchVideo(fake(n), n + ".mp4"); await wait(GAP_MS + 30); }
  assert.deepEqual([...open].map((v) => v.name), ["c"]);
  stop(); assert.equal(open.size, 0); assert.equal(most, 1);
});

test("롤링이 영상을 트는 동안 홈 영상은 비워지고, 끝나면 다시 열린다", async () => {
  const stop = watchVideo(fake("home"), "home.mp4"); await wait(GAP_MS + 30); assert.equal(open.size, 1);
  setRollBusy(true); assert.equal(open.size, 0);
  const late = watchVideo(fake("late"), "late.mp4"); await wait(GAP_MS + 30); assert.equal(open.size, 0);
  late(); setRollBusy(false); await wait(GAP_MS + 30); assert.deepEqual([...open].map((v) => v.name), ["home"]);
  stop(); assert.equal(open.size, 0);
});

test("여는 틈(GAP)에 롤링이 시작하면 홈 영상은 열리지 않는다", async () => {
  const stop = watchVideo(fake("x"), "x.mp4"); setRollBusy(true); await wait(GAP_MS + 30); assert.equal(open.size, 0);
  setRollBusy(false); stop(); await wait(GAP_MS + 30); assert.equal(open.size, 0);
});

test("빈 영상을 비우는 것은 아무 일도 하지 않는다", () => { releaseVideo(null); releaseVideo(fake("n")); });

test("화면 코드에서 <video> 에 src 를 직접 적지 않는다 — OneVideo · videoGate 로만 연다", () => {
  const dir = new URL("../src/", import.meta.url);
  for (const f of readdirSync(dir, { recursive: true }).filter((f) => /\.jsx$/.test(f))) {
    const s = readFileSync(new URL(f, dir), "utf8");
    for (const m of s.matchAll(/<video\b[^]*?\/>/g)) assert.ok(!/\ssrc=|autoPlay|preload="auto"/.test(m[0]), f + " 의 <video> 가 영상을 직접 연다");
  }
});
