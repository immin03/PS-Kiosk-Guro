/* 매대 상세 부품 — PS-OS 구매 가이드(guide.phamasquare.com/<지점>/<매대>, 2026-12-17 디렉터 1안)와 같은 꼴 · 같은 값.
     ShelfHero   화보와 제목 반반
     ProductGrid 두 칸 상품 카드(윈터 마켓 목록과 같은 꼴)
     IngCards    성분 카드
   큰 상품 사진과 판매가는 구매 가이드 상품 자료에서 읽고, 못 받으면 키오스크에 실린 썸네일로 그린다 */
import { useEffect, useState } from "react";
import { STORE } from "./store.js";
import { marketCut, shelfPrice } from "./marketPrice.js";
import { productEmoji } from "./categories.js";
import { t } from "./i18n.js";
import { Btn, Emo, INK, SUB, MUTED, MINT, PAD, PLATE } from "./ui.jsx";

const GUIDE = "https://guide.phamasquare.com";
const MINT_T = "#01C0A4";
const SHOW = 8;
const won = (n) => Number(n || 0).toLocaleString("ko-KR") + "원";

let bookP = null;
const loadBook = () => bookP || (bookP = fetch(`${GUIDE}/go/${STORE}-p.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
  .catch(() => { bookP = null; return {}; }));

/* POS 에서 실제로 받는 값 — 바코드 → 값(지점마다). 못 받으면 등록가로 */
const POS_URL = "https://info.phamasquare.com/go/promo/pos-price.json";
let posP = null;
const loadPos = () => posP || (posP = fetch(POS_URL, { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((d) => d[STORE] || {})
  .catch(() => { posP = null; return {}; }));

/* f: [폭%, 왼쪽%, 위%, 누끼, 잘라낼 위 · 오른쪽 · 아래 · 왼쪽%, 밝기] — 누끼가 아니면 [.., 0, 바탕색, 잘라낼 넷] */
function FitImg({ im, f, onFail }) {
  const cut = !!(f && f[3]);
  const st = f ? { position: "absolute", maxWidth: "none", height: "auto", width: f[0] + "%", left: f[1] + "%", top: f[2] + "%",
    ...(cut ? { clipPath: `inset(${f.slice(4, 8).join("% ")}%)`, filter: `brightness(${f[8]})`, mixBlendMode: "multiply" }
      : f[4] ? { clipPath: `inset(${f.slice(5).join("% ")}%)` } : {}) }
    : { width: "100%", height: "100%", objectFit: "cover" };
  return <img src={GUIDE + im} alt="" loading="lazy" onError={onFail} style={st} />;
}

function Picture({ p, x, tag }) {
  const [bad, setBad] = useState(false);
  const big = x && x.im && !bad, f = big && x.f;
  const inset = f && (f[3] || f[0] < 85) ? (tag ? "12% 6% 0" : "0") : "0";
  return (
    <span aria-hidden="true" style={{ position: "relative", display: "block", aspectRatio: "1 / 1", borderRadius: 10, overflow: "hidden",
      background: f && !f[3] && f[4] ? f[4] : PLATE }}>
      {tag && <em style={{ position: "absolute", zIndex: 1, left: 0, top: 0, padding: "5px 9px", borderRadius: "10px 0 8px 0", background: MINT, color: "#FFFFFF",
        fontSize: 12, fontWeight: 600, lineHeight: 1.3, fontStyle: "normal" }}>{tag}</em>}
      <span style={{ position: "absolute", inset, display: "grid", placeItems: "center" }}>
        {big ? <FitImg im={x.im} f={f} onFail={() => setBad(true)} />
          : p.img ? <img src={p.img} alt="" loading="lazy" style={{ width: "72%", height: "72%", objectFit: "contain", mixBlendMode: "multiply" }} />
          : <Emo e={productEmoji(p)} size={56} />}
      </span>
    </span>
  );
}

/* 「평소보다 2,000원 싸요」 — 할인율 · 행사가 아래 한 줄. 홈 기획전 줄도 같이 쓴다 */
export function CutPrice({ lang, c, size = 16 }) {
  return (
    <span style={{ display: "block", fontVariantNumeric: "tabular-nums" }}>
      <span style={{ display: "block", fontSize: size, fontWeight: 700, color: INK, lineHeight: 1.35, whiteSpace: "nowrap" }}>
        <span style={{ color: MINT_T, marginRight: 4 }}>{c.pct}%</span>{won(c.price)}</span>
      <span style={{ display: "block", marginTop: 2, fontSize: 12, fontWeight: 500, color: SUB, lineHeight: 1.4, wordBreak: "keep-all" }}>{t(lang, "usualCut", { n: c.cut.toLocaleString("ko-KR") })}</span>
    </span>
  );
}

export function ProductGrid({ lang, items, market, onLocate }) {
  const [book, setBook] = useState({});
  const [pos, setPos] = useState(null);   /* 받기 전에는 등록가를 잠깐 보였다 바꾸지 않게 값을 비워 둔다 */
  const [all, setAll] = useState(false);
  useEffect(() => { let on = true; loadBook().then((b) => on && setBook(b)); loadPos().then((d) => on && setPos(d)); return () => { on = false; }; }, []);
  /* 기획전 상품 먼저, 그다음 사진 있는 상품 — 구매 가이드와 같은 차례 */
  const score = (p) => (marketCut(market, p.bc) ? 2 : 0) + ((book[p.bc] || {}).im || p.img ? 1 : 0);
  const list = items.map((p, i) => [p, score(p), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map((a) => a[0]);
  const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  const shown = all ? list : list.slice(0, SHOW);
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "22px 10px" }}>
        {shown.map((p, i) => {
          const x = book[p.bc], c = marketCut(market, p.bc), price = pos ? shelfPrice({ bc: p.bc, x, pos, market, fallback: p.price, today }) : 0;
          return (
            <div key={(p.bc || p.name) + "|" + i} role="button" onClick={() => onLocate(p)} style={{ minWidth: 0, cursor: "pointer" }}>
              <Picture p={p} x={x} tag={c ? market.title : null} />
              <span style={{ display: "block", marginTop: 8, fontSize: 12, color: MUTED, lineHeight: 1.4 }}>{p.brand}</span>
              <span style={{ marginTop: 2, fontSize: 14, fontWeight: 500, color: INK, lineHeight: 1.4, wordBreak: "keep-all", overflowWrap: "anywhere",
                display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{p.name}</span>
              <span style={{ display: "block", marginTop: 6 }}>
                {c ? <CutPrice lang={lang} c={c} /> : price > 0 ? <span style={{ fontSize: 16, fontWeight: 700, color: INK, fontVariantNumeric: "tabular-nums" }}>{won(price)}</span> : null}
              </span>
            </div>
          );
        })}
      </div>
      {!all && list.length > SHOW && <div style={{ marginTop: 20 }}><Btn kind="secondary" onClick={() => setAll(true)}>{t(lang, "showAllN", { n: list.length })}</Btn></div>}
      <p style={{ margin: "14px 0 0", fontSize: 12, color: MUTED, lineHeight: 1.5 }}>{t(lang, "priceNote")}</p>
    </>
  );
}

/* 사진 왼쪽 끝 벽과 바닥을 늘여 한 장처럼 잇는다. q: [사진, 바탕색, 먹색 글자, 밝기, 폭, 오른쪽, 위, 겹침%, 글 폭, 글자 크기, 높이, (단색 시작%, 끝%)] */
export function ShelfHero({ look, who, kicker }) {
  const q = look.hero, url = `url(${GUIDE}${q[0]})`, fd = Math.round(q[4] * q[7] / 100), flat = q.length > 11;
  const bright = q[3] > 1 ? `brightness(${q[3]})` : "";
  const mask = `linear-gradient(90deg,transparent${flat ? ` ${q[11]}%,#000 ${q[12]}` : `,#000 ${q[7]}`}%${q[5] > 0 ? ",#000 92%,transparent" : ""})`;
  const ex = (x, at) => <i aria-hidden="true" style={{ position: "absolute", top: -10, bottom: -10, backgroundImage: url, backgroundRepeat: "no-repeat",
    backgroundSize: `3000% ${q[10] + 12}px`, backgroundPosition: `${x} ${q[6] + 4}px`, filter: `blur(3px) ${bright}`.trim(), ...at }} />;
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center", height: 216, margin: `-20px -${PAD}px 28px`, padding: `0 ${PAD}px`, boxSizing: "border-box",
      overflow: "hidden", color: q[2] ? INK : "#FFFFFF", backgroundColor: q[1] }}>
      {!flat && ex("0", { left: -8, right: q[5] + q[4] - fd })}
      {q[5] > 0 && ex("100%", { right: -8, width: q[5] + 8 + Math.round(q[4] * 0.08) })}
      <i aria-hidden="true" style={{ position: "absolute", backgroundImage: url, backgroundSize: "100% 100%", backgroundRepeat: "no-repeat",
        width: q[4], height: q[10], right: q[5], top: q[6], filter: bright || undefined, WebkitMask: mask, mask }} />
      <div style={{ position: "relative", width: q[8] }}>
        {kicker && <p style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 600 }}>{kicker}</p>}
        <h2 style={{ margin: 0, fontSize: q[9], fontWeight: 700, lineHeight: 1.3, letterSpacing: "-.012em", whiteSpace: "nowrap" }}>{look.t2.map((l) => <span key={l} style={{ display: "block" }}>{l}</span>)}</h2>
        {who.length > 0 && <p style={{ margin: "9px 0 0", fontSize: 14, fontWeight: 500, lineHeight: 1.5, wordBreak: "keep-all" }}>{who.slice(0, 2).map((w) => <span key={w} style={{ display: "block" }}>{w}</span>)}</p>}
      </div>
    </div>
  );
}

/* 성분 카드 — 한 장은 가로, 두 장부터 옆으로. c: [이름, 기능, (사진, 맞춤 | 바탕색, 먹색 글자)] */
export function IngCards({ cards }) {
  const one = cards.length === 1, two = cards.length === 2;
  return (
    <div className="ui-swipe" style={{ display: "flex", gap: 10, overflowX: "auto", margin: `0 -${PAD}px`, padding: `0 ${PAD}px` }}>
      {cards.map((c) => {
        const photo = c.length === 5;
        return (
          <div key={c[0]} style={{ position: "relative", flex: one || two ? "1 1 0" : "0 0 200px", minWidth: 0, minHeight: one ? 160 : two ? 236 : 267, boxSizing: "border-box",
            padding: one ? "18px 20px" : "17px 16px 0", borderRadius: 16, overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: one ? "center" : undefined,
            background: photo ? c[3] : PLATE, color: photo && !c[4] ? "#FFFFFF" : INK }}>
            <b style={{ position: "relative", zIndex: 1, width: one && c[2] ? "54%" : undefined, fontSize: 20, fontWeight: 700, lineHeight: 1.3, wordBreak: "keep-all" }}>{c[0]}</b>
            <span style={{ position: "relative", zIndex: 1, marginTop: 4, width: one && c[2] ? "54%" : undefined, fontSize: 14, fontWeight: 500, lineHeight: 1.45, wordBreak: "keep-all" }}>{c[1]}</span>
            {c[2] && (photo
              ? <i aria-hidden="true" style={one
                ? { position: "absolute", right: 0, top: 0, bottom: 0, width: "48%", background: `url(${GUIDE}${c[2]}) 50% 50% / cover no-repeat`, WebkitMask: "linear-gradient(90deg,transparent,#000 24%)", mask: "linear-gradient(90deg,transparent,#000 24%)" }
                : { flex: `1 0 ${two ? 170 : 200}px`, margin: "-6px -16px 0", background: `url(${GUIDE}${c[2]}) 50% 100% / cover no-repeat`, WebkitMask: "linear-gradient(transparent,#000 16%)", mask: "linear-gradient(transparent,#000 16%)" }} />
              : <i aria-hidden="true" style={one
                ? { position: "absolute", right: 16, top: "50%", width: 136, height: 136, marginTop: -68 }
                : { position: "relative", flex: `0 0 ${two ? 130 : 148}px`, width: two ? 130 : 148, margin: "auto auto 16px" }}><FitImg im={c[2]} f={c[3]} /></i>)}
          </div>
        );
      })}
    </div>
  );
}
