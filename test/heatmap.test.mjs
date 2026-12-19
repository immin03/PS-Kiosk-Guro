import assert from "node:assert/strict";
import test from "node:test";

import { heatCells, heatColor, PSOS_ORIGIN } from "../src/heatmap.js";

test("히트맵은 지금 화면에 있는 이름만 칠하고, 가장 많이 눌린 것이 1", () => {
  const rects = [{ name: "건강 가이드", x: 0, y: 0, w: 10, h: 10 }, { name: "검색", x: 0, y: 20, w: 10, h: 10 }, { name: "지도", x: 0, y: 40, w: 10, h: 10 }];
  const cells = heatCells(rects, { "건강 가이드": 30, "검색": 10, "사라진 버튼": 99 }, 139);
  assert.deepEqual(cells.map((c) => [c.name, c.n, c.k]), [["건강 가이드", 30, 1], ["검색", 10, 1 / 3]]);
  assert.equal(cells[0].pct, 21.6);
});

test("색은 적음 파랑 → 많음 빨강", () => {
  assert.match(heatColor(0), /^hsla\(220,/);
  assert.match(heatColor(1), /^hsla\(0,/);
});

test("PS-OS 주소에서 온 것만 받는다", () => {
  assert.ok(PSOS_ORIGIN.test("https://os.phamasquare.com"));
  assert.ok(PSOS_ORIGIN.test("http://localhost:4321"));
  assert.ok(!PSOS_ORIGIN.test("https://os.phamasquare.com.evil.io"));
  assert.ok(!PSOS_ORIGIN.test("https://kiosk.phamasquare.com"));
});

test("숫자표 겹침 판정", async () => {
  const { overlaps } = await import("../src/heatmap.js");
  assert.ok(overlaps({ left: 0, right: 10, top: 0, bottom: 10 }, { left: 5, right: 15, top: 5, bottom: 15 }));
  assert.ok(!overlaps({ left: 0, right: 10, top: 0, bottom: 10 }, { left: 10, right: 20, top: 0, bottom: 10 }));
});
