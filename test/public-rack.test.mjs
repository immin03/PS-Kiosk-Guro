import test from "node:test";
import assert from "node:assert/strict";
import { publicRack } from "../scripts/public-rack.mjs";
import * as guro from "../src/stores/guro/rackLayout.js";
import * as hanam from "../src/stores/hanam/rackLayout.js";

test("안쪽 점검 칸(disp)은 걸러 내고 나머지 칸은 그대로", () => {
  const rack = { code: "A엔드1", item: "상품", c: 1, r: 2, disp: { ok: false, ck: "12/8 진열 요청" } };
  assert.deepEqual(publicRack(rack), { code: "A엔드1", item: "상품", c: 1, r: 2 });
  assert.ok(rack.disp, "원본은 건드리지 않는다");
});

test("두 지점의 만들어진 매대 자료에 disp 가 없다", () => {
  for (const s of [guro, hanam]) assert.deepEqual(s.RACKS.filter((r) => "disp" in r).map((r) => r.code), []);
});
