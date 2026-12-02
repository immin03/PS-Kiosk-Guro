import assert from "node:assert/strict";
import test from "node:test";
import { spotOf, stepIn, stepOut, clamp, scrollFor, SPOTS, routeOf, fitTo, boundsOf, cellAt, codesIn, rackNoOf, IMG } from "../src/guideMapView.js";

test("현위치는 기기마다 제자리, 구로에서 모르는 기기는 찍지 않습니다", () => {
  assert.notDeepEqual(spotOf("guro", "DD-DID-ENT-75T-V2"), spotOf("guro", "DD-DID-PB-50T-V2"));
  assert.deepEqual(spotOf("hanam", ""), SPOTS.hanam["DD-KSK-ENT-V1"]);
  assert.equal(spotOf("guro", "없는 기기"), null);
});

test("확대 단계와 한계", () => {
  assert.equal(stepIn(1), 1.8); assert.equal(stepIn(4), 4); assert.equal(stepOut(2), 1.8); assert.equal(stepOut(1), 1);
  assert.equal(clamp(9), 4); assert.equal(clamp(0.2), 1);
});

test("확대해도 누른 자리가 손가락 밑에 남습니다", () => {
  const s = scrollFor({ left: 50, top: 20, a: 1, b: 3, px: 100, py: 80 });
  assert.equal((s.left + 100) / 3, 150); assert.equal((s.top + 80) / 3, 100);
});

for (const store of ["hanam", "guro"]) {
  test(`${store} — 배치에 있는 매대는 모두 손님 지도에 자리가 있고, 모든 기기에서 길이 이어집니다`, async () => {
    const { CELLS, ROUTES } = await import(`../src/stores/${store}/guideCells.js`);
    const { RACKS } = await import(`../src/stores/${store}/rackLayout.js`);
    for (const r of RACKS) {
      assert.ok(CELLS[r.code], r.code + " 자리 없음");
      for (const did of [...Object.keys(SPOTS[store]), "모르는 기기"]) {
        const w = routeOf(ROUTES, store, did, r.code);
        assert.ok(w && w.pts.length >= 4 && w.pts.every((v, i) => v >= 0 && v <= (i % 2 ? IMG.h : IMG.w)), did + " → " + r.code);
      }
    }
    /* 현위치 점과 길 출발점이 같은 자리 */
    for (const [did, s] of Object.entries(SPOTS[store])) { const [x, y] = Object.values(ROUTES[did])[0][0]; assert.ok(Math.hypot(x - s.x * IMG.w, y - s.y * IMG.h) < 60, did); }
  });
}

test("짚을 자리가 상자 가운데로 오고, 범위가 넓으면 전체로 봅니다", () => {
  const f = fitTo(boundsOf([[1000, 600, 100, 100]]), 400);
  assert.ok(Math.abs(f.left + 200 - (1050 * f.z * 400) / IMG.w) < 1);
  assert.equal(fitTo(boundsOf([[0, 300, 2600, 100]]), 400).z, 1);
  assert.equal(cellAt({ A1: [0, 0, 10, 10] }, 5, 5), "A1"); assert.equal(cellAt({ A1: [0, 0, 10, 10] }, 50, 5), null);
});

test("구역 그림은 누른 칸의 매대만 엽니다", async () => {
  const codes = async (s) => (await import(`../src/stores/${s}/rackLayout.js`)).RACKS.map((r) => r.code);
  const h = await codes("hanam"), g = await codes("guro");
  assert.deepEqual(codesIn("13", h), ["13"]); assert.equal(codesIn("1–9", h).length, 9); assert.equal(codesIn("26–29", h).length, 8);
  assert.equal(codesIn("A–E", h).length, 20); assert.deepEqual(codesIn("음료", h), ["음료"]); assert.equal(codesIn("행사", h).length, 8);
  assert.equal(codesIn("A7–A36", g).length, 30); assert.equal(codesIn("B7–B8", g).length, 2);
});

test("화면의 매대 번호는 지도와 같습니다 — 하남 섬 매대만 바꾸고 벽면 · 구로는 그대로", async () => {
  const no = (c) => rackNoOf("hanam", c);
  assert.deepEqual(["C1", "C2", "C3", "C4", "D3", "6", "26-1", "EVT1", "A엔드2", undefined].map(no), ["C1", "C1", "C2", "C2", "D2", "6", "26-1", "EVT1", "A엔드2", undefined]);
  assert.equal(rackNoOf("guro", "C3"), "C3");
  const { filterProducts } = await import("../src/catalogPerformance.js");
  const list = [{ name: "가", rack: "C2", benefit: "남성 건강 · 섹션 C2" }, { name: "나", rack: "C3", benefit: "여성 건강 · 섹션 C3" }];
  assert.deepEqual(filterProducts(list, "c2", no).map((p) => p.name), ["나"]);
  assert.deepEqual(filterProducts(list, "c2").map((p) => p.name), ["가"]);
});
