/* 지점 고르기 — 매대 칸 사진(누끼 먼저). 실제 값은 src/stores/<지점>/rackThumbs.js(자동 생성, scripts/rack-thumbs.py) */
import * as G from "./stores/guro/rackThumbs.js";
import * as H from "./stores/hanam/rackThumbs.js";
import { STORE } from "./store.js";

export const RACK_THUMB = (STORE === "hanam" ? H : G).RACK_THUMB;
