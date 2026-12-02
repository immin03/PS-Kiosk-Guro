import { useState, useRef, useLayoutEffect, useEffect } from "react";
import { STORE } from "./store.js";
import { BRAND } from "./theme.js";
import { t } from "./i18n.js";
import { resolveBaseRelativeUrl } from "./baseRelativeUrl.js";
import { spotOf, clamp, stepIn, stepOut, scrollFor, MIN, MAX } from "./guideMapView.js";

/* 매장 지도 탭 — 손님 지도(STORE GUIDE MAP) 그림 한 장(2026-12-02 사용자 「손님지도로 바꿔야하나 · 도면 뜨는걸」).
 * 도면(FloorPlan)은 매대가 가늘고 글자가 작아 번호를 붙여도 읽히지 않았다. 손님 지도는 매장 사인과 같은 번호가 크게 있고
 * 아래에 「번호 → 카테고리」 찾아보기가 있다. 상품 위치 화면(강조 · 걸어가는 길)은 그대로 도면을 쓴다.
 *
 * 그림 정본은 PS-OS catalog/crew/store-map-<지점>.html(docs/store-map-hanam · store-map-v2 build.py). 현위치는 그림에 박지 않고
 * 여기서 기기 자리(?did)에 크게 얹는다 — 확대해도 크기가 그대로고, 구로는 기기마다 자리가 다르다(2026-12-02 사용자 「현위치 더 크게 떠야 해」).
 * 확대: 한 번 누르면 그 자리로, 두 손가락으로 벌리고 오므리기, + − 버튼, 두 번 누르면 전체(같은 날 「확대 기능은?」) */
const SRC = resolveBaseRelativeUrl(import.meta.env.BASE_URL, `assets/store-guide-map-${STORE}.webp`);
/* 현재 위치 — 지도의 「엘리베이터 입구」 와 같은 청록 점과 옅은 원, 흰 테를 두른 글자(2026-12-03 시안 C). 빨간 점 · 알약은 지도와 따로 놀았다 */
const HERE = BRAND.secondary;
const disc = (d, o) => ({ position: "absolute", width: d, height: d, borderRadius: "50%", background: HERE, opacity: o, transform: "translate(-50%,-50%)" });

export default function GuideMap({ heading, lang = "ko", did = "" }) {
  const [z, setZ] = useState(MIN);
  const box = useRef(null), zr = useRef(MIN), want = useRef(null);
  const spot = spotOf(STORE, did);

  /* 새 배율로 그린 직후(화면에 나오기 전)에 스크롤을 맞춘다 — 늦게 맞추면 그림이 한 번 튄다 */
  useLayoutEffect(() => {
    const el = box.current, w = want.current;
    if (el && w) { el.scrollLeft = w.left; el.scrollTop = w.top; want.current = null; }
  }, [z]);
  const zoomAt = (next, p, q) => {
    const el = box.current, a = zr.current, b = clamp(next);
    if (!el || Math.abs(a - b) < 0.001) return;
    want.current = scrollFor({ left: el.scrollLeft, top: el.scrollTop, a, b, px: p.x, py: p.y, qx: (q || p).x, qy: (q || p).y });
    zr.current = b; setZ(b);
  };
  const mid = () => ({ x: box.current.clientWidth / 2, y: box.current.clientHeight / 2 });
  /* 버튼 — 전체 보기에서 키울 때는 매대가 모인 위쪽으로(가운데로 키우면 하남은 매장 밖 빈 곳만 보였다) */
  const zoomIn = () => { const el = box.current; zoomAt(stepIn(zr.current), zr.current === MIN ? { x: el.clientWidth / 2, y: el.clientHeight * 0.3 } : mid(), mid()); };
  const zoomOut = () => zoomAt(stepOut(zr.current), mid());
  const whole = () => zoomAt(MIN, { x: 0, y: 0 });

  /* 두 손가락 · 한 번 누르기 — preventDefault 가 필요해 직접 단다 */
  useEffect(() => {
    const el = box.current; let pinch = null, tap = null, lastTap = 0, moved = false;
    /* 화면 전체 zoom(App.jsx) · 75" 판 축소 안에서도 맞게, 상자의 실제 크기와 안쪽 크기의 비로 바꾼다 */
    const at = (x, y) => { const r = el.getBoundingClientRect(); const k = r.width / el.offsetWidth || 1; return { x: (x - r.left) / k, y: (y - r.top) / k }; };
    const two = (e) => { const [a, b] = e.touches; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), m: at((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2) }; };
    const start = (e) => {
      if (e.touches.length === 2) { const p = two(e); pinch = { d: p.d, z: zr.current, m: p.m }; tap = null; moved = true; e.preventDefault(); }
      else if (e.touches.length === 1) { tap = { x: e.touches[0].clientX, y: e.touches[0].clientY }; moved = false; }
    };
    const move = (e) => {
      if (pinch && e.touches.length === 2) { e.preventDefault(); const p = two(e); zoomAt(pinch.z * (p.d / pinch.d), pinch.m, p.m); pinch.m = p.m; }
      else if (tap && Math.hypot(e.touches[0].clientX - tap.x, e.touches[0].clientY - tap.y) > 12) moved = true;
    };
    const end = (e) => { if (e.touches.length < 2) pinch = null; };
    const click = (e) => {
      if (moved) { moved = false; return; }
      const p = at(e.clientX, e.clientY), now = Date.now();
      if (now - lastTap < 350 && zr.current > MIN) { lastTap = 0; zoomAt(MIN, { x: 0, y: 0 }); return; }
      lastTap = now;
      if (zr.current === MIN) { zoomAt(2.8, p, mid()); lastTap = 0; }
    };
    const wheel = (e) => { if (!e.ctrlKey) return; e.preventDefault(); zoomAt(zr.current * Math.exp(-e.deltaY / 200), at(e.clientX, e.clientY)); };
    el.addEventListener("touchstart", start, { passive: false }); el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end); el.addEventListener("touchcancel", end); el.addEventListener("click", click); el.addEventListener("wheel", wheel, { passive: false });
    return () => { el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move); el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end); el.removeEventListener("click", click); el.removeEventListener("wheel", wheel); };
  }, []);

  /* FloorPlan 머리글 버튼과 같은 꼴(흰 면 · 테두리 · 모서리 8 · 30 칸) */
  const btn = {
    width: 30, height: 30, borderRadius: 8, border: "1px solid #E2E5E8", padding: 0,
    background: "#FFFFFF", color: "#2D373D", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
  };
  const ico = (d) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
  const off = (on) => ({ ...btn, opacity: on ? 1 : 0.35, cursor: on ? "pointer" : "default" });
  const big = z > MIN;

  return (
    <div>
      <style>{"@keyframes gm-here{0%,100%{transform:translate(-50%,-50%) scale(.82)}50%{transform:translate(-50%,-50%) scale(1)}} @media (prefers-reduced-motion:reduce){[data-here] span{animation:none!important}}"}</style>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
        {heading && <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: "#2D373D", lineHeight: 1.45 }}>{heading}</p>}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
          {!big && <span style={{ marginRight: 4, fontSize: 12, color: "#98A2AE", whiteSpace: "nowrap" }}>{t(lang, "mapTapZoom")}</span>}
          <button type="button" aria-label="지도 전체 보기" className="kiosk-map-btn" disabled={!big} style={off(big)} onClick={whole}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9.2 6.8M2.5 13.5l4.3-4.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
          <button type="button" aria-label="지도 축소" className="kiosk-map-btn" disabled={!big} style={off(big)} onClick={zoomOut}>{ico(<path d="M5 12h14"/>)}</button>
          <button type="button" aria-label="지도 확대" className="kiosk-map-btn" disabled={z >= MAX} style={off(z < MAX)} onClick={zoomIn}>{ico(<><path d="M12 5v14"/><path d="M5 12h14"/></>)}</button>
        </div>
      </div>
      <div>
        {/* data-no-ptr — 키운 지도를 아래로 끌 때 당겨서 새로고침이 걸리지 않게 */}
        <div ref={box} data-no-ptr={big ? "" : undefined} style={{ background: BRAND.surface, border: `1px solid ${BRAND.border}`, borderRadius: 8,
          overflow: big ? "auto" : "hidden", aspectRatio: big ? "1 / 1" : "2704 / 1914", touchAction: big ? "pan-x pan-y" : "pan-y", overscrollBehavior: big ? "contain" : "auto", scrollbarWidth: "none" }}>
          <div style={{ position: "relative", width: `${z * 100}%` }}>
            <img src={SRC} alt={`파마스퀘어 ${STORE === "hanam" ? "하남점" : "구로점"} 손님 지도 — 매대 번호와 카테고리`}
              draggable={false} style={{ display: "block", width: "100%", height: "auto", aspectRatio: "2704 / 1914", userSelect: "none" }} />
            {spot && (
              <div data-here="" style={{ position: "absolute", left: `${spot.x * 100}%`, top: `${spot.y * 100}%`, pointerEvents: "none" }}>
                <span aria-hidden="true" style={{ ...disc(64, 0.1), animation: "gm-here 2.8s ease-in-out infinite" }} />
                <span aria-hidden="true" style={disc(40, 0.14)} />
                <span aria-hidden="true" style={{ ...disc(19, 1), boxSizing: "border-box", border: "3.5px solid #FFFFFF", boxShadow: "0 1px 3px rgba(45,55,61,.3)" }} />
                <span style={{ position: "absolute", whiteSpace: "nowrap", color: HERE, fontSize: 14, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1, WebkitTextStroke: "4px #FFFFFF", paintOrder: "stroke",
                  ...(spot.side === "left" ? { right: 18, top: 0, transform: "translateY(-50%)" } : { left: 0, bottom: 18, transform: "translateX(-50%)" }) }}>{t(lang, "youAreHere")}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
