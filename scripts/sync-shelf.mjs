#!/usr/bin/env node
/* 매대 상세 머리 화보 · 성분 카드를 PS-OS 구매 가이드(go/<지점>.html, 2026-12-17 디렉터 1안)에서 떠 온다.
   → src/stores/<지점>/shelfLook.js. 정본은 PS-OS catalog/go-shelf-look.json 이고 여기서는 고치지 않는다.
     PS_OS_GO=/경로/ps-os/go node scripts/sync-shelf.mjs */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";
const HERE = dirname(fileURLToPath(import.meta.url));
const GO = process.env.PS_OS_GO || resolve(os.homedir(), "Projects", "ps-os", "go");
for (const store of ["guro", "hanam"]) {
  const line = readFileSync(resolve(GO, store + ".html"), "utf8").split("\n").find((l) => l.startsWith("var D = "));
  if (!line) throw new Error(store + ": 구매 가이드에서 매대 자료를 못 찾음");
  const D = JSON.parse(line.slice(8).replace(/;\s*$/, "")), out = {};
  for (const [k, d] of Object.entries(D)) {
    const x = {};
    if (d.hero && d.t2) { x.hero = d.hero; x.t2 = d.t2; }
    if (d.cards) x.cards = d.cards;
    if (Object.keys(x).length) out[k] = x;
  }
  writeFileSync(resolve(HERE, "..", "src", "stores", store, "shelfLook.js"),
    "/* 자동 생성 — scripts/sync-shelf.mjs. 매대 상세 머리 화보 · 성분 카드 */\nexport const SHELF = {\n" +
    Object.entries(out).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n};\n");
  console.log(store, Object.keys(out).length, "매대");
}
