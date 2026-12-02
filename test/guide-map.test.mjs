import assert from "node:assert/strict";
import test from "node:test";
import { spotOf, stepIn, stepOut, clamp, scrollFor, SPOTS } from "../src/guideMapView.js";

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
