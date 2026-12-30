/* 휴대폰의 뒤로 가기 — 키오스크는 화면을 주소 없이 바꿔서, 홍보물 QR 로 들어온 손님이 이벤트를 열고 뒤로를 누르면 홈이 아니라 사이트 밖으로 나갔다(2026-12-30).
 * 화면이 깊어질 때마다 방문 기록을 한 칸 쌓고(주소는 그대로), 뒤로가 오면 머리 줄 ← 와 같은 자리로 되돌린다.
 *   level 지금 깊이(홈 0) · 기록 칸의 state.psLevel 과 늘 맞춘다
 * 이벤트 페이지(iframe) 안에서 옮긴 것은 브라우저가 먼저 한 장씩 되돌리고, 첫 장까지 오면 여기로 온다.
 * 매장 기기(did)와 다른 화면에 끼운 것에는 걸지 않는다 — 하루 종일 켜 두는 기기에 기록을 쌓지 않는다 */
export function wantsBackGuard({ device = "", search = "", framed = false } = {}) {
  const q = new URLSearchParams(search);
  return !device && !framed && !["did", "inner", "roll"].some((k) => q.has(k));
}

export function createBackGuard({ win, onBack }) {
  const h = win.history;
  let level = 0, moving = null;   /* moving — 화면 안 버튼으로 얕아져서 우리가 기록을 되돌리는 중 */
  const have = () => { const v = h.state && h.state.psLevel; return Number.isInteger(v) ? v : null; };
  const settle = () => { win.clearTimeout(moving); moving = null; };
  const align = () => {
    if (moving !== null) return;
    if (have() === null) h.replaceState({ ...(h.state || {}), psLevel: 0 }, "");
    for (let n = have(); n < level; n += 1) h.pushState({ psLevel: n + 1 }, "");
    const extra = have() - level;
    /* 안쪽 창의 기록에 걸려 바깥 칸이 안 바뀌면 popstate 가 오지 않는다 — 기다리지 않고 푼다. 남은 칸은 다음 화면이 그대로 쓴다 */
    if (extra > 0) { moving = win.setTimeout(() => { moving = null; }, 800); h.go(-extra); }
  };
  const onPop = () => {
    const mine = moving !== null; settle();
    const n = have();
    if (n === null) return;
    if (!mine && n < level) { const by = level - n; level = n; onBack(by); return; }
    align();
  };
  win.addEventListener("popstate", onPop);
  try { h.scrollRestoration = "manual"; } catch (e) {}
  return {
    set(n) { level = n; align(); },
    stop() { settle(); win.removeEventListener("popstate", onPop); },
  };
}
