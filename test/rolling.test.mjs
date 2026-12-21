import test from "node:test";
import assert from "node:assert/strict";
import { normalizeRolling, nextIndex, videoUrl } from "../src/rolling.js";

test("모르는 종류 · 파일 없는 영상은 빼고 값은 기본값으로", () => {
  const c = normalizeRolling({ idleSec: "x", slides: [{ type: "kiosk" }, { type: "video" }, { type: "gif", file: "a" }, { type: "video", file: "a.mp4", sec: 9, fit: "cover" }] });
  assert.equal(c.idleSec, 100);
  assert.deepEqual(c.slides, [{ type: "kiosk", sec: 12 }, { type: "video", file: "a.mp4", sec: 9, fit: "cover" }]);
});

test("슬라이드가 하나도 없으면 키오스크만", () => {
  assert.deepEqual(normalizeRolling(null).slides, [{ type: "kiosk", sec: 12 }]);
  assert.deepEqual(normalizeRolling({ slides: [] }).slides, [{ type: "kiosk", sec: 12 }]);
});

test("끝나면 처음으로", () => {
  assert.equal(nextIndex(0, 3), 1);
  assert.equal(nextIndex(2, 3), 0);
  assert.equal(nextIndex(5, 0), 0);
});

test("영상 주소 — 이름은 public/rolling, http 주소는 그대로", () => {
  assert.equal(videoUrl("a.mp4", "./"), "./rolling/a.mp4");
  assert.equal(videoUrl("/a.mp4", "/guro/"), "/guro/rolling/a.mp4");
  assert.equal(videoUrl("https://x.test/a.mp4", "./"), "https://x.test/a.mp4");
});

test("터치 안내 문구 — 없으면 기본, 빈 배열이면 안 띄움", () => {
  assert.equal(normalizeRolling({}).touch.length, 2);
  assert.deepEqual(normalizeRolling({ touch: [], touchEn: "" }).touch, []);
  assert.equal(normalizeRolling({ touch: [], touchEn: "" }).touchEn, "");
});
