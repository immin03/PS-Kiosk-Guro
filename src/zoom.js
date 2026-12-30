/* 화면 확대(html 의 zoom, App.jsx)를 브라우저가 어떻게 셈하는지 — 매장 셋탑의 옛 웹뷰와 새 크롬(128 이후)이 다르다.
 *
 *              안쪽 창(iframe)       getBoundingClientRect
 *   새 크롬    같이 커진다           화면 자리 그대로(누른 자리와 같은 자)
 *   옛 웹뷰    안 커진다             확대 전 값(누른 자리와 자가 다르다)
 *
 * 새 크롬에서만 보면 멀쩡한데 하남 셋탑(2026-12-29 사진)에서는 이벤트 상세가 가운데 작게 떴다. 이름 · 버전 대신 실제로 재서 가른다.
 * 맥에서 옛 방식 보기: 크롬을 --disable-features=StandardizedBrowserZoom 으로 연다 */
export const rootZoom = () => (typeof document === "undefined" ? 1 : parseFloat(document.documentElement.style.zoom) || 1);

let old = null;
/* 옛 방식이면 확대 배율, 아니면 1 — 안쪽 창을 이만큼 더 키우고, 잰 자리에 이만큼 곱한다 */
export function zoomGap() {
  const z = rootZoom();
  if (z === 1) return 1;
  if (old === null) {
    const d = document.createElement("div");
    d.style.cssText = "position:fixed;left:0;top:0;width:100px;height:1px;visibility:hidden;pointer-events:none";
    document.body.appendChild(d);
    const w = d.getBoundingClientRect().width;
    d.remove();
    if (!w) return 1;
    old = Math.abs(w - 100) < Math.abs(w - 100 * z);
  }
  return old ? z : 1;
}

/* 누른 자리(clientX · clientY)와 같은 자로 잰 상자 */
export function viewRect(el) {
  const r = el.getBoundingClientRect(), k = zoomGap();
  return { left: r.left * k, top: r.top * k, width: r.width * k, height: r.height * k };
}

/* 안쪽 창에 줄 모양 — 옛 방식에서는 1/배율로 놓고 배율만큼 키워 새 크롬과 같은 폭으로 보이게 */
export const frameFix = (k) => (k === 1 ? { width: "100%", height: "100%" }
  : { width: `${100 / k}%`, height: `${100 / k}%`, transform: `scale(${k})`, transformOrigin: "0 0" });
