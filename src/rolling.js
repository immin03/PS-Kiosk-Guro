/* 키오스크 롤링(?roll=1) — 설정 읽기 · 차례 계산. 화면은 Rolling.jsx.
 * 설정 한 곳: public/rolling/rolling.json(빌드 없이 바꿔도 한 바퀴 돌 때마다 다시 읽는다).
 * 보이미에 영상 업로드를 맡기지 않고, 이 주소 하나를 DID 에 띄워 두는 시험판(2026-12-21) */

export const DEFAULT_TOUCH = Object.freeze(["이벤트 및 매장 안내가 필요하시면", "화면을 터치해 주세요."]);
export const DEFAULT_TOUCH_EN = "Please touch the screen for event and store information";

export const DEFAULT_ROLLING = Object.freeze({
  idleSec: 100,
  bg: "#000000",
  touch: DEFAULT_TOUCH,
  touchEn: DEFAULT_TOUCH_EN,
  slides: [{ type: "kiosk", sec: 12 }],
});

const num = (v, d, min = 1) => (Number.isFinite(+v) && +v >= min ? +v : d);

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;

/* 슬라이드 한 장 — from · to(YYYY-MM-DD, 한국 날짜)를 적으면 그 기간에만 돈다. 행사가 끝나면 저절로 빠진다 */
function normalizeSlide(s) {
  if (!s || typeof s !== "object") return null;
  let o = null;
  if (s.type === "kiosk") o = { type: "kiosk", sec: num(s.sec, 12) };
  else if (s.type === "video" && typeof s.file === "string" && s.file.trim())
    o = { type: "video", file: s.file.trim(), sec: num(s.sec, 30), fit: s.fit === "cover" ? "cover" : "contain" };
  if (!o) return null;
  if (DAY.test(s.from || "")) o.from = s.from;
  if (DAY.test(s.to || "")) o.to = s.to;
  if (s.name) o.name = String(s.name);
  /* touch: false — 영상 안에 글 · QR 이 박혀 있어 아래 터치 안내를 띄우지 않는 장(2026-12-22 스노우볼 가챠 QR 송출판) */
  if (o.type === "video" && s.touch === false) o.touch = false;
  return o;
}
const normalizeSlides = (list) => (Array.isArray(list) ? list.map(normalizeSlide).filter(Boolean) : []);

/* 운영 시간 — start ~ end(한국 시각) 안에서만 영상을 돌린다. 밖에서는 outside: kiosk(키오스크 홈만) · dark(검은 화면, 만지면 키오스크).
   end 가 start 보다 이르면 자정을 넘기는 시간(예: 22:00 ~ 02:00). 적지 않으면 하루 종일 */
function normalizeHours(h) {
  if (!h || typeof h !== "object" || !HM.test(h.start || "") || !HM.test(h.end || "")) return null;
  return { start: h.start, end: h.end, outside: h.outside === "dark" ? "dark" : "kiosk" };
}

/* 받은 설정을 화면이 믿고 쓸 수 있게 다듬는다 — 모르는 종류 · 파일 없는 영상은 뺀다. 남는 게 없으면 키오스크만.
   devices: 기기 코드(?did=)마다 다른 목록 · 운영 시간. 끝이 * 인 키는 앞부분이 같은 기기 전부(예: "DD-DID-BEA-*") */
export function normalizeRolling(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const slides = normalizeSlides(r.slides);
  const devices = {};
  if (r.devices && typeof r.devices === "object") {
    for (const [code, d] of Object.entries(r.devices)) {
      if (!code || !d || typeof d !== "object") continue;
      const ds = normalizeSlides(d.slides);
      devices[code] = { slides: ds.length ? ds : null, hours: "hours" in d ? normalizeHours(d.hours) : undefined };
    }
  }
  return {
    idleSec: num(r.idleSec, DEFAULT_ROLLING.idleSec, 5),
    bg: typeof r.bg === "string" && r.bg ? r.bg : DEFAULT_ROLLING.bg,
    /* 영상 위 아래쪽 안내 문구 — 적지 않으면 기본 문구, 빈 배열 · 빈 글자면 안 띄움 */
    touch: Array.isArray(r.touch) ? r.touch.filter((t) => typeof t === "string" && t.trim()) : DEFAULT_TOUCH.slice(),
    touchEn: typeof r.touchEn === "string" ? r.touchEn.trim() : DEFAULT_TOUCH_EN,
    hours: normalizeHours(r.hours),
    slides: slides.length ? slides : DEFAULT_ROLLING.slides.slice(),
    devices,
  };
}

/* 이 기기 설정 — 코드가 똑같은 키 먼저, 없으면 * 키 중 가장 길게 맞는 것 */
export function deviceEntry(cfg, did) {
  if (!did || !cfg || !cfg.devices) return null;
  if (cfg.devices[did]) return cfg.devices[did];
  let best = null, len = -1;
  for (const [k, v] of Object.entries(cfg.devices)) {
    if (k.endsWith("*") && did.startsWith(k.slice(0, -1)) && k.length > len) { best = v; len = k.length; }
  }
  return best;
}

/* 한국 시각 — 기기 시계가 어느 시간대여도 매장 기준으로 */
export function kstParts(now = new Date()) {
  const t = new Date(now.getTime() + 9 * 3600e3).toISOString();
  return { day: t.slice(0, 10), hm: t.slice(11, 16) };
}
export function inHours(h, hm) {
  if (!h) return true;
  return h.start <= h.end ? hm >= h.start && hm < h.end : hm >= h.start || hm < h.end;
}

/* 지금 이 기기가 할 일 — mode: roll(돌림) · kiosk(키오스크만) · dark(검은 화면). slides 는 오늘 기간에 드는 것만.
   기간이 다 지나 영상이 하나도 안 남으면 롤링하지 않고 키오스크만 */
/* off — PS-OS 고객 화면 › 롤링 영상에서 내린 것(「지점:파일」, 2026-12-25). 내린 영상을 빼고, 그 자리에 키오스크 홈이 잇달아 서면 하나만 남긴다 */
export function dropOff(slides, off, store) {
  if (!Array.isArray(off) || !off.length) return slides;
  const left = slides.filter((s) => s.type !== "video" || !off.includes(`${store}:${s.file}`));
  if (left.length === slides.length) return slides;
  return left.filter((s, i) => s.type !== "kiosk" || !i || left[i - 1].type !== "kiosk");
}
export function planFor(cfg, did, now = new Date(), off = [], store = "") {
  const dev = deviceEntry(cfg, did);
  const hours = dev && dev.hours !== undefined ? dev.hours : cfg.hours;
  const { day, hm } = kstParts(now);
  if (!inHours(hours, hm)) return { mode: hours.outside, slides: [] };
  const slides = dropOff(((dev && dev.slides) || cfg.slides).filter((s) => (!s.from || day >= s.from) && (!s.to || day <= s.to)), off, store);
  if (!slides.some((s) => s.type === "video")) return { mode: "kiosk", slides: [] };
  return { mode: "roll", slides };
}

export const nextIndex = (i, n) => (n > 0 ? (i + 1) % n : 0);

/* 영상 주소 — 이름만 적으면 public/rolling/ 아래, http(s) 주소면 그대로(나중에 R2 · 드라이브 공개 주소로 옮길 수 있게) */
export function videoUrl(file, base) {
  if (/^https?:\/\//.test(file)) return file;
  return `${String(base || "./").replace(/\/+$/, "")}/rolling/${String(file).replace(/^\/+/, "")}`;
}
