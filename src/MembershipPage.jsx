import { useState } from "react";
import { Section, Seg, Btn, INK, SUB, MUTED, LINE, PLATE, MINT, PAD, LEAD } from "./ui.jsx";

/* 파마즈 멤버십 — 공개 전 페이지(2026-12-03 사용자 「키오스크에 공개 전 페이지로, 다른 페이지랑 비교해 가면서 최선안으로」).
 * 메뉴 · 홈 카드에는 걸지 않고 ?view=membership 주소로만 연다. 정한 것 · 디자인 기록은 PS-OS 매장 운영 › 멤버십(catalog/membership.json).
 * 꼴은 PS-OS v8 시안 그대로(2026-12-03 「이거랑 왤케 달라?」): 굵은 머리 제목, 회원 종류 카드 두 장, 함께한 날 카드 3단,
 * 아래 탭 위에 붙는 고정 버튼 줄. 본문 글은 한 꼴(BODY)로 통일(「둘 다 같은 바디카피인데 하나로 통일해」).
 * 연회비 없음, 가입은 무료. 혜택 내용은 확정 전 시안이라 한국어만. */

const BODY = { margin: 0, ...LEAD };

const PLANS = [
  { name: "비회원", price: "가입 없이", items: ["일반가로 구매", "파마스퀘어 월드 둘러보기"] },
  { name: "파마즈 멤버", price: "가입 무료", on: true, items: ["모든 상품 회원가", "구매할 때마다 적립", "가족 카드 함께 쓰기", "신상품 먼저 써 보기"] },
];

/* 가족과 함께 — 탭을 바꾸면 카드 통째로 바뀐다(2026-12-03 「탭으로까지 만들었는데 밑에 줄글만 바뀌는 게 말이 됨?」).
 * 사람 수 그림 + 한 줄 제목 + 이름 · 값 세 줄(위쪽 맞춤) */
const FAMILY = {
  me: { who: ["🙂"], head: "나 혼자 쓰는 멤버", rows: [["함께 쓰는 사람", "나"], ["적립", "내 이름으로 차곡차곡"], ["더 받는 것", "다시 살 때 쿠폰"]] },
  two: { who: ["🙂", "😊"], head: "둘이 쓰면 적립이 한곳에", rows: [["함께 쓰는 사람", "나와 한 사람 더"], ["적립", "누가 사도 한곳에 모여요"], ["더 받는 것", "둘 다 회원가, 함께한 날 축하도 같이"]] },
  home: { who: ["👩", "👨", "👧", "👵"], head: "아이와 부모님까지 한 가족", rows: [["함께 쓰는 사람", "가족 모두"], ["적립", "온 가족 구매가 한곳에"], ["더 받는 것", "가족 상품 묶음 혜택"]] },
};
function FamilyCard({ f }) {
  return (
    <div style={{ marginTop: 12, borderRadius: 14, background: PLATE, padding: "18px 18px 8px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ display: "flex" }}>
          {f.who.map((e, i) => (
            <span key={i} aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 999, background: "#FFFFFF", border: `2px solid ${PLATE}`,
              marginLeft: i ? -10 : 0, display: "grid", placeItems: "center", fontSize: 20, lineHeight: 1 }}>{e}</span>
          ))}
        </div>
        <b style={{ fontSize: 17, fontWeight: 700, color: INK, wordBreak: "keep-all" }}>{f.head}</b>
      </div>
      <div style={{ marginTop: 10 }}>
        {f.rows.map(([k, v], i) => (
          <div key={k} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "11px 0", borderTop: i ? `1px solid ${LINE}` : "none" }}>
            <span style={{ width: 92, flexShrink: 0, fontSize: 14, color: MUTED, lineHeight: 1.5 }}>{k}</span>
            <span style={{ flex: 1, fontSize: 15, fontWeight: 500, color: INK, lineHeight: 1.5, wordBreak: "keep-all" }}>{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 멤버만의 혜택 — 하나씩 카드 한 장으로 또렷이(2026-12-03 「하나씩 확실히 보여줘 중복하지 말고」).
 * 「함께한 날 축하」는 아래 함께한 날 칸과 겹쳐 뺐다. 카드 꼴은 가족 카드와 같게: 그림 + 제목, 한 줄 설명, 조건 · 받는 것 두 줄 */
const PERKS = [
  { emoji: "🔁", title: "다시 살수록 더 좋아요", sub: "늘 쓰는 상품을 다 쓸 즈음 다시 사면, 다음 구매가 가벼워져요.",
    rows: [["조건", "같은 상품을 주기대로 다시 구매"], ["받는 것", "다음 구매 쿠폰"]] },
  { emoji: "🏅", title: "이달의 구역 1위", sub: "구역마다 그달 가장 많이 산 멤버 한 사람을 뽑아요.",
    rows: [["조건", "구역별 이달 구매 1위"], ["받는 것", "매장에 나오기 전 신상품을 먼저"]] },
];
function PerkCard({ p }) {
  return (
    <div style={{ borderRadius: 14, background: PLATE, padding: "18px 18px 8px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 999, background: "#FFFFFF", flexShrink: 0,
          display: "grid", placeItems: "center", fontSize: 20, lineHeight: 1 }}>{p.emoji}</span>
        <b style={{ fontSize: 17, fontWeight: 700, color: INK, wordBreak: "keep-all" }}>{p.title}</b>
      </div>
      <p style={{ ...BODY, marginTop: 10 }}>{p.sub}</p>
      <div style={{ marginTop: 6 }}>
        {p.rows.map(([k, v], i) => (
          <div key={k} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "11px 0", borderTop: `1px solid ${LINE}` }}>
            <span style={{ width: 92, flexShrink: 0, fontSize: 14, color: MUTED, lineHeight: 1.5 }}>{k}</span>
            <span style={{ flex: 1, fontSize: 15, fontWeight: i ? 600 : 500, color: INK, lineHeight: 1.5, wordBreak: "keep-all" }}>{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 함께한 날 — 텀은 짧게(「1 · 3 · 5년은 텀이 너무 길어」), 카드 3단(「이거도 카드 3단으로」) */
const DAYS = [
  { k: "100일", v: "기념 쿠폰" },
  { k: "6개월", v: "작은 선물" },
  { k: "1년", v: "멤버 초대 행사" },
];

/* 회원 종류 — 한 장 안에서 두 칸을 줄마다 맞춰 견줌(2안 꼴), 글은 1안 그대로(2026-12-03 「형태 2안이 좋은데 워딩은 1안이 직관적」).
 * 멤버 칸 머리 오른쪽에 「가입 무료」, 혜택은 체크, 비회원 칸은 대시만 */
const Tick = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }}>
    <path d="M3 8.4 6.4 11.6 13 4.6" stroke={MINT} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Dash = () => <span aria-hidden="true" style={{ width: 14, flexShrink: 0, color: "#C4CAD1", textAlign: "center", lineHeight: 1.5 }}>–</span>;
function Plans() {
  const m = PLANS[1];
  const col = { flex: 1, minWidth: 0, padding: "0 16px" };
  const left = { flex: "0 0 28%", minWidth: 0, padding: "0 16px", borderRight: `1px solid ${LINE}` };
  return (
    <div style={{ borderRadius: 14, border: `1.5px solid ${MINT}`, overflow: "hidden" }}>
      <div style={{ display: "flex", padding: "18px 0 16px" }}>
        <div style={left}>
          <div style={{ fontSize: 13, fontWeight: 600, color: MUTED }}>비회원</div>
          <div style={{ marginTop: 4, fontSize: 20, fontWeight: 700, color: MUTED }}>일반가</div>
        </div>
        <div style={col}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: INK }}>{m.name}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: MINT }}>{m.price}</span>
          </div>
          <div style={{ marginTop: 4, fontSize: 20, fontWeight: 700, color: INK }}>회원가</div>
        </div>
      </div>
      {m.items.slice(1).map((t) => (
        <div key={t} style={{ display: "flex", borderTop: `1px solid ${LINE}`, padding: "12px 0" }}>
          <div style={{ ...left, display: "flex" }}><Dash /></div>
          <div style={{ ...col, display: "flex", gap: 8, fontSize: 14, fontWeight: 500, color: INK, lineHeight: 1.5, wordBreak: "keep-all" }}><Tick />{t}</div>
        </div>
      ))}
    </div>
  );
}

export default function MembershipPage({ onJoin }) {
  const [fam, setFam] = useState("two");
  const [soon, setSoon] = useState(false);
  /* 내 회원 확인은 아직 조회 화면이 없다(가입 덮개는 등록만) — 눌러도 「준비 중」만 알린다 */
  const check = () => { setSoon(true); setTimeout(() => setSoon(false), 1600); };
  return (
    <>
      <div style={{ padding: `24px ${PAD}px 8px` }}>
        <Section>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: INK, lineHeight: 1.4, wordBreak: "keep-all" }}>
            파마즈 멤버가 되면<br />모든 상품을 회원가로
          </h1>
          <p style={{ ...BODY, marginTop: 6 }}>가입은 무료, 다시 살수록 혜택이 쌓여요.</p>
        </Section>

        <Section title="회원 종류">
          <Plans />
        </Section>

        <Section title="가족과 함께">
          <Seg full items={[["me", "나"], ["two", "우리 둘"], ["home", "우리 집"]]} value={fam} onChange={setFam} />
          <FamilyCard f={FAMILY[fam]} />
        </Section>

        <Section title="멤버만의 혜택">
          <div style={{ display: "grid", gap: 10 }}>{PERKS.map((p) => <PerkCard key={p.title} p={p} />)}</div>
        </Section>

        <Section title="함께한 날">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
            {DAYS.map((d) => (
              <div key={d.k} style={{ border: `1px solid ${LINE}`, borderRadius: 10, padding: "14px 8px", textAlign: "center" }}>
                <b style={{ display: "block", fontSize: 16, fontWeight: 700, color: INK }}>{d.k}</b>
                <span style={{ display: "block", marginTop: 4, fontSize: 13, color: MUTED, wordBreak: "keep-all" }}>{d.v}</span>
              </div>
            ))}
          </div>
          <p style={{ margin: "10px 0 0", fontSize: 12, color: MUTED }}>혜택 내용은 공개 전 시안이에요.</p>
        </Section>
      </div>

      {/* 아래 고정 버튼 줄 — 아래 탭(높이 48) 바로 위에 붙는다. 흰 바탕 + 윗선 한 줄, 주 버튼 오른쪽 */}
      {onJoin && (
        <div style={{ position: "sticky", bottom: 48, zIndex: 90, display: "flex", gap: 8, padding: `12px ${PAD}px`,
          background: "#FFFFFF", borderTop: `1px solid ${LINE}` }}>
          <div style={{ flex: "0 0 38%" }}><Btn kind="secondary" onClick={check}>{soon ? "준비 중이에요" : "내 회원 확인"}</Btn></div>
          <div style={{ flex: 1 }}><Btn onClick={onJoin}>무료로 가입하기</Btn></div>
        </div>
      )}
    </>
  );
}
