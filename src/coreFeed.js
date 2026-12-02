/* 이번 주 코어 아이템 — PS-OS 상품 큐레이션 「코어 아이템」 칸이 지점마다 매주(월요일 시작) 뽑은 상위 상품(2026-12-02 사용자 「키오스크 쪽으로 연결 · 매주 자동」).
   PS-OS 가 Supabase psos_policy.coreFeed 에 올리고(tools/build-core-feed.mjs), 공개 함수 psos_core_feed(PS-OS supabase/psos-core-feed.sql)가
   주 · 이름 · 지점별 바코드 · 상품명만 내준다. 위치 · 브랜드 · 분류는 이 키오스크의 상품 자료(검색 색인)에서 바코드로 찾는다.
   못 받거나 비어 있으면 홈에 묶음을 그리지 않는다 */
import { STORE } from "./store.js";

const FEED_URL = "https://jdondfrukwetncyxwrtt.supabase.co/rest/v1/rpc/psos_core_feed";
/* 행사 피드(PromoBanner)와 같은 공개(anon) 키 — 공개 함수만 부를 수 있다 */
const FEED_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Impkb25kZnJ1a3dldG5jeXh3cnR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA3MjIxNjksImV4cCI6MjEwNjI5ODE2OX0.DJA-Eun7iT403KcJWFv0F6aLkAv5t0N2OZ3cu4AURNo";

let feedP = null;
export const loadCoreFeed = () => feedP || (feedP = (typeof fetch === "function"
  ? fetch(FEED_URL, { method: "POST", headers: { apikey: FEED_KEY, Authorization: "Bearer " + FEED_KEY, "Content-Type": "application/json" }, body: "{}" })
      .then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
  : Promise.resolve({})));

const norm = (s) => String(s || "").replace(/^\[[^\]]*\]\s*/, "").replace(/\s+/g, "");

/* 피드 → 이 지점 상품 줄. 바코드로 먼저, 없으면 이름으로 찾고, 이 지점 자료에 없는 상품은 뺀다(위치를 못 알려 주므로) */
export function coreItems(feed, products, store = STORE) {
  const list = (feed && feed.stores && feed.stores[store]) || [];
  if (!list.length || !products || !products.length) return [];
  const byBc = new Map(), byName = new Map();
  for (const p of products) {
    if (p.bc && !byBc.has(String(p.bc))) byBc.set(String(p.bc), p);
    const k = norm(p.name); if (k && !byName.has(k)) byName.set(k, p);
  }
  const seen = new Set(), out = [];
  for (const it of list) {
    const p = (it.bc && byBc.get(String(it.bc))) || byName.get(norm(it.n));
    if (!p || seen.has(p)) continue;
    seen.add(p); out.push(p);
  }
  return out;
}
