/* 당겨서 새로고침 — PS-OS(pharmasquare-os.html 맨 아래 · MARV design/pull-refresh.js)와 같은 코드를 키오스크에 맞춘 것
 * (2026-12-02 사용자 「파스에 만든 화면 땡겨서 새로고침 기능 넣음 되잖아」). 매장 기기는 주소창이 없어 껐다 켜야 했다.
 * 맨 위에서 당겼다 놓으면 다시 읽는다. 안쪽 상자가 맨 위가 아닐 때 · 떠 있는 창 · 입력칸 · data-no-ptr 에서는 걸지 않는다.
 * 휙 넘긴 관성 스크롤이 맨 위에 닿은 직후(0.45초) · 손가락 28px 안 · 0.3초 안에 휙 당겼다 놓은 것도 걸지 않는다.
 *
 * 키오스크에서 더한 것
 *   - 켜는 곳: 매장 기기(?did) · 홈 화면 앱 · 짧은 변 600px 이상 화면. 손님 휴대폰은 브라우저가 원래 해 주므로 켜지 않는다
 *   - 거리: 화면 폭에 맞춘 zoom(App.jsx)만큼 길게 당겨야 한다 — 큰 화면에서 손님이 살짝 끌어도 걸리지 않게
 *   - 직접 끄는 판(touch-action:none — 매장 지도 · 게임) 위에서는 걸지 않는다
 *   - 75" 판 안쪽(&inner=1)은 바깥 판째로 새로고침. 다른 사이트 안 미리보기에서는 켜지 않는다
 */
const GO = 80, MAX = 120, DEAD = 28;

export function wantPull({ search = "", device = "", standalone = false, minSide = 0, touch = false, framed = false }) {
  const q = new URLSearchParams(search);
  if (framed && !q.has("inner")) return false;
  if (q.get("ptr") === "1") return true;
  return touch && (standalone || !!device || minSide >= 600);
}

export function installPullRefresh({ device = "" } = {}) {
  const standalone = navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
  const inner = new URLSearchParams(location.search).has("inner");
  if (!wantPull({ search: location.search, device, standalone, minSide: Math.min(screen.width, screen.height),
    touch: "ontouchstart" in window || navigator.maxTouchPoints > 0, framed: window.top !== window.self })) return () => {};
  /* 안드로이드 크롬의 자체 새로고침과 고리가 두 개 뜨지 않게 */
  document.documentElement.style.overscrollBehaviorY = "contain";
  let el = null, ic = null, y0 = 0, x0 = 0, t0 = 0, on = false, pull = false, d = 0, busy = false, last = 0;
  const zoom = () => parseFloat(document.documentElement.style.zoom) || 1;
  const px = (p) => ({ x: p.screenX / zoom(), y: p.screenY / zoom() });
  const ui = () => {
    if (el) return;
    el = document.createElement("div"); el.setAttribute("aria-hidden", "true"); el.setAttribute("data-ptr", "");
    el.style.cssText = "position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:2147483647;width:36px;height:36px;margin-left:-18px;border-radius:50%;background:#FFFFFF;display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0;transform:translateY(-48px);";
    el.innerHTML = '<span style="display:block;width:20px;height:20px;box-sizing:border-box;border-radius:50%;border:2px solid #E2E5E8;border-top-color:#00C8B3;"></span>';
    ic = el.firstChild; document.body.appendChild(el);
    const s = document.createElement("style"); s.textContent = "@keyframes ptr-spin{to{transform:rotate(360deg)}}"; document.head.appendChild(s);
  };
  const top = () => ((document.scrollingElement || document.documentElement).scrollTop || window.scrollY || 0) <= 0;
  const ok = (t) => {
    if (!t || !t.closest) return false;
    if (t.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"],[data-no-ptr]')) return false;
    for (let n = t; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.position === "fixed" || cs.touchAction === "none") return false;
      if (n.scrollTop > 0 && /(auto|scroll)/.test(cs.overflowY)) return false;
    }
    return top();
  };
  const show = (v, anim) => {
    ui(); el.style.transition = anim ? "transform .2s ease,opacity .2s ease" : "none";
    el.style.transform = `translateY(${v - 48}px)`; el.style.opacity = String(Math.min(1, v / GO));
    ic.style.animation = "none"; ic.style.transform = `rotate(${Math.min(1, v / GO) * 360}deg)`; ic.style.transition = anim ? "transform .2s ease" : "none";
  };
  const reset = () => { on = false; pull = false; d = 0; if (el) show(0, true); };
  const onScroll = () => { last = Date.now(); };
  const onStart = (e) => {
    if (busy || e.touches.length !== 1) { if (pull) reset(); on = false; return; }
    if (Date.now() - last < 450 || !ok(e.target)) { on = false; return; }
    const p = px(e.touches[0]); on = true; pull = false; y0 = p.y; x0 = p.x; d = 0;
  };
  const onMove = (e) => {
    if (!on) return;
    if (e.touches.length !== 1) { reset(); return; }
    const p = px(e.touches[0]); let dy = p.y - y0; const dx = p.x - x0;
    if (!pull) {
      if (Math.abs(dx) > Math.abs(dy) || dy < 0) { on = false; return; }
      if (dy < DEAD) return;
      if (!top() || Date.now() - last < 450) { on = false; return; }
      pull = true; y0 = p.y; dy = 0; t0 = Date.now();
    }
    if (e.cancelable) e.preventDefault();
    d = Math.max(0, Math.min(MAX, dy * 0.5)); show(d, false);
  };
  const onEnd = () => {
    if (!on) return;
    const go = pull && d >= GO && Date.now() - t0 >= 300; on = false; pull = false;
    if (!go) { reset(); return; }
    busy = true; show(GO, true); ic.style.transition = "none"; ic.style.transform = "none"; ic.style.animation = "ptr-spin 1s linear infinite";
    setTimeout(() => { (inner ? window.parent : window).location.reload(); }, 180);
  };
  const onCancel = () => { if (!busy) reset(); };
  const L = [["scroll", onScroll, { capture: true, passive: true }], ["touchstart", onStart, { passive: true }], ["touchmove", onMove, { passive: false }],
    ["touchend", onEnd, { passive: true }], ["touchcancel", onCancel, { passive: true }]];
  L.forEach(([k, f, o]) => window.addEventListener(k, f, o));
  return () => { L.forEach(([k, f, o]) => window.removeEventListener(k, f, o)); document.documentElement.style.overscrollBehaviorY = ""; if (el) el.remove(); };
}
