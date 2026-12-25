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
/* 매대 상세 카드의 값(2026-12-25 사용자 「이벤트 진행 중에는 항시 행사가 기준, 끝나면 포스 기준」)
   1 진행 중 기획전 상품이면 행사가(market.now — 기간이 지나면 market 이 null 이 되어 저절로 빠진다)
   2 구매 가이드 상품 자료 x 의 s: [행사가, 정가, 시작, 끝, 이름] 기간 안 할인가
   3 POS 에서 실제로 받는 값(pos: 바코드 → 값, PS-OS tools/pos-price.mjs)
   4 등록가 — POS 결제 기록이 모자란 상품만 */
export function shelfPrice({ bc, x, pos, market, fallback, today }) {
  const now = market && market.now && Number(market.now[String(bc)]);
  if (now > 0) return now;
  const s = x && x.s;
  if (s && Number(s[0]) > 0 && Number(s[0]) < Number(s[1]) && today >= s[2] && today <= s[3]) return Number(s[0]);
  return Number((pos && pos[String(bc)]) || (x && x.p) || fallback) || 0;
}
