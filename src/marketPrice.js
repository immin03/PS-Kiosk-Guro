/* 기획전 값 — 「평소보다 얼마 · 몇 %」(2026-12-23 사용자). 평소 매장 판매가보다 실제로 쌀 때만 값을 낸다.
   평소가를 모르거나 행사가와 같으면 null — 정가 할인율을 「평소보다」 로 읽히게 하지 않는다 */
export function usualCut(price, usual) {
  const p = Number(price), u = Number(usual);
  if (!(p > 0) || !(u > p)) return null;
  const pct = Math.round((u - p) / u * 100);
  return { price: p, usual: u, cut: u - p, pct };
}
/* 진행 중 기획전에서 바코드로 찾기 */
export function marketCut(market, bc) {
  const v = market && market.by && market.by[String(bc)];
  return v ? usualCut(v[0], v[1]) : null;
}
/* 할인 표시가 없는 상품의 판매가 — 구매 가이드 상품 자료 x 의 s: [행사가, 정가, 시작, 끝, 이름]. 기간 안이면 행사가(평소가와 같아도 실제 받는 값) */
export function shelfPrice(x, fallback, today) {
  const s = x && x.s;
  if (s && Number(s[0]) > 0 && today >= s[2] && today <= s[3]) return Number(s[0]);
  return Number((x && x.p) || fallback) || 0;
}
