import assert from "node:assert/strict";
import test from "node:test";
import { usualCut, marketCut, shelfPrice } from "../src/marketPrice.js";

test("평소가보다 쌀 때만 할인 값을 냅니다", () => {
  assert.deepEqual(usualCut(5900, 7900), { price: 5900, usual: 7900, cut: 2000, pct: 25 });
  assert.equal(usualCut(5000, 5000), null, "행사가가 평소가와 같으면 없음");
  assert.equal(usualCut(5900, undefined), null, "평소가를 모르면 없음");
  assert.equal(usualCut(0, 7900), null);
});
test("진행 중 기획전이 없거나 다른 상품이면 없습니다", () => {
  assert.equal(marketCut(null, "1"), null);
  assert.equal(marketCut({ by: { 1: [10, 20] } }, "2"), null);
  assert.equal(marketCut({ by: { 1: [10, 20] } }, 1).cut, 10);
});
test("행사 기간에는 행사가, 끝나면 판매가로 돌아옵니다", () => {
  const x = { p: 13900, s: [10900, 13900, "2026-12-11", "2027-01-03", "윈터 마켓"] };
  assert.equal(shelfPrice(x, 0, "2026-12-23"), 10900);
  assert.equal(shelfPrice(x, 0, "2027-01-04"), 13900);
  assert.equal(shelfPrice(undefined, 6900, "2026-12-23"), 6900);
});
