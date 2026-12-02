/* 손님 지도 그림 위 자리와 확대 계산 — 그림 없이도 시험할 수 있게 따로 둔다 */

/* 기기 자리(그림 가로 · 세로의 비율). PS-OS 손님 지도의 data-did 칸 가운데를 잰 값이라 손으로 고치지 않는다 —
   그림을 새로 뽑으면(docs/store-map-hanam HERE=app · docs/store-map-v2 HERE=none) 같이 다시 잰다.
   side 는 「현재 위치」 글자를 놓을 쪽. 43″ 둘은 위아래가 매대라 왼쪽 통로로 */
export const SPOTS = {
  hanam: { "DD-KSK-ENT-V1": { x: 0.1373, y: 0.4929, side: "up" } },
  guro: {
    "DD-DID-ENT-75T-V2": { x: 0.2252, y: 0.5898, side: "up" },
    "DD-DID-PB-50T-V2": { x: 0.2708, y: 0.5898, side: "up" },
    "DD-DID-BEA-43T-V2.1": { x: 0.815, y: 0.6131, side: "left" },
    "DD-DID-BEA-43T-V2.2": { x: 0.7991, y: 0.6201, side: "left" },
  },
};
/* 기기 코드가 없거나 모르는 기기 — 하남은 입구 키오스크. 구로는 기기가 넷이라 어디인지 모르면 찍지 않는다(틀린 현위치가 더 헷갈린다) */
const DEFAULT = { hanam: SPOTS.hanam["DD-KSK-ENT-V1"] };
export const spotOf = (store, did) => (SPOTS[store] || {})[did] || DEFAULT[store] || null;

export const MIN = 1, MAX = 4, STEPS = [1, 1.8, 2.8, 4];
export const clamp = (z) => Math.min(MAX, Math.max(MIN, z));
export const stepIn = (z) => STEPS.find((s) => s > z + 0.01) || MAX;
export const stepOut = (z) => [...STEPS].reverse().find((s) => s < z - 0.01) || MIN;

/* 배율 a → b 로 바꿀 때 화면 (px, py) 아래 있던 그림 자리가 (qx, qy) 로 오게 하는 스크롤 */
export function scrollFor({ left, top, a, b, px, py, qx = px, qy = py }) {
  return { left: Math.max(0, ((left + px) / a) * b - qx), top: Math.max(0, ((top + py) / a) * b - qy) };
}

/* ── 매대 자리와 찾아가는 길(그림 px, 자동 생성 src/stores/<지점>/guideCells.js) ── */
export const IMG = { w: 2704, h: 1914 };
/* 기기에서 매대까지 — 하남은 기기를 몰라도 입구 키오스크, 구로는 엘리베이터 입구("")에서 출발 */
export function routeOf(routes, store, did, code) {
  const from = routes[did] || routes[store === "hanam" ? "DD-KSK-ENT-V1" : ""];
  const r = from && from[code];
  return r ? { pts: r[0], pass: r[1] || [] } : null;
}
/* 여러 칸과 길을 모두 감싼 범위 */
export function boundsOf(cells, pts = []) {
  const xs = cells.flatMap((c) => [c[0], c[0] + c[2]]).concat(pts.filter((_, i) => i % 2 === 0));
  const ys = cells.flatMap((c) => [c[1], c[1] + c[3]]).concat(pts.filter((_, i) => i % 2));
  if (!xs.length) return null;
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
/* 그 범위가 정사각 상자(한 변 side)에 여유 있게 들어가는 배율과 스크롤. 거의 전체면 전체 보기 */
export function fitTo(b, side, max = STEPS[2]) {
  const z = Math.min(max, 0.8 / Math.max(b.w / IMG.w, b.h / IMG.w));
  if (z < 1.25) return { z: MIN, left: 0, top: 0 };
  const k = (z * side) / IMG.w;
  return { z, left: Math.max(0, (b.x + b.w / 2) * k - side / 2), top: Math.max(0, (b.y + b.h / 2) * k - side / 2) };
}
/* 구역 그림 칸에 적힌 범위(「A–E」 「1–9」 「A7–A36」 「음료」)의 매대 코드 — 같은 구역이 여러 칸이면 누른 칸만 */
export function codesIn(range, codes) {
  if (range === "행사") return codes.filter((c) => /^(EVT|이벤트존)/.test(c));
  const [a, b = a] = String(range || "").split("–"), P = /^([A-Z]*)(\d*)/;
  const [, la, na] = P.exec(a), [, lb, nb] = P.exec(b);
  if (!la && !na) return codes.filter((c) => c === range);
  return codes.filter((c) => {
    const [all, l, n] = P.exec(c);
    if (!all || /엔드|EVT/.test(c)) return false;
    return na ? l === la && +n >= +na && +n <= +nb : l.length === 1 && l >= la && l <= lb;
  });
}
/* 누른 자리(그림 px)의 매대 */
export const cellAt = (cells, x, y) => (Object.entries(cells).find(([, c]) => x >= c[0] && x <= c[0] + c[2] && y >= c[1] && y <= c[1] + c[3]) || [])[0] || null;

/* 손님에게 보이는 매대 번호 — 하남 섬 매대(A ~ K)는 원장 코드 1 · 2 가 매장 사인과 지도의 1, 3 · 4 가 2(C3 → C2, PS-OS racks.json no 의 앞부분).
   하남 벽면은 사인도 숫자만이라 코드 그대로(2026-12-02 사용자 「6처럼 숫자만」), 구로도 코드 그대로. 지도 강조 · 자료 키는 계속 원장 코드 */
export const rackNoOf = (store, code) => {
  const m = store === "hanam" && /^([A-K])([1-4])$/.exec(String(code || ""));
  return m ? m[1] + Math.ceil(+m[2] / 2) : code;
};
