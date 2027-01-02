import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { normalizeRolling, nextIndex, videoUrl } from "../src/rolling.js";

test("모르는 종류 · 파일 없는 영상은 빼고 값은 기본값으로", () => {
  const c = normalizeRolling({ idleSec: "x", slides: [{ type: "kiosk" }, { type: "video" }, { type: "gif", file: "a" }, { type: "video", file: "a.mp4", sec: 9, fit: "cover" }] });
  assert.equal(c.idleSec, 100);
  assert.deepEqual(c.slides, [{ type: "kiosk", sec: 12 }, { type: "video", file: "a.mp4", sec: 9, fit: "cover" }]);
});

test("슬라이드가 하나도 없으면 키오스크만", () => {
  assert.deepEqual(normalizeRolling(null).slides, [{ type: "kiosk", sec: 12 }]);
  assert.deepEqual(normalizeRolling({ slides: [] }).slides, [{ type: "kiosk", sec: 12 }]);
});

test("끝나면 처음으로", () => {
  assert.equal(nextIndex(0, 3), 1);
  assert.equal(nextIndex(2, 3), 0);
  assert.equal(nextIndex(5, 0), 0);
});

test("영상 주소 — 이름은 public/rolling, http 주소는 그대로", () => {
  assert.equal(videoUrl("a.mp4", "./"), "./rolling/a.mp4");
  assert.equal(videoUrl("/a.mp4", "/guro/"), "/guro/rolling/a.mp4");
  assert.equal(videoUrl("https://x.test/a.mp4", "./"), "https://x.test/a.mp4");
});

test("터치 안내 문구 — 없으면 기본, 빈 배열이면 안 띄움", () => {
  assert.equal(normalizeRolling({}).touch.length, 2);
  assert.deepEqual(normalizeRolling({ touch: [], touchEn: "" }).touch, []);
  assert.equal(normalizeRolling({ touch: [], touchEn: "" }).touchEn, "");
});

import { planFor, inHours, deviceEntry } from "../src/rolling.js";

const KST = (s) => new Date(s + "+09:00");
const cfg = normalizeRolling({
  hours: { start: "08:00", end: "23:00", outside: "dark" },
  slides: [
    { type: "kiosk", sec: 12 },
    { type: "video", file: "xmas.mp4", from: "2026-12-11", to: "2027-01-03" },
    { type: "video", file: "always.mp4" },
  ],
  devices: {
    "DD-DID-PB-50T-V2": { slides: [{ type: "kiosk" }, { type: "video", file: "pb.mp4" }], hours: { start: "09:00", end: "21:00" } },
    "DD-DID-BEA-*": { slides: [{ type: "video", file: "beauty.mp4", to: "2026-12-01" }] },
  },
});

test("기간 안의 영상만 돈다", () => {
  assert.deepEqual(planFor(cfg, "", KST("2026-12-22T12:00:00")).slides.map((s) => s.file || "kiosk"), ["kiosk", "xmas.mp4", "always.mp4"]);
  assert.deepEqual(planFor(cfg, "", KST("2027-01-04T12:00:00")).slides.map((s) => s.file || "kiosk"), ["kiosk", "always.mp4"]);
});

test("운영 시간 밖 — 전체는 검은 화면, 기기 설정이 있으면 그쪽", () => {
  assert.equal(planFor(cfg, "", KST("2026-12-22T23:30:00")).mode, "dark");
  assert.equal(planFor(cfg, "DD-DID-PB-50T-V2", KST("2026-12-22T08:30:00")).mode, "kiosk");
  assert.equal(planFor(cfg, "DD-DID-PB-50T-V2", KST("2026-12-22T10:00:00")).slides[1].file, "pb.mp4");
});

test("기기 코드 — 같은 키 먼저, 없으면 * 키", () => {
  assert.equal(deviceEntry(cfg, "DD-DID-BEA-43T-V2.1").slides[0].file, "beauty.mp4");
  assert.equal(deviceEntry(cfg, "DD-KSK-ENT-V1"), null);
});

test("영상이 하나도 안 남으면 키오스크만", () => {
  assert.equal(planFor(cfg, "DD-DID-BEA-43T-V2.2", KST("2026-12-22T12:00:00")).mode, "kiosk");
});

test("자정을 넘기는 운영 시간", () => {
  const h = { start: "22:00", end: "02:00" };
  assert.equal(inHours(h, "23:30"), true);
  assert.equal(inHours(h, "01:59"), true);
  assert.equal(inHours(h, "12:00"), false);
  assert.equal(inHours(null, "03:00"), true);
});

test("touch: false 인 영상 장만 터치 안내를 끈다 — 지점 기기는 * 키로 지점 영상까지, 가챠 영상은 내림(2026-12-25)", () => {
  const raw = JSON.parse(readFileSync(new URL("../public/rolling/rolling.json", import.meta.url), "utf8"));
  const cfg = normalizeRolling(raw);
  const day = new Date("2027-01-02T03:00:00Z");
  const hn = planFor(cfg, "DD-KSK-ENT-V1", day).slides.filter((s) => s.type === "video");
  const gr = planFor(cfg, "DD-DID-ENT-75T-V2", day).slides.filter((s) => s.type === "video");
  assert.ok(![...hn, ...gr].some((s) => /gacha/.test(s.file)));
  assert.ok(hn.some((s) => s.file === "2701-core-item-hanam.mp4" && s.touch === false) && gr.some((s) => s.file === "2701-core-item-guro.mp4" && s.touch === false));
  assert.ok(!hn.some((s) => /core-item-guro/.test(s.file)) && !gr.some((s) => /core-item-hanam/.test(s.file)));
  for (const l of [hn, gr]) assert.ok(l.filter((s) => s.touch === false).length === 3 && l.every((s) => s.touch === false || s.touch === undefined));
  for (const did of ["DD-KSK-ENT-V1", "DD-DID-ENT-75T-V2"]) {
    const files = (t) => planFor(cfg, did, new Date(t)).slides.map((s) => s.file || "");
    assert.ok(!files("2027-01-04T03:00:00Z").some((f) => /gacha/.test(f)));
    assert.ok(files("2027-01-31T03:00:00Z").some((f) => /2701-core-item/.test(f)));   /* 코어 아이템은 1월 말까지(2027-01-01 사용자) */
    assert.ok(!files("2027-02-01T03:00:00Z").some((f) => /core-item/.test(f)));
  }
});

test("새해 댓글 이벤트가 1월 15일까지 첫 영상으로, 연말 합본은 1월 3일까지 그다음으로 돌고, 영상 사이마다 키오스크 홈이 한 번 선다(2026-12-26)", () => {
  const cfg = normalizeRolling(JSON.parse(readFileSync(new URL("../public/rolling/rolling.json", import.meta.url), "utf8")));
  for (const [did, store] of [["DD-KSK-ENT-V1", "hanam"], ["DD-DID-ENT-75T-V2", "guro"]]) {
    const at = (t) => planFor(cfg, did, new Date(t)).slides;
    for (const t of ["2027-01-01T03:00:00Z", "2027-01-03T13:59:00Z"]) {
      const l = at(t);
      assert.deepEqual(l.map((s) => s.file || s.type), ["kiosk", `2701-newyear-${store}.mp4`, "kiosk", `2612-xmas-mix-${store}.mp4`, "kiosk", "2612-pami-mio-reel.mp4", "kiosk", "2612-pami-ornament-adieu.mp4", "kiosk", `2701-core-item-${store}.mp4`]);
      assert.equal(l[1].touch, false);
    }
    for (const t of ["2027-01-04T03:00:00Z", "2027-01-15T13:00:00Z"]) assert.deepEqual(at(t).map((s) => s.file || s.type), ["kiosk", `2701-newyear-${store}.mp4`, "kiosk", `2701-core-item-${store}.mp4`]);
    assert.deepEqual(at("2027-01-16T03:00:00Z").map((s) => s.file || s.type), ["kiosk", `2701-core-item-${store}.mp4`]);
  }
});

test("PS-OS 에서 내린 영상은 그 지점에서만 빠지고 키오스크 홈은 잇달아 서지 않는다", () => {
  const cfg = normalizeRolling({ slides: [{ type: "kiosk" }, { type: "video", file: "a.mp4" }, { type: "kiosk" }, { type: "video", file: "b.mp4" }] });
  const now = new Date("2026-12-26T03:00:00Z");
  const names = (off, store) => planFor(cfg, "X", now, off, store).slides.map((s) => s.file || s.type);
  assert.deepEqual(names(["guro:a.mp4"], "guro"), ["kiosk", "b.mp4"]);
  assert.deepEqual(names(["guro:a.mp4"], "hanam"), ["kiosk", "a.mp4", "kiosk", "b.mp4"]);
  assert.equal(planFor(cfg, "X", now, ["guro:a.mp4", "guro:b.mp4"], "guro").mode, "kiosk");
  assert.deepEqual(names([], "guro"), ["kiosk", "a.mp4", "kiosk", "b.mp4"]);
});

test("롤링 폴더의 영상은 모두 목록이나 보관(archive)에 적혀 있다 — 내린 영상이 이름만 남지 않게", () => {
  const dir = new URL("../public/rolling/", import.meta.url), raw = JSON.parse(readFileSync(new URL("rolling.json", dir), "utf8"));
  const used = new Set([raw, ...Object.values(raw.devices)].flatMap((d) => (d.slides || []).map((s) => s.file)).concat((raw.archive || []).flatMap((a) => [a.file, ...(a.prev || [])])));
  assert.deepEqual(readdirSync(dir).filter((f) => /\.mp4$/.test(f) && !used.has(f)), []);
  for (const a of raw.archive) assert.ok(a.store && a.name && /^\d{4}-\d{2}-\d{2}$/.test(a.to));
  assert.equal(normalizeRolling(raw).archive, undefined);
});

test("구로 43인치 V2.2 한 대만 줄인 영상(720×1280)을 시험으로 튼다 — 다른 기기는 그대로(2026-12-30)", () => {
  const cfg = normalizeRolling(JSON.parse(readFileSync(new URL("../public/rolling/rolling.json", import.meta.url), "utf8")));
  const files = (did) => planFor(cfg, did, new Date("2027-01-02T07:00:00Z")).slides.map((s) => s.file).filter(Boolean);
  const base = ["2701-newyear-guro.mp4", "2612-xmas-mix-guro.mp4", "2612-pami-mio-reel.mp4", "2612-pami-ornament-adieu.mp4", "2701-core-item-guro.mp4"];
  assert.deepEqual(files("DD-DID-BEA-43T-V2.2"), ["2701-newyear-guro-720.mp4", "2612-xmas-mix-guro-720.mp4", base[2], base[3], "2701-core-item-guro-720.mp4"]);
  for (const did of ["DD-DID-BEA-43T-V2.1", "DD-DID-ENT-75T-V2", "DD-DID-PB-50T-V2"]) assert.deepEqual(files(did), base);
});

test("정가로 잘못 나간 12월 코어 아이템 영상은 어느 기기에도 걸리지 않는다(2027-01-01)", () => {
  const raw = JSON.parse(readFileSync(new URL("../public/rolling/rolling.json", import.meta.url), "utf8"));
  const on = [raw, ...Object.values(raw.devices)].flatMap((d) => (d.slides || []).map((s) => s.file || ""));
  assert.ok(!on.some((f) => /^2612-core-item/.test(f)));
});
