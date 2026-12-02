/* 지점 고르기 — 손님 지도 매대 자리 · 길(자동 생성, scripts/build-guide-cells.mjs) */
import * as G from "./stores/guro/guideCells.js";
import * as H from "./stores/hanam/guideCells.js";
import { STORE } from "./store.js";
import { routeOf } from "./guideMapView.js";

const S = STORE === "hanam" ? H : G;
export const CELLS = S.CELLS;
export const routeTo = (did, code) => routeOf(S.ROUTES, STORE, did, code);
