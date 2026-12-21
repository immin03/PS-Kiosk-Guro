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

/* 받은 설정을 화면이 믿고 쓸 수 있게 다듬는다 — 모르는 종류 · 파일 없는 영상은 뺀다. 남는 게 없으면 키오스크만 */
export function normalizeRolling(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const slides = (Array.isArray(r.slides) ? r.slides : [])
    .map((s) => {
      if (!s || typeof s !== "object") return null;
      if (s.type === "kiosk") return { type: "kiosk", sec: num(s.sec, 12) };
      if (s.type === "video" && typeof s.file === "string" && s.file.trim())
        return { type: "video", file: s.file.trim(), sec: num(s.sec, 30), fit: s.fit === "cover" ? "cover" : "contain" };
      return null;
    })
    .filter(Boolean);
  return {
    idleSec: num(r.idleSec, DEFAULT_ROLLING.idleSec, 5),
    bg: typeof r.bg === "string" && r.bg ? r.bg : DEFAULT_ROLLING.bg,
    /* 영상 위 아래쪽 안내 문구 — 적지 않으면 기본 문구, 빈 배열 · 빈 글자면 안 띄움 */
    touch: Array.isArray(r.touch) ? r.touch.filter((t) => typeof t === "string" && t.trim()) : DEFAULT_TOUCH.slice(),
    touchEn: typeof r.touchEn === "string" ? r.touchEn.trim() : DEFAULT_TOUCH_EN,
    slides: slides.length ? slides : DEFAULT_ROLLING.slides.slice(),
  };
}

export const nextIndex = (i, n) => (n > 0 ? (i + 1) % n : 0);

/* 영상 주소 — 이름만 적으면 public/rolling/ 아래, http(s) 주소면 그대로(나중에 R2 · 드라이브 공개 주소로 옮길 수 있게) */
export function videoUrl(file, base) {
  if (/^https?:\/\//.test(file)) return file;
  return `${String(base || "./").replace(/\/+$/, "")}/rolling/${String(file).replace(/^\/+/, "")}`;
}
