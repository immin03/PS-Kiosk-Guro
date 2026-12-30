import test from "node:test";
import assert from "node:assert/strict";
import { createBackGuard, wantsBackGuard } from "../src/backGuard.js";

const tick = () => new Promise((r) => setTimeout(r, 2));
/* 브라우저 방문 기록 흉내 — 0 번은 들어오기 전 사이트 */
function fake() {
  const e = [{ out: true }, { state: null }]; let i = 1; const fns = new Set();
  const history = {
    get state() { return e[i].state; }, get length() { return e.length; },
    pushState(s) { e.splice(i + 1); e.push({ state: s }); i += 1; }, replaceState(s) { e[i].state = s; },
    go(n) { setTimeout(() => { i = Math.max(0, i + n); if (!e[i].out) fns.forEach((f) => f()); }, 0); },
  };
  return { win: { history, setTimeout, clearTimeout, addEventListener: (k, f) => fns.add(f), removeEventListener: (k, f) => fns.delete(f) },
    back: () => history.go(-1), out: () => !!e[i].out, at: () => i };
}

test("뒤로 가기는 한 단계씩 얕아지고, 홈에서 누르면 들어오기 전 사이트로 나간다", async () => {
  const b = fake(); let level = 0; const g = createBackGuard({ win: b.win, onBack: (by) => { level -= by; g.set(level); } });
  g.set(0); g.set((level = 1)); g.set((level = 2));
  b.back(); await tick(); assert.equal(level, 1); assert.ok(!b.out());
  b.back(); await tick(); assert.equal(level, 0); assert.ok(!b.out());
  b.back(); await tick(); assert.ok(b.out());
});

test("화면 안 버튼 · 자동 복귀로 홈에 오면 쌓은 기록도 걷힌다", async () => {
  const b = fake(); const seen = []; const g = createBackGuard({ win: b.win, onBack: (by) => seen.push(by) });
  g.set(0); g.set(1); g.set(3); g.set(0); await tick();
  assert.equal(b.at(), 1); assert.deepEqual(seen, []);
  b.back(); await tick(); assert.ok(b.out());
});

test("걷는 도중 새 화면을 열어도 뒤로 간 것으로 잘못 알지 않는다", async () => {
  const b = fake(); const seen = []; const g = createBackGuard({ win: b.win, onBack: (by) => seen.push(by) });
  g.set(0); g.set(1); g.set(0); g.set(1); await tick();
  assert.deepEqual(seen, []); assert.equal(b.win.history.state.psLevel, 1);
});

test("매장 기기 · 롤링 · 끼운 화면에는 걸지 않는다", () => {
  assert.equal(wantsBackGuard({ search: "?tab=home" }), true);
  assert.equal(wantsBackGuard({ device: "DD-KSK-ENT-V1" }), false);
  assert.equal(wantsBackGuard({ framed: true }), false);
  for (const q of ["?did=75", "?inner=1", "?roll=1"]) assert.equal(wantsBackGuard({ search: q }), false, q);
});
