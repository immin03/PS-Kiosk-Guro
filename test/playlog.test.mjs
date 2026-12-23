import test from "node:test";
import assert from "node:assert/strict";
import { createPlaylog } from "../src/playlog.js";

const mk = (o = {}) => {
  const sent = []; const mem = {}; const c = { t: Date.parse("2026-12-23T01:10:00Z") };
  const p = createPlaylog({ store: "hanam", device: "DD-KSK-ENT-V1", now: () => c.t,
    storage: { getItem: (k) => mem[k] || null, setItem: (k, v) => { mem[k] = v; } },
    fetchFn: (u, r) => { sent.push(...JSON.parse(r.body).p_events); return Promise.resolve({ ok: true, status: 200 }); }, ...o });
  return { p, sent, c, mem };
};

test("처음 돈 영상은 곧바로 보내고, 나머지는 한 시간에 한 줄로 묶는다", async () => {
  const { p, sent, c } = mk();
  p.video("스노우볼 가챠 하남 (QR gacha-hn)"); await p.flush();
  assert.equal(sent.length, 1);
  assert.deepEqual([sent[0].kind, sent[0].target, sent[0].value, sent[0].src, sent[0].page], ["seen", "영상/스노우볼 가챠 하남", 1, "DD-KSK-ENT-V1", "rolling"]);
  p.video("스노우볼 가챠 하남 (QR gacha-hn)"); p.video("스노우볼 가챠 하남"); await p.tick();
  assert.equal(sent.length, 1);
  c.t += 3600e3; await p.tick();
  assert.equal(sent.length, 2);
  assert.equal(sent[1].value, 2);
  assert.equal(sent[1].at, "2026-12-23T01:59:59.000Z");
});

test("배너는 하루에 한 번, 날이 바뀌면 다시", async () => {
  const { p, sent, c } = mk();
  p.banner("윈터 마켓"); p.banner("윈터 마켓"); await p.tick();
  assert.equal(sent.length, 1);
  c.t += 24 * 3600e3; p.banner("윈터 마켓"); await p.tick();
  assert.deepEqual(sent.map((x) => x.sid), ["cre-2026-12-23", "cre-2026-12-24"]);
});

test("인터넷이 끊기면 두었다가 다시 보내고, 새로 켜도 남아 있다", async () => {
  let ok = false; const got = [];
  const f = (u, r) => { if (!ok) return Promise.reject(new Error("off")); got.push(...JSON.parse(r.body).p_events); return Promise.resolve({ ok: true, status: 200 }); };
  const a = mk({ fetchFn: f }); a.p.touch("파미와 미오 릴스"); await a.p.flush();
  assert.equal(a.p.state().q.length, 1);
  ok = true;
  const b = createPlaylog({ store: "hanam", device: "DD-KSK-ENT-V1", now: () => a.c.t, fetchFn: f, storage: { getItem: (k) => a.mem[k] || null, setItem() {} } });
  await b.flush();
  assert.equal(got[0].target, "터치/파미와 미오 릴스");
});

test("기기 코드가 없거나 세지 않는 창이면 아무것도 쌓지 않는다", async () => {
  for (const o of [{ device: "" }, { enabled: false }]) {
    const { p, sent } = mk(o); p.video("a"); p.banner("b"); p.touch("c"); await p.tick();
    assert.equal(sent.length, 0); assert.equal(p.state().q.length, 0);
  }
});
