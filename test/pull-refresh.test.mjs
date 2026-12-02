import assert from "node:assert/strict";
import test from "node:test";
import { wantPull } from "../src/pullRefresh.js";

test("당겨서 새로고침은 매장 기기 · 큰 터치 화면에서만 켭니다", () => {
  assert.equal(wantPull({ touch: true, device: "DD-KSK-ENT-V1", minSide: 360 }), true);
  assert.equal(wantPull({ touch: true, minSide: 1080 }), true);
  assert.equal(wantPull({ touch: true, standalone: true, minSide: 390 }), true);
  assert.equal(wantPull({ touch: true, minSide: 390 }), false, "손님 휴대폰은 브라우저가 한다");
  assert.equal(wantPull({ touch: false, minSide: 1080 }), false);
});

test("75인치 안쪽 화면은 켜고 다른 사이트 안 미리보기는 켜지 않습니다", () => {
  assert.equal(wantPull({ touch: true, device: "D", framed: true, search: "?inner=1" }), true);
  assert.equal(wantPull({ touch: true, device: "D", framed: true, search: "?ptr=1" }), false);
});
