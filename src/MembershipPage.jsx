import { useState } from "react";
import { Section, Rows, Row, Thumb, Seg, Btn, INK, SUB, MUTED, SOFT, MINT, PAD } from "./ui.jsx";

/* 파마즈 멤버십 — 공개 전 페이지(2026-12-03 사용자 「키오스크에 공개 전 페이지로, 다른 페이지랑 비교해 가면서 최선안으로」).
 * 메뉴 · 홈 카드에는 걸지 않고 ?view=membership 주소로만 연다. 정한 것 · 디자인 기록은 PS-OS 매장 운영 › 멤버십(catalog/membership.json).
 * 꼴은 프로모션 상세와 같은 결 — 머리 글 + Section · Rows 목록, 버튼은 본문 끝 한 줄(따로 띄운 아래 버튼 줄 없음).
 * 연회비 없음(「연회비를 누가 하노」), 가입은 무료. 혜택 내용은 확정 전 시안이라 한국어만. */

const FAMILY = {
  me: "혼자 쓰는 멤버. 구매할 때마다 적립돼요.",
  two: "둘이 함께 쓰면 적립이 한곳에 모이고, 누가 사도 같은 회원가예요.",
  home: "아이와 부모님까지 한 가족으로 묶어요. 가족 상품 묶음 혜택도 함께.",
};

const PERKS = [
  { emoji: "🔁", title: "다시 살수록 더 좋아요", sub: "같은 상품을 주기대로 다시 사면 다음 구매 쿠폰" },
  { emoji: "🏅", title: "이달의 구역 1위", sub: "구역마다 가장 많이 산 멤버에게 신상품 먼저" },
  { emoji: "🎁", title: "함께한 날 축하", sub: "100일, 6개월, 1년이 될 때마다 기념 혜택" },
];

/* 함께한 날 — 텀은 짧게(「1 · 3 · 5년은 텀이 너무 길어」 2026-12-03) */
const DAYS = [
  { k: "100일", v: "기념 쿠폰" },
  { k: "6개월", v: "작은 선물" },
  { k: "1년", v: "멤버 초대 행사" },
];

export default function MembershipPage({ onJoin }) {
  const [fam, setFam] = useState("two");
  return (
    <div style={{ padding: `24px ${PAD}px 32px` }}>
      <Section>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600, color: INK, lineHeight: 1.35, wordBreak: "keep-all" }}>
          파마즈 멤버가 되면<br />모든 상품을 회원가로
        </h1>
        <p style={{ margin: "6px 0 0", fontSize: 14, fontWeight: 500, color: SUB, lineHeight: 1.5 }}>가입은 무료, 가족과 함께 써요.</p>
      </Section>

      <Section title="회원 종류">
        <Rows>
          <Row title="비회원" sub="일반가로 구매" trail="가입 없이" />
          <Row title="파마즈 멤버" sub="모든 상품 회원가, 구매할 때마다 적립" trail={<b style={{ color: MINT, fontWeight: 600 }}>가입 무료</b>} />
        </Rows>
      </Section>

      <Section title="가족과 함께">
        <Seg full items={[["me", "나"], ["two", "우리 둘"], ["home", "우리 집"]]} value={fam} onChange={setFam} />
        <p style={{ margin: "12px 0 0", fontSize: 14, color: INK, lineHeight: 1.55, wordBreak: "keep-all" }}>{FAMILY[fam]}</p>
      </Section>

      <Section title="멤버만의 혜택">
        <Rows>{PERKS.map((p) => <Row key={p.title} lead={<Thumb emoji={p.emoji} size={40} />} title={p.title} sub={p.sub} />)}</Rows>
      </Section>

      <Section title="함께한 날">
        <div style={{ borderTop: `1px solid ${SOFT}` }}>
          <Rows>{DAYS.map((d) => (
            /* 이름 · 값 줄은 위쪽 맞춤 — 프로모션 상세 혜택 줄과 같은 꼴 */
            <div key={d.k} style={{ display: "flex", alignItems: "flex-start", gap: 16, padding: "13px 0" }}>
              <span style={{ width: 64, flexShrink: 0, fontSize: 14, fontWeight: 600, color: INK, fontVariantNumeric: "tabular-nums" }}>{d.k}</span>
              <span style={{ flex: 1, fontSize: 14, color: INK, lineHeight: 1.5 }}>{d.v}</span>
            </div>
          ))}</Rows>
        </div>
        <p style={{ margin: "10px 0 0", fontSize: 12, color: MUTED }}>혜택 내용은 공개 전 시안이에요.</p>
      </Section>

      {onJoin && <Btn onClick={onJoin}>무료로 가입하기</Btn>}
    </div>
  );
}
