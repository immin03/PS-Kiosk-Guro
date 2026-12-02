import { useState } from "react";
import FloorPlan from "./FloorPlan.jsx";
import GuideMap from "./GuideMap.jsx";
import { RACK_BY_CODE } from "./rackLayout.js";

/* 홈 매장 지도 — 처음은 구역 그림 그대로(2026-12-02 사용자 「처음에 이 뷰는 유지시켜」), 구역을 누르거나 키우면 손님 지도.
   손님 지도에서 전체 보기로 줄이면 다시 구역 그림으로 돌아온다 */
export default function HomeMap({ lang, heading, did, onRackClick }) {
  const [area, setArea] = useState(null);
  if (!area) return <FloorPlan lang={lang} heading={heading} onOpen={(codes) => setArea(codes || [])} />;
  return <GuideMap lang={lang} heading={heading} did={did} area={area} onWhole={() => setArea(null)}
    onRack={(code) => { const r = RACK_BY_CODE[code]; if (r) onRackClick(r); }} />;
}
