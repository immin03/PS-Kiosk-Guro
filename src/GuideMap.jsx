import { useState, useRef, useLayoutEffect, useEffect } from "react";
import { STORE } from "./store.js";
import { BRAND } from "./theme.js";
import { t } from "./i18n.js";
import { resolveBaseRelativeUrl } from "./baseRelativeUrl.js";
import { spotOf, clamp, stepIn, stepOut, scrollFor, boundsOf, fitTo, cellAt, IMG, MIN, MAX } from "./guideMapView.js";
import { CELLS, routeTo } from "./guideCells.js";

/* 매장 지도 — 손님 지도(STORE GUIDE MAP) 그림 한 장(2026-12-02 사용자 「손님지도로 바꿔야하나 · 도면 뜨는걸」).
 * 도면(FloorPlan)은 매대가 가늘고 글자가 작아 번호를 붙여도 읽히지 않았다. 손님 지도는 매장 사인과 같은 번호가 크게 있고
 * 아래에 「번호 → 카테고리」 찾아보기가 있다. 홈(구역 그림을 키웠을 때) · 카테고리의 매장 내 위치 · 상품 찾아가는 길도 모두 이 지도다(2026-12-02 사용자 「이거도 다르고」).
 *   rack 그 매대를 테두리로 짚고 거기로 키운다 · path 현재 위치에서 걸어가는 길 · area 그 매대들이 보이게 키워서 시작 · onWhole 전체 보기로 돌아갈 때(홈은 구역 그림으로) · onRack 키운 지도에서 매대를 눌렀을 때
 *
 * 그림 정본은 PS-OS catalog/crew/store-map-<지점>.html(docs/store-map-hanam · store-map-v2 build.py). 현위치는 그림에 박지 않고
 * 여기서 기기 자리(?did)에 크게 얹는다 — 확대해도 크기가 그대로고, 구로는 기기마다 자리가 다르다(2026-12-02 사용자 「현위치 더 크게 떠야 해」).
 * 확대: 한 번 누르면 그 자리로, 두 손가락으로 벌리고 오므리기, 손가락 · 마우스로 끌기, + − 버튼, 두 번 누르면 전체(같은 날 「확대 기능은?」) */
const SRC = resolveBaseRelativeUrl(import.meta.env.BASE_URL, `assets/store-guide-map-${STORE}.webp`);
/* 현재 위치 — 지도의 「엘리베이터 입구」 와 같은 청록 점과 옅은 원, 흰 테를 두른 글자(2026-12-03 시안 C). 빨간 점 · 알약은 지도와 따로 놀았다 */
const HERE = BRAND.secondary;
const disc = (d, o) => ({ position: "absolute", width: d, height: d, borderRadius: "50%", background: HERE, opacity: o, transform: "translate(-50%,-50%)" });

/* 길 점(평평한 [x,y,x,y…])의 꺾인 자리만 둥글린 경로 — 직각 꺾임이 날카로워 보이던 것을 한 가닥 선으로(2026-12-03 사용자 「라인 세련되게」) */
function roundedRoute(flat, r) {
  const p = [];
  for (let i = 0; i + 1 < flat.length; i += 2) p.push([flat[i], flat[i + 1]]);
  if (p.length < 3) return p.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 1; i < p.length - 1; i += 1) {
    const [px, py] = p[i - 1], [x, y] = p[i], [nx, ny] = p[i + 1];
    const d1 = Math.hypot(x - px, y - py), d2 = Math.hypot(nx - x, ny - y);
    const rr = Math.min(r, d1 / 2, d2 / 2);
    const ax = x + ((px - x) * rr) / d1, ay = y + ((py - y) * rr) / d1;
    const bx = x + ((nx - x) * rr) / d2, by = y + ((ny - y) * rr) / d2;
    d += ` L${ax},${ay} Q${x},${y} ${bx},${by}`;
  }
  const last = p[p.length - 1];
  return `${d} L${last[0]},${last[1]}`;
}

export default function GuideMap({ heading, lang = "ko", did = "", rack, path = false, area, onWhole, onRack }) {
  const [z, setZ] = useState(MIN);
  const box = useRef(null), zr = useRef(MIN), want = useRef(null);
  const spot = spotOf(STORE, did);
  const cell = rack ? CELLS[rack] : null;
  const way = path && cell ? routeTo(did, rack) : null;
  const cb = useRef({}); cb.current = { onWhole, onRack };
  /* 보기 조작(전체 · 확대 · 축소)은 점 세 개 메뉴 하나로 — 버튼 셋이 나란히 있으면 제목 줄이 무거웠다 */
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [menuOpen]);

  /* 새 배율로 그린 직후(화면에 나오기 전)에 스크롤을 맞춘다 — 늦게 맞추면 그림이 한 번 튄다 */
  useLayoutEffect(() => {
    const el = box.current, w = want.current;
    if (el && w) { el.scrollLeft = w.left; el.scrollTop = w.top; want.current = null; }
  });
  /* 처음 자리 — 짚을 매대(길이 있으면 길까지)나 고른 구역이 상자에 들어오게 */
  const areaKey = area ? area.join(" ") : "";
  useLayoutEffect(() => {
    const el = box.current, list = cell ? [cell] : (area || []).map((c) => CELLS[c]).filter(Boolean);
    if (!el || (!cell && !area)) return;
    const b = boundsOf(list, way ? way.pts : []) || { x: 0, y: IMG.h * 0.12, w: IMG.w * 0.4, h: IMG.h * 0.45 };
    const f = fitTo(b, el.clientWidth);
    zr.current = f.z; want.current = f; setZ(f.z);
    if (f.z === z) { el.scrollLeft = f.left; el.scrollTop = f.top; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rack, path, did, areaKey]);
  const zoomAt = (next, p, q) => {
    const el = box.current, a = zr.current, b = clamp(next);
    if (!el || Math.abs(a - b) < 0.001) return;
    want.current = scrollFor({ left: el.scrollLeft, top: el.scrollTop, a, b, px: p.x, py: p.y, qx: (q || p).x, qy: (q || p).y });
    zr.current = b; setZ(b);
    if (b === MIN && cb.current.onWhole) cb.current.onWhole();
  };
  const mid = () => ({ x: box.current.clientWidth / 2, y: box.current.clientHeight / 2 });
  /* 버튼 — 전체 보기에서 키울 때는 매대가 모인 위쪽으로(가운데로 키우면 하남은 매장 밖 빈 곳만 보였다) */
  const zoomIn = () => {
    const el = box.current;
    /* 짚은 매대가 있으면 그 매대가 가운데로 */
    if (zr.current === MIN && cell) { const f = fitTo(boundsOf([cell]), el.clientWidth); zr.current = f.z; want.current = f; setZ(f.z); return; }
    zoomAt(stepIn(zr.current), zr.current === MIN ? { x: el.clientWidth / 2, y: el.clientHeight * 0.3 } : mid(), mid()); };
  const zoomOut = () => zoomAt(stepOut(zr.current), mid());
  /* 넓은 구역이라 처음부터 전체로 열렸으면(홈) 줄이기 · 전체 보기가 곧바로 구역 그림으로 */
  const whole = () => { if (zr.current === MIN) { if (onWhole) onWhole(); } else zoomAt(MIN, { x: 0, y: 0 }); };

  /* 두 손가락 · 한 번 누르기 — preventDefault 가 필요해 직접 단다 */
  useEffect(() => {
    const el = box.current; let pinch = null, tap = null, lastTap = 0, moved = false, drag = null, pick = 0;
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
      clearTimeout(pick);
      if (now - lastTap < 350 && zr.current > MIN) { lastTap = 0; zoomAt(MIN, { x: 0, y: 0 }); return; }
      lastTap = now;
      if (zr.current === MIN) { zoomAt(2.8, p, mid()); lastTap = 0; return; }
      /* 키운 지도에서 매대 누르기 — 두 번 누르기(전체)인지 잠깐 기다린다 */
      const code = cb.current.onRack && cellAt(CELLS, ((el.scrollLeft + p.x) / (el.clientWidth * zr.current)) * IMG.w, ((el.scrollTop + p.y) / (el.clientWidth * zr.current)) * IMG.w);
      if (code) pick = setTimeout(() => cb.current.onRack(code), 360);
    };
    /* 마우스로 끌기 — 손가락은 브라우저 스크롤이 맡는다. 버튼을 상자 밖에서 떼도 끝나게 창에 단다 */
    const drop = () => { drag = null; el.style.cursor = ""; window.removeEventListener("mousemove", pull); window.removeEventListener("mouseup", drop); };
    const pull = (e) => {
      if (!drag) return;
      if (!(e.buttons & 1)) { drop(); return; }
      const p = at(e.clientX, e.clientY);
      if (!moved && Math.hypot(p.x - drag.x, p.y - drag.y) < 4) return;
      moved = true; el.style.cursor = "grabbing"; el.scrollLeft = drag.l - (p.x - drag.x); el.scrollTop = drag.t - (p.y - drag.y);
    };
    const press = (e) => {
      if (e.button !== 0) return;
      moved = false;
      if (zr.current === MIN) return;
      e.preventDefault(); const p = at(e.clientX, e.clientY); drag = { x: p.x, y: p.y, l: el.scrollLeft, t: el.scrollTop };
      window.addEventListener("mousemove", pull); window.addEventListener("mouseup", drop);
    };
    const wheel = (e) => { if (!e.ctrlKey) return; e.preventDefault(); zoomAt(zr.current * Math.exp(-e.deltaY / 200), at(e.clientX, e.clientY)); };
    el.addEventListener("touchstart", start, { passive: false }); el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end); el.addEventListener("touchcancel", end); el.addEventListener("click", click); el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("mousedown", press);
    return () => { clearTimeout(pick); drop(); el.removeEventListener("mousedown", press); el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move); el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end); el.removeEventListener("click", click); el.removeEventListener("wheel", wheel); };
  }, []);

  /* FloorPlan 머리글 버튼과 같은 꼴(흰 면 · 테두리 · 모서리 8 · 30 칸) */
  const btn = {
    width: 30, height: 30, borderRadius: 8, border: "1px solid #E2E5E8", padding: 0,
    background: "#FFFFFF", color: "#2D373D", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
  };
  const big = z > MIN;

  return (
    <div>
      <style>{"@keyframes gm-here{0%,100%{transform:translate(-50%,-50%) scale(.82)}50%{transform:translate(-50%,-50%) scale(1)}} @media (prefers-reduced-motion:reduce){[data-here] span{animation:none!important}}"}</style>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
        {heading && <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: "#2D373D", lineHeight: 1.45 }}>{heading}</p>}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
          {!big && <span style={{ marginRight: 4, fontSize: 12, color: "#98A2AE", whiteSpace: "nowrap" }}>{t(lang, "mapTapZoom")}</span>}
          <div ref={menuRef} style={{ position: "relative" }}>
            <button type="button" aria-label="지도 메뉴" aria-haspopup="menu" aria-expanded={menuOpen} className="kiosk-map-btn" style={btn} onClick={() => setMenuOpen((o) => !o)}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3" cy="8" r="1.4"/><circle cx="8" cy="8" r="1.4"/><circle cx="13" cy="8" r="1.4"/></svg>
            </button>
            {menuOpen && (
              <div role="menu" style={{ position: "absolute", right: 0, top: 36, zIndex: 5, minWidth: 136, padding: 4, background: "#FFFFFF", border: "1px solid #E2E5E8", borderRadius: 8 }}>
                {[
                  { l: "전체 보기", on: big || onWhole, run: whole },
                  { l: "확대", on: z < MAX, run: zoomIn },
                  { l: "축소", on: big || onWhole, run: () => (big ? zoomOut() : whole()) },
                ].map((it) => (
                  <button key={it.l} role="menuitem" type="button" disabled={!it.on}
                    onClick={() => { it.run(); setMenuOpen(false); }}
                    style={{ display: "block", width: "100%", height: 40, padding: "0 12px", textAlign: "left", background: "transparent", border: 0, borderRadius: 6,
                      fontSize: 15, color: "#2D373D", fontFamily: "inherit", opacity: it.on ? 1 : 0.35, cursor: it.on ? "pointer" : "default" }}>
                    {it.l}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <div>
        {/* data-no-ptr — 키운 지도를 아래로 끌 때 당겨서 새로고침이 걸리지 않게 */}
        <div ref={box} data-no-ptr={big ? "" : undefined} style={{ background: BRAND.surface, border: `1px solid ${BRAND.border}`, borderRadius: 8,
          overflow: big ? "auto" : "hidden", cursor: big ? "grab" : "zoom-in", aspectRatio: big ? "1 / 1" : "2704 / 1914", touchAction: big ? "pan-x pan-y" : "pan-y", overscrollBehavior: big ? "contain" : "auto", scrollbarWidth: "none" }}>
          <div style={{ position: "relative", width: `${z * 100}%` }}>
            <img src={SRC} alt={`파마스퀘어 ${STORE === "hanam" ? "하남점" : "구로점"} 손님 지도 — 매대 번호와 카테고리`}
              draggable={false} style={{ display: "block", width: "100%", height: "auto", aspectRatio: "2704 / 1914", userSelect: "none" }} />
            {(cell || way) && (
              <svg viewBox={`0 0 ${IMG.w} ${IMG.h}`} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
                {way && <path d={roundedRoute(way.pts, 60)} fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" opacity="0.95" vectorEffect="non-scaling-stroke" />}
                {way && <path d={roundedRoute(way.pts, 60)} fill="none" stroke={HERE} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
                {cell && <rect data-target={rack} x={cell[0] - 3} y={cell[1] - 3} width={cell[2] + 6} height={cell[3] + 6} rx="6" fill="none" stroke={HERE} strokeWidth="3.5" vectorEffect="non-scaling-stroke" />}
              </svg>
            )}
            {/* 기기를 모르는 구로 — 출발하는 입구에 점만(「현재 위치」 글자는 붙이지 않는다) */}
            {way && !spot && <div style={{ position: "absolute", left: `${(way.pts[0] / IMG.w) * 100}%`, top: `${(way.pts[1] / IMG.h) * 100}%`, pointerEvents: "none" }}><span aria-hidden="true" style={{ ...disc(19, 1), boxSizing: "border-box", border: "3.5px solid #FFFFFF", boxShadow: "0 1px 3px rgba(45,55,61,.3)" }} /></div>}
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
