import assert from "node:assert/strict";
import test from "node:test";
import { createFreshness, entryOf } from "../src/freshness.js";

const site = { js: "a", data: "1", up: true, jsUp: true };
const make = (o = {}) => {
  const st = { ...site, ...o }, mem = new Map(); let reloads = 0;
  const res = (body, type = "text/html") => ({ ok: true, text: async () => body, headers: { get: () => type } });
  const fetchFn = async (url) => {
    if (!st.up) throw new Error("offline");
    if (url.endsWith("manifest.json")) return res(JSON.stringify({ currentVersion: st.data }));
    if (url.endsWith(".js")) return st.jsUp ? res("", "application/javascript") : res("<html>", "text/html");
    return res(`<script type="module" crossorigin src="./assets/index-${st.js}.js"></script>`);
  };
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const boot = () => createFreshness({ entry: "./assets/index-a.js", fetchFn, htmlUrl: "https://k.test/hanam/", manifestUrl: "https://k.test/hanam/data/hanam/manifest.json", storage, reload: () => { reloads++; } });
  return { st, boot, f: boot(), n: () => reloads };
};

test("빌드본의 시작 스크립트만 읽습니다", () => {
  assert.equal(entryOf('<script type="module" crossorigin src="./assets/index-x.js"></script>'), "./assets/index-x.js");
  assert.equal(entryOf('<script type="module" src="/src/main.jsx"></script>'), null);
});

test("바뀐 것이 없으면 새로고침하지 않습니다", async () => {
  const t = make(); await t.f.check(); await t.f.check();
  assert.equal(t.f.apply(true), false); assert.equal(t.n(), 0);
});

test("코드나 상품 자료가 바뀌면 손님이 없을 때만 새로고침합니다", async () => {
  for (const k of ["js", "data"]) {
    const t = make(); await t.f.check(); t.st[k] = "new"; await t.f.check();
    assert.equal(t.f.apply(false), false); assert.equal(t.n(), 0);
    assert.equal(t.f.apply(true), true); assert.equal(t.n(), 1);
  }
});

test("인터넷이 끊기거나 새 스크립트가 아직 안 열리면 기다립니다", async () => {
  const t = make(); await t.f.check(); t.st.js = "new"; t.st.jsUp = false;
  await t.f.check(); assert.equal(t.f.apply(true), false);
  t.st.up = false; await t.f.check(); assert.equal(t.f.apply(true), false);
  t.st.up = t.st.jsUp = true; await t.f.check(); assert.equal(t.f.apply(true), true);
});

test("새로고침해도 옛 화면이면 되풀이하지 않습니다", async () => {
  const t = make(); await t.f.check(); t.st.js = "new"; await t.f.check(); t.f.apply(true);
  const again = t.boot(); await again.check(); assert.equal(again.apply(true), false); assert.equal(t.n(), 1);
});
