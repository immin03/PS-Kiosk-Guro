import { TAP_SEL, tapName, pageId } from "./usage.js";
/* 터치 히트맵(2026-12-18) — PS-OS 고객 화면 미리보기 안에서만 켭니다.
   PS-OS 가 「누른 링크」 횟수({ 페이지: { 버튼 이름: 횟수 } })를 보내 주면, 지금 화면에 있는 버튼을 이름으로 찾아 그 자리를 칠합니다.
   좌표가 아니라 이름으로 짝을 맞추므로 화면 배치가 바뀌어도 늘 지금 화면 위에 그려집니다.
   지금 화면에서 찾은 이름은 PS-OS 로 돌려보내(psHeatSeen) 「지금 화면에 없는 버튼」 을 가를 수 있게 합니다.
   손님 기기(미리보기 밖)에서는 아무것도 하지 않습니다. */

export const PSOS_ORIGIN = /^https:\/\/(os\.phamasquare\.com|[a-z0-9-]*\.?psos\.pages\.dev|ps-os[a-z0-9-]*\.vercel\.app)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

/* 횟수 → 칠할 값. 가장 많이 눌린 버튼이 1 */
export function heatCells(rects, counts, total) {
  const max = Math.max(1, ...rects.map((r) => counts[r.name] || 0));
  return rects.filter((r) => counts[r.name] > 0).map((r) => {
    const n = counts[r.name];
    return { ...r, n, k: n / max, pct: total ? Math.round((n / total) * 1000) / 10 : 0 };
  });
}

/* 빨강에 가까울수록 많이 눌림 — 파랑(적음) → 노랑 → 빨강 */
export function heatColor(k) {
  const h = Math.round(220 - 220 * Math.min(1, Math.max(0, k)));
  return `hsla(${h}, 90%, 52%, ${0.16 + 0.28 * k})`;
}

/* 숫자표 자리 잡기 — 붙어 있는 작은 버튼(KO · EN · 中)끼리 표가 겹치지 않게.
   많이 눌린 것부터 위 → 아래 → 안쪽 순으로 빈자리를 찾고, 자리가 없으면 횟수만 줄여 보이고 그래도 겹치면 숨긴다(색은 남음) */
export function overlaps(a, b) { return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }
function placeTags(cells, vw, vh) {
  const taken = [];
  const spots = ["left:50%;transform:translateX(-50%);top:-20px;", "left:50%;transform:translateX(-50%);bottom:-20px;", "left:50%;top:50%;transform:translate(-50%,-50%);"];
  const base = "position:absolute;padding:2px 6px;border-radius:6px;background:rgba(17,24,28,.82);color:#fff;font:600 12px/16px system-ui,sans-serif;white-space:nowrap;";
  cells.slice().sort((a, b) => b.n - a.n).forEach((c) => {
    const t = c.tag, texts = [t.textContent, String(c.n)];
    for (const txt of texts) {
      t.textContent = txt;
      for (const sp of spots) {
        t.style.cssText = base + sp + "display:block;";
        const r = t.getBoundingClientRect(), box = { left: r.left - 2, right: r.right + 2, top: r.top - 2, bottom: r.bottom + 2 };
        if (r.left < 0 || r.top < 0 || r.right > vw || r.bottom > vh || taken.some((o) => overlaps(o, box))) continue;
        taken.push(box);
        return;
      }
    }
    t.style.display = "none";
  });
}

export function installHeat({ getPage, preview }) {
  if (!preview || typeof window === "undefined") return () => {};
  let data = null, layer = null, raf = 0, seenKey = "";
  const parentOrigin = { v: "" };

  const clear = () => { if (layer) { layer.remove(); layer = null; } };
  const draw = () => {
    raf = 0;
    if (!data) { clear(); return; }
    const page = pageId(getPage());
    const counts = (data.counts && data.counts[page]) || {};
    const total = Object.values(counts).reduce((t, n) => t + n, 0);
    const vw = window.innerWidth, vh = window.innerHeight;
    /* 화면 폭에 맞춘 zoom(App.jsx) — 버튼 자리는 확대된 값으로 오고 칠할 층에도 같은 확대가 걸리므로 한 번 나눈다(SiteFrame 과 같은 셈) */
    const z = parseFloat(document.documentElement.style.zoom) || 1;
    const rects = [], names = new Set();
    document.querySelectorAll(TAP_SEL).forEach((el) => {
      if (layer && layer.contains(el)) return;
      const b = el.getBoundingClientRect();
      if (b.width < 4 || b.height < 4 || b.bottom < 0 || b.right < 0 || b.top > vh || b.left > vw) return;
      const name = tapName(el);
      if (!name) return;
      names.add(name);
      rects.push({ name, x: b.left / z, y: b.top / z, w: b.width / z, h: b.height / z });
    });
    /* 같은 이름이 여러 자리면 가장 큰 자리 하나에만 칠한다 — 횟수는 이름 하나로 쌓여 어느 자리였는지 가를 수 없다 */
    const best = {};
    rects.forEach((r) => { if (!best[r.name] || r.w * r.h > best[r.name].w * best[r.name].h) best[r.name] = r; });
    const cells = heatCells(Object.values(best), counts, total);
    if (!layer) {
      layer = document.createElement("div");
      layer.setAttribute("aria-hidden", "true");
      layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483646;";
      document.body.appendChild(layer);
    }
    layer.innerHTML = "";
    cells.forEach((c) => {
      const d = document.createElement("div");
      d.style.cssText = `position:absolute;left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;border-radius:8px;background:${heatColor(c.k)};outline:2px solid ${heatColor(Math.min(1, c.k + 0.2))};`;
      const tag = document.createElement("span");
      tag.textContent = c.pct ? c.n + " · " + c.pct + "%" : String(c.n);
      /* 숫자표는 버튼 위 바깥에 — 짧은 탭 이름을 가리지 않게. 화면 맨 위 버튼만 안쪽 */
      tag.style.cssText = (c.y > 22 ? "position:absolute;left:50%;transform:translateX(-50%);top:-20px;" : "position:absolute;right:4px;top:4px;") + "padding:2px 6px;border-radius:6px;background:rgba(17,24,28,.82);color:#fff;font:600 12px/16px system-ui,sans-serif;white-space:nowrap;";
      d.appendChild(tag);
      layer.appendChild(d);
      c.tag = tag;
    });
    placeTags(cells, window.innerWidth, window.innerHeight);
    const key = page + "|" + Array.from(names).sort().join("|");
    if (key !== seenKey && parentOrigin.v) {
      seenKey = key;
      try { window.parent.postMessage({ psHeatSeen: { page, names: Array.from(names) } }, parentOrigin.v); } catch (e) {}
    }
  };
  const later = () => { if (!raf) raf = requestAnimationFrame(draw); };

  const onMsg = (e) => {
    if (!PSOS_ORIGIN.test(e.origin || "") || !e.data || !("psHeat" in e.data)) return;
    parentOrigin.v = e.origin; seenKey = "";
    data = e.data.psHeat || null;
    later();
  };
  /* 칠한 층 안의 변화는 무시 — 그리면 또 그리는 고리를 막는다 */
  const mo = new MutationObserver((recs) => { if (recs.some((r) => !(layer && (r.target === layer || layer.contains(r.target))))) later(); });
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "aria-label"] });
  window.addEventListener("message", onMsg);
  window.addEventListener("resize", later);
  window.addEventListener("scroll", later, true);
  /* 화면이 바뀌어도 돔 변화가 없을 수 있어 가볍게 한 번 더 본다 */
  const iv = setInterval(() => { if (data) later(); }, 800);
  /* 켜졌다고 알려 PS-OS 가 횟수를 보내게 한다 */
  try { window.parent.postMessage({ psHeatReady: true }, "*"); } catch (e) {}
  return () => {
    mo.disconnect(); clearInterval(iv); clear();
    window.removeEventListener("message", onMsg); window.removeEventListener("resize", later); window.removeEventListener("scroll", later, true);
  };
}
