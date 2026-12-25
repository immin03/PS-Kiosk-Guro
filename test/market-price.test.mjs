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
test("행사 중에는 행사가, 끝나면 POS 판매가, 기록이 없으면 등록가", () => {
  const bc = "8809097853788", x = { p: 26900, s: [14900, 26900, "2026-12-11", "2027-01-03", "윈터 마켓"] }, pos = { [bc]: 19700 };
  const market = { now: { [bc]: 14900 } };
  assert.equal(shelfPrice({ bc, x, pos, market, today: "2027-01-03" }), 14900);
  assert.equal(shelfPrice({ bc, x, pos, market: undefined, today: "2027-01-03" }), 14900);
  assert.equal(shelfPrice({ bc, x, pos, market: undefined, today: "2027-01-04" }), 19700);
  assert.equal(shelfPrice({ bc, x, pos: {}, market: undefined, today: "2027-01-04" }), 26900);
  assert.equal(shelfPrice({ bc: "1", x: undefined, pos, fallback: 6900, today: "2026-12-25" }), 6900);
});
test("할인 없는 행사 상품은 정가가 아니라 실제 받는 값", () => {
  const x = { p: 20000, s: [20000, 20000, "2026-12-11", "2027-01-03", "윈터 마켓"] };
  assert.equal(shelfPrice({ bc: "2", x, pos: { 2: 15000 }, today: "2026-12-25" }), 15000);
});
