/* 시안 기록 — 붙박인 기기(?did=)에 어떤 시안이 언제부터 걸렸고 몇 번 돌았는지, 손님이 만진 순간 무엇이 떠 있었는지(2026-12-23 사용자
   「시안별 효과를 교체 날짜 기준으로 전후 비교」). PS-OS 고객 화면 › 키오스크 › 데이터의 「시안 교체 전후」 가 읽는다(ps-os supabase/psos-usage-creatives.sql).

   - 손님 기록과 같은 표에 kind = seen 으로 쌓는다. 손님 수는 kind = view 만 세므로 섞이지 않는다. page 는 rolling, sid 는 cre-<날짜>.
   - 영상 = 「영상/이름」, value = 그 한 시간에 돈 횟수. 처음 돈 한 번은 곧바로 보내 교체 시각이 남는다.
   - 홈 배너 = 「배너/제목」, 하루에 한 번. 만진 순간 = 「터치/이름」.
   - 시안 이름이 곧 구분 값 — 새 시안은 rolling.json 의 name(배너는 heroSlides.js 의 title)을 새로 적는다. 이름을 그대로 두고 파일만 바꾸면 같은 시안으로 센다.
   - 직원 기기 · 미리보기 · 개발 서버는 usage.js 와 같은 규칙(mode.send)으로 빠진다. */
import { mode, SUPABASE_URL, SUPABASE_ANON } from "./usage.js";
import { STORE } from "./store.js";

const MAX = 500, BATCH = 300;
const clean = (s) => String(s == null ? "" : s).replace(/\s*\([^)]*\)\s*$/, "").replace(/\//g, " ").replace(/\s+/g, " ").trim().slice(0, 50);
const kst = (t) => new Date(t + 9 * 3600e3).toISOString();

const ua = (() => { const m = /Chrome\/(\d+)/.exec((typeof navigator !== "undefined" && navigator.userAgent) || ""); return "Chrome " + (m ? m[1] : "?"); })();

export function createPlaylog({ store = STORE, device = "", url = SUPABASE_URL, key = SUPABASE_ANON, storage, storageKey = "ps_play_q", fetchFn, now = () => Date.now(), enabled = true } = {}) {
  /* q 보낼 줄 · hour/plays 이번 한 시간에 돈 횟수 · day/seen 오늘 이미 알린 시안 */
  let st = { q: [], hour: "", plays: {}, day: "", seen: {} };
  try { st = Object.assign(st, JSON.parse((storage && storage.getItem(storageKey)) || "{}")); } catch (e) {}
  let busy = false, off = 0;
  const live = enabled && !!device;
  const save = () => { try { storage && storage.setItem(storageKey, JSON.stringify(st)); } catch (e) {} };
  const push = (target, value, at = now()) => {
    st.q.push({ at: new Date(at).toISOString(), sid: "cre-" + kst(at).slice(0, 10), screen: "kiosk", page: "rolling", kind: "seen", target, value, src: device });
    if (st.q.length > MAX) st.q.splice(0, st.q.length - MAX);
  };
  /* 시간이 바뀌었으면 지난 시간에 돈 횟수를 줄로 만든다 */
  const roll = () => {
    const k = kst(now()), day = k.slice(0, 10), hour = k.slice(0, 13);
    if (st.hour && st.hour !== hour) {
      const at = Date.parse(st.hour + ":59:59Z") - 9 * 3600e3;
      Object.entries(st.plays).forEach(([n, v]) => { if (v > 0) push(n, v, at); });
      st.plays = {};
    }
    st.hour = hour;
    if (st.day !== day) { st.day = day; st.seen = {}; }
  };
  const api = {
    /* 못 튼 영상 — 까닭과 브라우저 판까지(「실패/이름 · 까닭 · Chrome 판」). 첫 번은 바로, 그 뒤는 한 시간치씩 */
    fail(name, why) { name = clean(name); if (name) api.video(name.slice(0, 20) + " · " + String(why).slice(0, 14) + " · " + ua, "실패/"); },
    video(name, head = "영상/") {
      name = clean(name); if (!live || !name) return;
      roll();
      const t = head + name;
      if (!st.seen[t]) { st.seen[t] = 1; push(t, 1); save(); api.flush(); return; }
      st.plays[t] = (st.plays[t] || 0) + 1; save();
    },
    banner(name) {
      name = clean(name); if (!live || !name) return;
      roll();
      const t = "배너/" + name;
      if (st.seen[t]) return;
      st.seen[t] = 1; push(t, 1); save();
    },
    touch(name) {
      name = clean(name); if (!live || !name) return;
      roll(); push("터치/" + name, 1); save();
    },
    tick() { if (live) { roll(); save(); } return api.flush(); },
    flush() {
      if (!live || busy || !st.q.length || !fetchFn || now() < off) return Promise.resolve(0);
      const batch = st.q.slice(0, BATCH);
      busy = true;
      return fetchFn(url + "/rest/v1/rpc/psos_usage_screen", {
        method: "POST", keepalive: true,
        headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: JSON.stringify({ p_store: store, p_events: batch }),
      }).then((r) => {
        if (r.ok || r.status === 400 || r.status === 404) { st.q.splice(0, batch.length); save(); if (r.status === 404) off = now() + 1_800_000; return r.ok ? batch.length : 0; }
        return 0;
      }, () => 0).then((n) => { busy = false; return n; });
    },
    state: () => st,
  };
  return api;
}

const hasWin = typeof window !== "undefined" && typeof location !== "undefined";
/* 75" 판은 바깥(영상)과 안쪽(홈 배너)이 다른 창이라 저장 칸을 나눈다 — 같은 칸이면 서로 덮어쓴다 */
const inner = hasWin && new URLSearchParams(location.search).has("inner");
export const playlog = createPlaylog({
  device: mode.device, enabled: mode.send, storageKey: inner ? "ps_play_q_in" : "ps_play_q",
  storage: mode.send && typeof localStorage !== "undefined" ? localStorage : null,
  fetchFn: mode.send && typeof fetch !== "undefined" ? (...a) => fetch(...a) : null,
});
if (hasWin && mode.send && mode.device) setInterval(() => playlog.tick(), 30_000);
