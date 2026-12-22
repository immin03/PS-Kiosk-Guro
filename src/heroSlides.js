/* 홈 맨 위 4:5 풀프레임 배너에 거는 장(2026-12-19 사용자 「인스타 피드 비율로 · 위에는 풀프레임 · 타이틀은 상단 중앙 · 기간은 하단」).
 *
 * 글자 없는 그림 위에 모든 장이 같은 자리로 글자를 얹는다 — 위 가운데 구분 · 제목 · 한 줄, 아래 가운데 기간.
 * 로고는 머리 줄에 이미 있어 그림에 넣지 않는다. kv 장(캠페인 표지)은 글자가 그림에 박혀 있어 얹지 않는다.
 * 구분 말은 「이벤트 · 쿠폰 이벤트 · 기획전」 셋만(2026-12-19 사용자 「가챠는 이벤트, 쿠폰도 쿠폰 이벤트」).
 * 누르면 웹 이벤트 페이지(info.phamasquare.com/promo/<slug>)를 키오스크 안에서 연다(App openEvent).
 * 그날 기간 안의 장만 건다. 하나도 없으면 PS-OS 원장 슬라이드(PromoBanner liveSlides)로 돌아간다.
 * 그림은 src/promo/ — 864×1080, 웰니스마스 표지는 인스타 최종 표지에서 로고만 뺀 것 */
export const HERO = [
  /* 캠페인 표지는 합친 이벤트 목록(/promo — 캠페인 · 진행 중 이벤트 · 상품 · 일정 · 지난 이벤트 한 장)으로. 캠페인 페이지와 겹쳐서(2026-12-19 사용자) */
  /* 모든 장을 영상으로(2026-12-20 사용자 「여기 보이는 거 전부 영상으로」) — 이벤트 장은 웹 목록 썸네일의 글자 없는 원본(ps-os de60e36c), 그림은 포스터.
     표지는 웹 이벤트 목록 카드와 같은 영상(15초, 2026-12-20 사용자 「메웰마 캠페인 2번 영상으로」) — 그림은 포스터 */
  { id: "hero-2612-wellnessmas", img: "hero-2612-wellnessmas.jpg", video: "hero-2612-wellnessmas.mp4", videoSec: 15, kv: true, title: "파마스퀘어, 메리 웰니스마스",
    slug: null, from: "2026-12-11", to: "2027-01-03" },
  { id: "hero-2612-pami", img: "hero-2612-pami.jpg", video: "hero-2612-pami.mp4", videoSec: 5, kind: "이벤트", title: "파미에게 소원을", sub: "소원을 트리에 걸면 10명 추첨 선물",
    slug: "pr-2612-pami-ornament", from: "2026-12-04", to: "2027-01-03" },
  { id: "hero-2612-market", img: "hero-2612-market.jpg", video: "hero-2612-market.mp4", videoSec: 5, kind: "기획전", title: "윈터 마켓", sub: "겨울 건강 · 보습 상품 기획전 가격",
    slug: "winter-market", from: "2026-12-11", to: "2027-01-03" },
  { id: "hero-2612-gacha", img: "hero-2612-gacha.jpg", video: "hero-2612-gacha.mp4", videoSec: 5, kind: "이벤트", title: "스노우볼 가챠", sub: "꽝 없이 모두 받아 가는 선물 뽑기",
    slug: "gacha", from: "2026-12-11", to: "2027-01-03" },
  { id: "hero-2612-coupon", img: "hero-2612-coupon.jpg", video: "hero-2612-coupon.mp4", videoSec: 5, kind: "쿠폰 이벤트", title: "핫팩 쿠폰", sub: "역 앞 핫팩 들고 오면 5,000원 할인",
    slug: "hotpack", from: "2026-12-14", to: "2027-01-03" },
];

/* 그날 걸 장 — stores 가 적힌 장은 그 지점만 */
export const liveHero = (today, store) =>
  HERO.filter((h) => (!h.from || h.from <= today) && (!h.to || h.to >= today) && (!h.stores || h.stores.includes(store)))
    .map((h) => ({ ...h, hero: true, imageHasText: true }));

/* 기간 글자 — 「12.04 – 01.03」 */
export const heroPeriod = (h) => {
  const f = (d) => (d ? d.slice(5).replace("-", ".") : "");
  return h.from ? `${f(h.from)} – ${h.to ? f(h.to) : ""}`.trim() : "";
};

/* 기간을 표지 영상 꼴로 — [{ md: "12.11", dow: "FRI" }, { md: "1.03", dow: "SUN" }] (달은 앞 0 없이, 날은 두 자리) */
const DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
export const heroDates = (h) => [h.from, h.to].filter(Boolean).map((d) => {
  const [, m, day] = d.split("-");
  return { md: `${Number(m)}.${day}`, dow: DOW[new Date(`${d}T00:00:00Z`).getUTCDay()] };
});
