/* 휴대폰으로 넘기는 QR 주소 — 기록 주소(guide.phamasquare.com/q/<키>/<기기 코드>)를 담는다(2026-12-25 사용자 「그 큐알은 또 데이터 체크가 되어야함」).
 * 찍으면 PS-OS 가 한 줄 쌓고(어느 화면 · 어느 지점 · 어느 기기에서 찍었는지) 실제 화면으로 넘긴다. 맨 주소를 담으면 스캔을 셀 수 없다.
 * 키 · 행선지 정본은 ps-os docs/qr-assets/build.py(PHONE_QR). 없는 키는 홈페이지로 가 버리니 키를 더할 때는 PS-OS 를 먼저 올린다 */
const KIND = { home: "home", pamitop: "top", pamibread: "bread", world: "world" };
const TAIL = { guro: "gr", hanam: "hn" };
export function phoneQrUrl(page, store, device = "") {
  const key = `ph-${KIND[page] || KIND.home}-${TAIL[store] || TAIL.guro}`;
  return `https://guide.phamasquare.com/q/${key}${device ? "/" + device : ""}`;
}
