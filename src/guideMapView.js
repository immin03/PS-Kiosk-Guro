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
