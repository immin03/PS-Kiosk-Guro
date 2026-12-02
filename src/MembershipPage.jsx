import { useState } from "react";
import { Section, Rows, Row, Thumb, Seg, Btn, INK, SUB, MUTED, LINE, PLATE, MINT, PAD, LEAD } from "./ui.jsx";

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

const PERKS = [
  { emoji: "🔁", title: "다시 살수록 더 좋아요", sub: "같은 상품을 주기대로 다시 사면 다음 구매 쿠폰" },
  { emoji: "🏅", title: "이달의 구역 1위", sub: "구역마다 가장 많이 산 멤버에게 신상품 먼저" },
  { emoji: "🎁", title: "함께한 날 축하", sub: "100일, 6개월, 1년이 될 때마다 기념 혜택" },
];

/* 함께한 날 — 텀은 짧게(「1 · 3 · 5년은 텀이 너무 길어」), 카드 3단(「이거도 카드 3단으로」) */
const DAYS = [
  { k: "100일", v: "기념 쿠폰" },
  { k: "6개월", v: "작은 선물" },
  { k: "1년", v: "멤버 초대 행사" },
];

/* 회원 종류 — 흰 카드 두 장 나란히, 「일반가」 「회원가」를 크게(2026-12-03 시안 B 고름, 민트 판 + 체크 카드는 「촌스럽잖아」로 버림) */
function PlanSide() {
  const box = (on) => ({ flex: 1, minWidth: 0, borderRadius: 12, padding: "16px 14px", border: `1.5px solid ${on ? MINT : LINE}`, background: "#FFFFFF" });
  const li = (on) => ({ fontSize: 13, color: on ? INK : MUTED, lineHeight: 1.5, padding: "3px 0", wordBreak: "keep-all" });
  return (
    <div style={{ display: "flex", gap: 8 }}>
      {PLANS.map((p) => (
        <div key={p.name} style={box(p.on)}>
          <div style={{ fontSize: 13, fontWeight: 600, color: p.on ? INK : MUTED }}>{p.name}</div>
          <div style={{ marginTop: 6, fontSize: 22, fontWeight: 700, color: p.on ? INK : MUTED, letterSpacing: "-0.01em" }}>{p.on ? "회원가" : "일반가"}</div>
          <div style={{ margin: "12px 0 10px", height: 1, background: LINE }} />
          {(p.on ? p.items.slice(1) : ["적립 없음", "가족 묶기 없음"]).map((t) => <div key={t} style={li(p.on)}>{t}</div>)}
          <div style={{ marginTop: 10, fontSize: 13, fontWeight: 600, color: p.on ? MINT : MUTED }}>{p.price}</div>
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
          <PlanSide />
        </Section>

        <Section title="가족과 함께">
          <Seg full items={[["me", "나"], ["two", "우리 둘"], ["home", "우리 집"]]} value={fam} onChange={setFam} />
          <FamilyCard f={FAMILY[fam]} />
        </Section>

        <Section title="멤버만의 혜택">
          <Rows>{PERKS.map((p) => <Row key={p.title} lead={<Thumb emoji={p.emoji} size={40} />} title={p.title} sub={p.sub} />)}</Rows>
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
