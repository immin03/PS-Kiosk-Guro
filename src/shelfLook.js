/* 지점 고르기 — 매대 상세 머리 화보 · 성분 카드. 실제 값은 src/stores/<지점>/shelfLook.js(자동 생성, scripts/sync-shelf.mjs) */
import { SHELF as G } from "./stores/guro/shelfLook.js";
import { SHELF as H } from "./stores/hanam/shelfLook.js";
import { STORE } from "./store.js";

export const SHELF = STORE === "hanam" ? H : G;
