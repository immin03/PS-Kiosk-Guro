import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { frameFix, zoomGap, viewRect } from "../src/zoom.js";
import { createPlaylog } from "../src/playlog.js";

const root = (zoom, seen) => ({ documentElement: { style: { zoom } }, body: { appendChild() {} },
  createElement: () => ({ style: {}, remove() {}, getBoundingClientRect: () => ({ width: seen }) }) });
const fresh = async (doc) => { globalThis.document = doc; return import("../src/zoom.js?" + Math.random()); };

test("새 크롬은 손대지 않고, 옛 웹뷰만 안쪽 창과 잰 자리를 배율만큼 고친다", async () => {
  const a = await fresh(root("2.5", 250)); assert.equal(a.zoomGap(), 1);
  const b = await fresh(root("2.5", 100)); assert.equal(b.zoomGap(), 2.5);
  assert.deepEqual(b.viewRect({ getBoundingClientRect: () => ({ left: 10, top: 20, width: 40, height: 8 }) }), { left: 25, top: 50, width: 100, height: 20 });
  const c = await fresh(root("", 100)); assert.equal(c.zoomGap(), 1);
  delete globalThis.document;
});

test("안쪽 창은 1/배율로 놓고 배율만큼 키운다", () => {
  assert.deepEqual(frameFix(1), { width: "100%", height: "100%" });
  assert.deepEqual(frameFix(2.5), { width: "40%", height: "40%", transform: "scale(2.5)", transformOrigin: "0 0" });
});

test("확대가 걸린 화면에 <iframe> 을 직접 쓰지 않는다 — ZoomFrame 으로만(75 판 바깥은 확대가 없다)", () => {
  const dir = new URL("../src/", import.meta.url);
  for (const f of readdirSync(dir, { recursive: true }).filter((f) => /\.jsx$/.test(f) && !/ZoomFrame|Shell75/.test(f)))
    assert.ok(!/<iframe\b/.test(readFileSync(new URL(f, dir), "utf8")), f);
});

test("화면 글자에 획 테(WebkitTextStroke)를 쓰지 않는다 — 옛 웹뷰에서 글자가 지워진다", () => {
  const dir = new URL("../src/", import.meta.url);
  for (const f of readdirSync(dir, { recursive: true }).filter((f) => /\.jsx$/.test(f)))
    assert.ok(!/WebkitTextStroke:/.test(readFileSync(new URL(f, dir), "utf8")), f);
});

test("못 튼 영상은 재생과 섞이지 않고 까닭과 함께 남는다", async () => {
  const sent = [];
  const p = createPlaylog({ store: "guro", device: "DD-DID-BEA-43T-V2.2", now: () => Date.parse("2026-12-30T03:00:00Z"),
    fetchFn: (u, o) => { sent.push(...JSON.parse(o.body).p_events); return Promise.resolve({ ok: true, status: 200 }); } });
  p.fail("코어 아이템 구로 (요즘 많이 찾아요)", "NotAllowedError"); await new Promise((r) => setTimeout(r, 5));
  p.fail("코어 아이템 구로 (요즘 많이 찾아요)", "NotAllowedError");
  assert.equal(sent.length, 1);
  assert.match(sent[0].target, /^실패\/코어 아이템 구로 · NotAllowedErro · Chrome/);
  assert.ok(sent[0].target.length <= 60);
  assert.ok(!Object.keys(p.state().plays).some((k) => k.startsWith("영상/")));
});
