/* 영상은 한 번에 하나만 연다(2026-12-28 셋탑 업체 「플레이어를 2개 이상 쓸 수 없어 일부 영상만 송출」).
 * 매장 셋탑(안드로이드 웹뷰)은 동시에 여는 영상 수에 한도가 있다. 홈 배너 다섯 편 + 롤링 두 편 = 일곱 편이 한꺼번에 열려 있었다.
 *
 * - 멈춤(pause) · 숨김 · src 지우기만으로는 디코더가 풀리지 않는다. src 를 지우고 load() 까지 불러야 놓는다 → releaseVideo
 * - 롤링이 영상을 트는 동안(rollBusy)은 홈 쪽 영상이 모두 비워진다 → watchVideo
 * - 구로 75" 는 키오스크가 안쪽 창(iframe)이라 바깥 롤링의 상태를 메시지로 받고, 늦게 뜬 창은 바깥 값을 바로 읽는다 */

/* 앞 영상이 디코더를 놓을 틈 — 곧바로 다음 것을 열면 잠깐 둘이 겹친다 */
export const GAP_MS = 200;

export function releaseVideo(v) {
  if (!v) return;
  try { v.pause(); } catch (e) {}
  if (!v.getAttribute("src")) return;
  v.removeAttribute("src");
  try { v.load(); } catch (e) {}
}

let busy = false;
const subs = new Set();
const apply = (b) => { if (b === busy) return; busy = b; subs.forEach((f) => f()); };
export const rollBusy = () => busy;

/* 롤링이 부른다 — 이 창과 안쪽 창(75" 판의 키오스크)에 함께 알린다 */
export function setRollBusy(b) {
  if (typeof window !== "undefined") {
    window.__psRollVideo = b;
    document.querySelectorAll("iframe").forEach((f) => { try { f.contentWindow.postMessage({ psRollVideo: b }, window.location.origin); } catch (e) {} });
  }
  apply(b);
}

if (typeof window !== "undefined" && window.parent !== window) {
  try { busy = !!window.parent.__psRollVideo; } catch (e) {}   /* 다른 주소에 끼워 넣은 창이면 못 읽는다 — 그때는 롤링도 없다 */
  window.addEventListener("message", (e) => { if (e.origin === window.location.origin && e.data && typeof e.data.psRollVideo === "boolean") apply(e.data.psRollVideo); });
}

/* 영상 하나를 맡는다 — 롤링이 쉬는 동안만 열고, 롤링이 틀면 비우고, 돌려준 함수를 부르면 비운다 */
export function watchVideo(v, src) {
  let t;
  const sync = () => {
    clearTimeout(t);
    if (busy) { releaseVideo(v); return; }
    t = setTimeout(() => { v.muted = true; v.src = src; const p = v.play(); if (p) p.catch(() => {}); }, GAP_MS);
  };
  subs.add(sync); sync();
  return () => { subs.delete(sync); clearTimeout(t); releaseVideo(v); };
}
