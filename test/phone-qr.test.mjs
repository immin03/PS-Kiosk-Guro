import test from "node:test";
import assert from "node:assert/strict";
import { phoneQrUrl } from "../src/arcade/phoneQr.js";

/* 기록 주소가 받는 꼴 — ps-os middleware.js QR_PATH 와 같다 */
const QR_PATH = /^\/q\/([a-z0-9][a-z0-9-]{0,39})(?:\/([A-Za-z0-9][A-Za-z0-9.-]{2,41}))?\/?$/;

test("휴대폰 QR 은 화면 · 지점 키와 기기 코드를 담은 기록 주소", () => {
  assert.equal(phoneQrUrl("pamitop", "hanam", "DD-KSK-ENT-V1"), "https://guide.phamasquare.com/q/ph-top-hn/DD-KSK-ENT-V1");
  assert.equal(phoneQrUrl("search", "guro"), "https://guide.phamasquare.com/q/ph-home-gr", "게임 · 월드가 아니면 키오스크 홈");
  for (const p of ["home", "pamitop", "pamibread", "world"]) for (const s of ["guro", "hanam"])
    assert.match(new URL(phoneQrUrl(p, s, "DD-DID-BEA-43T-V2.1")).pathname, QR_PATH);
});
