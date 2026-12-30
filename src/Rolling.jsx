import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_ROLLING, normalizeRolling, nextIndex, videoUrl, planFor } from "./rolling.js";
import { resolveBaseRelativeUrl } from "./baseRelativeUrl.js";
import { playlog } from "./playlog.js";
import { GAP_MS, releaseVideo, setRollBusy } from "./videoGate.js";
import { SUPABASE_URL, SUPABASE_ANON } from "./usage.js";
import { STORE } from "./store.js";

/* 키오스크 롤링(?roll=1, 2026-12-21 시험판) — 키오스크 홈 몇 초 → 영상 → 영상 → 키오스크 홈 … 끝없이.
 * 키오스크는 늘 밑에 깔려 있고, 영상 차례에만 화면 전체에 영상 판을 덮는다(키오스크를 다시 띄우지 않아 손님이 만질 때 바로 반응).
 * 넘김은 바로 자르기 — 흐려지며 넘어가는 전환은 쓰지 않는다.
 * 손님이 만지면 롤링을 멈추고 키오스크에 머문다. idleSec 동안 아무도 안 만지면 처음 차례(키오스크 홈)부터 다시.
 * 차례 · 시간은 public/rolling/rolling.json 한 곳 — 한 바퀴 돌 때마다 다시 읽는다 */
const CFG_URL = resolveBaseRelativeUrl(import.meta.env.BASE_URL, "rolling/rolling.json");
const BASE = import.meta.env.BASE_URL;
/* 이 기기 코드 — 주소의 ?did=, 빠졌으면 이 탭에 기억한 것(main.jsx 와 같은 규칙). 기기마다 목록 · 운영 시간이 다를 수 있다 */
const DID = (() => { let d = ""; try { d = new URLSearchParams(window.location.search).get("did") || sessionStorage.getItem("ps_did") || ""; } catch (e) {} return d; })();
const PLAN_CHECK_MS = 30_000;
const OPEN_MS = 10_000;   /* 영상이 이 안에 안 뜨면 한 번 더, 그다음은 다음 차례로 */
const RETRY_MS = 1200;     /* 다시 열기 전 — 셋탑이 앞 플레이어를 놓을 틈 */
const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";   /* 운영 시간 · 기간 경계를 이만큼마다 다시 본다 */

/* PS-OS 에서 내린 영상 — 못 읽으면(망 끊김 · 함수 없음) 마지막으로 읽은 것을 그대로 쓴다. 4초 안에 답이 없어도 롤링은 돈다 */
const OFF_KEY = "ps_roll_off";
let OFF = [];
try { OFF = JSON.parse(localStorage.getItem(OFF_KEY) || "[]") || []; } catch (e) {}
async function loadOff() {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
  try {
    const r = await fetch(SUPABASE_URL + "/rest/v1/rpc/psos_rolling_off", { method: "POST", signal: ctl.signal, body: "{}",
      headers: { apikey: SUPABASE_ANON, Authorization: "Bearer " + SUPABASE_ANON, "Content-Type": "application/json" } });
    const v = r.ok ? await r.json() : null;
    if (Array.isArray(v)) { OFF = v; try { localStorage.setItem(OFF_KEY, JSON.stringify(v)); } catch (e) {} }
  } catch (e) {}
  clearTimeout(t);
}
const planNow = (c) => planFor(c, DID, new Date(), OFF, STORE);

async function loadCfg() {
  const off = loadOff();
  try {
    const r = await fetch(CFG_URL + "?t=" + Date.now(), { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    const c = normalizeRolling(await r.json());
    await off;
    return c;
  } catch (e) {
    return null;
  }
}

export default function Rolling({ children }) {
  const [cfg, setCfg] = useState(null);
  const [idx, setIdx] = useState(0);
  const [on, setOn] = useState(true);      /* 롤링 중인지 — 손님이 만지면 false */
  /* 영상을 눌러 멈춘 손가락이 떼어질 때까지 판이 잠깐 받아 낸다 — 판이 사라진 자리 밑 키오스크 버튼이 눌리지 않게 */
  const [shield, setShield] = useState(false);
  /* 영상 칸은 하나 — 차례가 오면 파일을 넣고, 끝나면 비워 디코더를 놓는다(videoGate.js). ready = 첫 장면이 떠서 판을 덮어도 되는 때 */
  const vid = useRef(null);
  const [ready, setReady] = useState(false);
  /* 터치 안내 배율 — 1080 × 1920 기준. 키오스크가 html 에 거는 zoom(App.jsx)까지 들어간 판의 안쪽 크기로 잰다 */
  const panel = useRef(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = panel.current; if (!el) return;
    const f = () => setScale(Math.min(el.clientWidth / 1080, el.clientHeight / 1920));
    f(); const ro = new ResizeObserver(f); ro.observe(el);
    return () => ro.disconnect();
  }, [cfg]);
  /* 지금 할 일(planFor) — 바퀴가 끝날 때와 운영 시간 · 기간 경계에서만 바꾼다(도는 중간에 목록이 바뀌지 않게) */
  const [plan, setPlan] = useState({ mode: "kiosk", slides: [] });
  const cfgRef = useRef(null);
  cfgRef.current = cfg;
  const planRef = useRef(plan);
  planRef.current = plan;
  const applyCfg = useCallback((c) => {
    setCfg(c);
    const p = planNow(c);
    if (JSON.stringify(p) !== JSON.stringify(planRef.current)) { setPlan(p); setIdx(0); }
  }, []);

  useEffect(() => { loadCfg().then((c) => applyCfg(c || normalizeRolling(DEFAULT_ROLLING))); }, [applyCfg]);
  /* 운영 시간에 들어가고 나갈 때 — 할 일이 바뀌면 곧바로. 도는 중 목록(기간) 변화는 바퀴 끝(next)에서 */
  useEffect(() => {
    const id = setInterval(() => {
      const c = cfgRef.current; if (!c) return;
      const p = planNow(c);
      if (p.mode !== planRef.current.mode) { setPlan(p); setIdx(0); return; }
      /* 도는 영상이 없으면 바퀴도 없어 설정을 다시 읽을 때가 없다 — 여기서 읽어, 영상을 다 내린 뒤 다시 올린 것도 받는다(2026-12-25) */
      if (planRef.current.mode !== "roll") loadCfg().then((n) => { if (n && planRef.current.mode !== "roll") applyCfg(n); });
    }, PLAN_CHECK_MS);
    return () => clearInterval(id);
  }, [applyCfg]);

  const slides = plan.mode === "roll" ? plan.slides : [];
  const cur = on && slides.length ? slides[idx % slides.length] : null;
  const showDark = on && plan.mode === "dark";
  /* 만진 순간 떠 있던 것 — 시안 기록(playlog)용. 롤링이 멈춘 뒤의 터치는 다시 적지 않는다 */
  const curRef = useRef(null);
  /* 아직 안 뜬 영상을 만진 것은 보이던 홈을 만진 것이다 */
  curRef.current = cur && cur.type === "video" && !ready ? { type: "kiosk" } : cur;

  /* 다음 차례 — 끝에서 처음으로 돌 때 설정을 다시 읽는다(못 읽으면 쓰던 것 그대로) */
  const next = useCallback(() => {
    const n = planRef.current.slides.length;
    const ni = nextIndex(idx, n);
    if (ni === 0) loadCfg().then((c) => { const p = planNow(c || cfgRef.current); if (c) setCfg(c); setPlan(p); setIdx(0); });
    else setIdx(ni);
  }, [idx]);

  /* 차례마다 — 키오스크는 sec 초 뒤 넘김. 영상은 홈 배너 영상을 비운 뒤 열고, 첫 장면이 뜨면 판을 덮고, 끝나면(ended) 넘긴다.
     열리기 전에는 키오스크 홈이 그대로 보여 검은 틈이 없다. sec 는 영상이 중간에 멈췄을 때 대비한 최대 시간(뜬 때부터).
     한 번에 못 열면 비우고 한 번 더 — 그래도 안 되면 까닭을 남기고 다음 차례로(2026-12-29 구로 세 대가 하루 종일 재생 0, 까닭을 알 길이 없었다) */
  useEffect(() => {
    if (!cur) return;
    if (cur.type !== "video") {
      /* 쉬는 동안 다음 영상 파일만 미리 받아 둔다 — 플레이어는 열지 않는다. 느린 망에서 여는 시간을 넘기지 않게 */
      const n = slides[nextIndex(idx, slides.length)];
      const ctl = new AbortController();
      if (n && n.type === "video") fetch(videoUrl(n.file, BASE), { signal: ctl.signal }).then((r) => r.arrayBuffer()).catch(() => {});
      const t = setTimeout(next, cur.sec * 1000);
      return () => { clearTimeout(t); ctl.abort(); };
    }
    const v = vid.current; if (!v) return;
    let done = false, seen = false, tries = 0, start, wait, limit;
    const name = cur.name || cur.file;
    const go = () => { if (done) return; done = true; next(); };
    const open = (gap) => {
      const n = (tries += 1);
      start = setTimeout(() => {
        v.muted = true; v.src = videoUrl(cur.file, BASE);
        const p = v.play(); if (p) p.catch((e) => { if (n === tries) fail((e && e.name) || "play"); });
        wait = setTimeout(() => fail("시간 초과 " + v.readyState), OPEN_MS);
      }, gap);
    };
    const fail = (why) => {
      if (done || seen) return;
      clearTimeout(start); clearTimeout(wait);
      if (tries < 2) { releaseVideo(v); open(RETRY_MS); return; }
      playlog.fail(name, why); go();
    };
    /* 재생 횟수는 실제로 뜬 것만 센다. playing 을 안 보내는 웹뷰도 있어 시간이 흐르는 것으로도 본다 */
    const shown = (e) => {
      if (seen || done || (e.type === "timeupdate" && !(v.currentTime > 0))) return;
      seen = true; clearTimeout(wait); setReady(true); playlog.video(name); limit = setTimeout(go, (cur.sec + 1) * 1000);
    };
    const onErr = () => { if (!v.getAttribute("src")) return; if (seen) go(); else fail("오류 " + ((v.error && v.error.code) || 0)); };
    const evs = [["playing", shown], ["timeupdate", shown], ["ended", go], ["error", onErr]];
    evs.forEach(([k, f]) => v.addEventListener(k, f));
    setRollBusy(true);
    open(GAP_MS);
    return () => {
      done = true; [start, wait, limit].forEach(clearTimeout);
      evs.forEach(([k, f]) => v.removeEventListener(k, f));
      releaseVideo(v); setReady(false); setRollBusy(false);
    };
  }, [cur, idx, next]);

  /* 손님이 만진 것 — 롤링을 멈추고, idleSec 동안 조용하면 처음 차례부터 다시.
     키오스크 안 iframe(건강 가이드 · 월드)에서 만지는 것은 창에 안 오므로 그쪽이 보내는 활동 알림도 센다 */
  useEffect(() => {
    if (!cfg) return;
    let timer;
    /* 다시 돌 때는 키오스크부터 홈으로 — 가이드 · 월드는 키오스크 자체 처음으로가 300초라 100초 뒤에도 보던 화면이 남아 있었다(2026-12-21) */
    /* 75" 판(Shell75)은 키오스크가 안쪽 iframe 이라 그쪽에도 홈으로 돌아가라고 알린다 */
    const resume = () => {
      window.dispatchEvent(new Event("ps-roll-home"));
      document.querySelectorAll("iframe").forEach((f) => { try { f.contentWindow.postMessage({ psRollHome: true }, window.location.origin); } catch (e) {} });
      setIdx(0); setOn(true);
    };
    const touch = () => {
      const c = curRef.current;
      if (c) { curRef.current = null; playlog.touch(c.type === "video" ? c.name || c.file : "키오스크 홈"); }
      setOn(false); clearTimeout(timer); timer = setTimeout(resume, cfg.idleSec * 1000); };
    /* 75" 판 안쪽 키오스크는 누를 때마다 psShell kbd 알림을 보낸다(App toShell) — 그것만 손님 손으로 센다(page 알림은 화면이 뜰 때도 와서 빼고) */
    const onMsg = (e) => {
      const d = e.data; const t = d && d.type;
      if (t === "ps-guide-activity" || t === "ps-world-activity" || (d && d.psShell && d.kbd && e.origin === window.location.origin)) touch();
    };
    const evs = ["pointerdown", "keydown", "wheel", "touchstart"];
    evs.forEach((e) => window.addEventListener(e, touch, { passive: true, capture: true }));
    window.addEventListener("message", onMsg);
    return () => { clearTimeout(timer); evs.forEach((e) => window.removeEventListener(e, touch, { capture: true })); window.removeEventListener("message", onMsg); };
  }, [cfg]);

  const showVideo = !!(cur && cur.type === "video" && ready);
  /* 여는 중 — 판을 거의 투명하게 띄워 둔다. 아예 숨긴 영상은 틀지 않는 웹뷰가 있을 수 있어(구로 셋탑 의심) */
  const opening = !!(cur && cur.type === "video" && !ready);
  /* 판을 덮는 때 — 영상 차례, 또는 운영 시간 밖 검은 화면(dark). 둘 다 만지면 키오스크 */
  const cover = showVideo || showDark;
  return (
    <>
      {children}
      {cfg && (
        /* 영상 판 — 영상 차례에만 보인다. 첫 장면이 뜬 뒤에 덮어 검은 틈이 없다.
           판을 누른 손가락은 밑의 키오스크 버튼을 누르지 않게 여기서 받는다 */
        <div ref={panel} aria-hidden={!cover} data-rolling={showVideo ? "video" : showDark ? "dark" : "kiosk"} data-plan={plan.mode}
          onPointerDown={(e) => { if (cover) { e.preventDefault(); setShield(true); setTimeout(() => setShield(false), 500); } }}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
          style={{ position: "fixed", inset: 0, zIndex: 2147483000, background: showDark ? "#000000" : showVideo ? cfg.bg : "transparent",
            visibility: cover || shield || opening ? "visible" : "hidden", opacity: opening && !shield ? 0.01 : 1, pointerEvents: cover || shield ? "auto" : "none" }}>
          {/* poster 는 투명 한 점 — 첫 장면이 뜨기 전 웹뷰가 그리는 큰 회색 재생 표시를 막는다 */}
          <video ref={vid} poster={BLANK} muted playsInline
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: (cur && cur.fit) || "cover" }} />
          {/* 터치 안내 — 영상 차례에만 맨 아래에. 1080 × 1920 판에서 짠 뒤 판 크기만큼 통째로 줄인다 — vw 로 적으면
              html zoom 이 한 번 더 곱해져 글자가 두 배 넘게 커지고 영상 속 오너먼트를 덮었다(2026-12-23 사용자 「겹친다」). 한글은 한 줄로 이어 오너먼트 아래 · 바닥 여백 88 사이에 */}
          {showVideo && !(cur && cur.touch === false) && (cfg.touch.length > 0 || cfg.touchEn) && (
            <div data-touch-guide style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 280 * scale, pointerEvents: "none",
              background: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,.45) 55%, rgba(0,0,0,.55) 100%)" }}>
            <div style={{ position: "absolute", left: "50%", bottom: 0, width: 1080, marginLeft: -540, paddingBottom: 116,
              transform: `scale(${scale})`, transformOrigin: "50% 100%", textAlign: "center", whiteSpace: "nowrap", color: "#FFFFFF" }}>
              {cfg.touch.length > 0 && <div style={{ fontSize: 27, fontWeight: 300, lineHeight: 1.5 }}>{cfg.touch.join(" ")}</div>}
              {cfg.touchEn && <div style={{ marginTop: 20, fontFamily: '"PS Haas", Pretendard, sans-serif', fontSize: 17, fontWeight: 400, lineHeight: 1.4, letterSpacing: "0.04em", opacity: .75 }}>{cfg.touchEn}</div>}
            </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
