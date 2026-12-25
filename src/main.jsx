import React from "react";
import { STORE_CONFIG } from "./store.js";
document.title = "파마스퀘어 익스프레스 " + STORE_CONFIG.name;
import ReactDOM from "react-dom/client";
import KioskApp from "./App.jsx";
import Shell75 from "./Shell75.jsx";
import Rolling from "./Rolling.jsx";
import { mode } from "./usage.js";
/* 75" 입구 DID — 아래쪽 50" 만한 판에 키오스크, 위는 행사 장표(Shell75). 판 안쪽(&inner=1)은 그냥 키오스크.
   ?did=75(PS-OS 미리보기) · ?did=DD-DID-ENT-75T-…(매장 기기 링크), 주소에서 빠져도 이 탭에 기억한 기기 코드(ps_did)로 */
const QS = new URLSearchParams(window.location.search);
let DID = QS.get("did") || "";
/* PS-OS 미리보기 안에서는 기억한 코드를 쓰지 않는다 — 75" 를 한 번 보면 같은 탭의 폰 미리보기까지 75" 판으로 떴다(2026-12-25) */
try { if (!DID && !mode.preview) DID = sessionStorage.getItem("ps_did") || ""; } catch (e) {}
const SHELL75 = !QS.has("inner") && /(^|\D)75(\D|$)/.test(DID);
/* 롤링(?roll=1) — 키오스크 홈과 DID 영상을 차례로 돌리는 자체 페이지(Rolling.jsx, 설정은 public/rolling/rolling.json) */
/* 75" 판도 판 전체를 덮어 돈다(2026-12-22) — 안쪽 키오스크(?inner)에는 걸지 않는다 */
const ROLL = !QS.has("inner") && QS.get("roll") === "1";

/* 키오스크 안에 키오스크 — 3D 월드 실패 화면의 「키오스크」 버튼 같은 링크가 iframe 안에서 키오스크를 열면
   머리줄 · 아래 탭이 두 겹이 된다(2026-11-25 구로 사진). 같은 주소의 바깥 창이 있으면 바깥 창을 바꾼다.
   75″ 판 안쪽(&inner=1)은 일부러 끼운 것이라 그대로 둔다 */
if (!QS.has("inner") && window.top !== window.self) {
  try {
    if (window.top.location.origin === window.location.origin) window.top.location.replace(window.location.href);
  } catch (e) { /* 다른 주소의 바깥 창 — 손대지 않는다 */ }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {SHELL75 ? (ROLL ? <Rolling><Shell75 /></Rolling> : <Shell75 />) : ROLL ? <Rolling><KioskApp /></Rolling> : <KioskApp />}
  </React.StrictMode>
);
