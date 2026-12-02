import { useState, useRef } from "react";
import { STORE } from "./store.js";
import { BRAND } from "./theme.js";
import { resolveBaseRelativeUrl } from "./baseRelativeUrl.js";

/* 매장 지도 탭 — 손님 지도(STORE GUIDE MAP) 그림 한 장(2026-12-02 사용자 「손님지도로 바꿔야하나 · 도면 뜨는걸」).
 * 도면(FloorPlan)은 매대가 가늘고 글자가 작아 번호를 붙여도 읽히지 않았다. 손님 지도는 매장 사인과 같은 번호가 크게 있고
 * 아래에 「번호 → 카테고리」 찾아보기가 있다. 상품 위치 화면(강조 · 걸어가는 길)은 그대로 도면을 쓴다.
 *
 * 그림 정본은 PS-OS catalog/crew/store-map-<지점>.html(docs/store-map-hanam · store-map-v2 build.py).
 * 지도가 바뀌면 그 html 을 Pretendard · Outfit 으로 그려 public/assets/store-guide-map-<지점>.webp 를 바꾼다(가로 2704). */
const SRC = resolveBaseRelativeUrl(import.meta.env.BASE_URL, `assets/store-guide-map-${STORE}.webp`);
const ZOOMS = [1, 1.6, 2.4, 3.4];

export default function GuideMap({ heading }) {
  const [z, setZ] = useState(0);
  const box = useRef(null);

  /* 확대 · 축소는 보던 자리(상자 가운데)를 붙든 채로 — 늘 왼쪽 위로 튀면 찾던 매대를 놓친다 */
  const zoomTo = (next) => {
    const el = box.current;
    if (!el || next === z) return;
    const k = ZOOMS[next] / ZOOMS[z];
    /* 전체 보기에서 키울 때는 매대가 모인 위쪽으로 — 가운데로 키우면 하남은 매장 밖 빈 곳만 보였다 */
    const cx = el.scrollLeft + el.clientWidth / 2, cy = z === 0 ? el.scrollHeight * 0.3 : el.scrollTop + el.clientHeight / 2;
    setZ(next);
    requestAnimationFrame(() => {
      el.scrollLeft = cx * k - el.clientWidth / 2;
      el.scrollTop = cy * k - el.clientHeight / 2;
    });
  };

  /* FloorPlan 머리글 버튼과 같은 꼴(흰 면 · 테두리 · 모서리 8 · 30 칸) */
  const btn = {
    width: 30, height: 30, borderRadius: 8, border: "1px solid #E2E5E8", padding: 0,
    background: "#FFFFFF", color: "#2D373D", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
  };
  const ico = (d) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
  const off = (on) => ({ ...btn, opacity: on ? 1 : 0.35, cursor: on ? "pointer" : "default" });

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
        {heading && <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: "#2D373D", lineHeight: 1.45 }}>{heading}</p>}
        <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          <button type="button" aria-label="지도 전체 보기" className="kiosk-map-btn" disabled={z === 0} style={off(z > 0)} onClick={() => zoomTo(0)}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9.2 6.8M2.5 13.5l4.3-4.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
          <button type="button" aria-label="지도 축소" className="kiosk-map-btn" disabled={z === 0} style={off(z > 0)} onClick={() => zoomTo(Math.max(0, z - 1))}>{ico(<path d="M5 12h14"/>)}</button>
          <button type="button" aria-label="지도 확대" className="kiosk-map-btn" disabled={z === ZOOMS.length - 1} style={off(z < ZOOMS.length - 1)} onClick={() => zoomTo(Math.min(ZOOMS.length - 1, z + 1))}>{ico(<><path d="M12 5v14"/><path d="M5 12h14"/></>)}</button>
        </div>
      </div>
      <div ref={box} style={{ background: BRAND.surface, border: `1px solid ${BRAND.border}`, borderRadius: 8,
        overflow: "auto", aspectRatio: z === 0 ? "2704 / 1914" : "1 / 1", WebkitOverflowScrolling: "touch" }}>
        <img src={SRC} alt={`파마스퀘어 ${STORE === "hanam" ? "하남점" : "구로점"} 손님 지도 — 매대 번호와 카테고리`}
          draggable={false} onDoubleClick={() => zoomTo(z === ZOOMS.length - 1 ? 0 : z + 1)}
          style={{ display: "block", width: `${ZOOMS[z] * 100}%`, maxWidth: "none", height: "auto", userSelect: "none" }} />
      </div>
    </div>
  );
}
