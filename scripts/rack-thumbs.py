#!/usr/bin/env python3
"""매대 칸 사진 고르기 — 검색 「세부 항목」 칸에 쓸 사진을 매대마다 하나씩 고른다(2026-12-20).

그 매대 상품 중 누끼(투명 바탕 또는 테두리가 흰 사진)를 먼저 고르고, 없으면 사진 있는 첫 상품.
결과는 src/stores/<지점>/rackThumbs.js 에 바코드로 적는다(화면은 검색 색인에서 그 바코드 사진을 쓴다).
고른 사진에 바탕 판(연회색 사각 등)이 남아 있으면 이 맥의 사물 누끼(~/.local/bin/objcut, Vision)로 따서
public/rack-thumbs/<바코드>.webp 로 두고 RACK_CUT 에 적는다(2026-12-20 사용자 「이런건 누끼정리좀 해야지」).

  python3 scripts/rack-thumbs.py        두 지점 다시 만들기(몇 분)
  python3 scripts/rack-thumbs.py --picks 눈으로 고른 칸(rack-thumb-picks.json)만 다시 얹기(몇 초)
상품 · 사진이 바뀌면(npm run sync:racks 뒤) 한 번 돌려 커밋한다. Pillow 필요.
"""
import json, os, re, subprocess, sys, tempfile
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def score(path):
    """누끼 점수(0~1). 썸네일은 흰 정사각에 얹혀 있어(160px) 바깥 테두리만 보면 사진도 통과한다.
    그래서 흰색 아닌 부분의 테두리 상자를 잡고, 그 상자 둘레에 흰색 · 투명이 절반 넘게 있어야 누끼로 본다.
    사각 사진(배경색 · 연회색 바탕)은 상자 둘레가 전부 색이라 점수가 낮다. 매대마다 점수가 가장 높은 사진을 고른다."""
    try:
        im = Image.open(path).convert("RGBA")
    except Exception:
        return 0.0
    w, h = im.size
    px = im.load()
    white = lambda p: p[3] < 30 or min(p[:3]) >= 246
    xs, ys = [], []
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            if not white(px[x, y]):
                xs.append(x); ys.append(y)
    if not xs:
        return 0.0
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    if x1 - x0 < 8 or y1 - y0 < 8:
        return 0.0
    edge = [(x, y) for x in range(x0, x1 + 1) for y in (y0, y1)] + [(x, y) for y in range(y0, y1 + 1) for x in (x0, x1)]
    ok = sum(1 for p in edge if white(px[p]))
    return ok / len(edge)


OBJCUT = os.path.expanduser("~/.local/bin/objcut")
CUT_DIR = os.path.join(ROOT, "public", "rack-thumbs")
SIDE, PAD = 240, 0.12   # 정사각 240px, 둘레 12% 비움(상품이 가장자리에 닿지 않게)


def cut(src, bc):
    """바탕을 지운 PNG 를 만들고 상대 경로를 돌려준다. 못 따면 None"""
    dst = os.path.join(CUT_DIR, bc + ".webp")
    if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
        return "./rack-thumbs/" + bc + ".webp"
    if not os.path.exists(OBJCUT):
        return None
    with tempfile.TemporaryDirectory() as t:
        tmp = os.path.join(t, "o.png")
        if subprocess.run([OBJCUT, src, tmp]).returncode != 0 or not os.path.exists(tmp):
            return None
        im = Image.open(tmp).convert("RGBA")
    box = im.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox()
    if not box or (box[2] - box[0]) * (box[3] - box[1]) < im.width * im.height * 0.04:
        return None
    im = im.crop(box)
    inner = int(SIDE * (1 - 2 * PAD))
    k = inner / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    out = Image.new("RGBA", (SIDE, SIDE), (0, 0, 0, 0))
    out.alpha_composite(im, ((SIDE - im.width) // 2, (SIDE - im.height) // 2))
    os.makedirs(CUT_DIR, exist_ok=True)
    out.save(dst, "WEBP", quality=90, method=6)
    return "./rack-thumbs/" + bc + ".webp"


PICKS = json.load(open(os.path.join(HERE, "rack-thumb-picks.json"), encoding="utf-8"))
PSOS = os.path.join(os.environ.get("PS_OS_MEDIA") or os.path.expanduser("~/Projects/ps-os"), "catalog")


def big(bc, small):
    """PS-OS 의 큰 상품 사진. 없으면 키오스크 썸네일"""
    for d in ("product-img", "product-img-web"):
        for e in ("png", "webp", "jpg", "jpeg"):
            f = os.path.join(PSOS, d, bc + "." + e)
            if os.path.exists(f):
                return f
    return small


def put_picks(store, out, cuts):
    """눈으로 고른 칸을 얹는다. 빈 글자는 사진 없이 그림 아이콘"""
    for r, bc in PICKS.get(store, {}).items():
        if not bc:
            out.pop(r, None); cuts[r] = ""
            continue
        p = cut(big(bc, os.path.join(ROOT, "public", "thumbs", bc + ".webp")), bc)
        if not p:
            sys.exit("누끼 실패: " + store + " " + r + " " + bc)
        out[r] = bc; cuts[r] = p


def write(store, out, cuts):
    dst = os.path.join(ROOT, "src", "stores", store, "rackThumbs.js")
    with open(dst, "w", encoding="utf-8") as fh:
        fh.write("/* 자동 생성 — scripts/rack-thumbs.py. 매대마다 칸 사진으로 쓸 상품 바코드(누끼 먼저) */\n")
        fh.write("export const RACK_THUMB = " + json.dumps(dict(sorted(out.items())), ensure_ascii=False, indent=0) + ";\n")
        fh.write("/* 누끼를 따 둔 칸 사진(public/rack-thumbs). 빈 글자는 그림 아이콘 */\n")
        fh.write("export const RACK_CUT = " + json.dumps(dict(sorted(cuts.items())), ensure_ascii=False, indent=0) + ";\n")


def only_picks(store):
    src = open(os.path.join(ROOT, "src", "stores", store, "rackThumbs.js"), encoding="utf-8").read()
    out, cuts = [json.loads(m) for m in re.findall(r"= (\{.*?\});", src, re.S)]
    put_picks(store, out, cuts)
    write(store, out, cuts)
    print(store, "고른 칸", len(PICKS.get(store, {})))


FACE = {}


def face(path):
    """모델 · 인물 사진이면 True(objcut --face)"""
    if path not in FACE:
        FACE[path] = os.path.exists(OBJCUT) and subprocess.run([OBJCUT, "--face", path]).returncode == 3
    return FACE[path]


def build(store):
    base = os.path.join(ROOT, "public", "data", store)
    man = json.load(open(os.path.join(base, "manifest.json"), encoding="utf-8"))
    rel = os.path.join(base, man["baseUrl"])
    prods = json.load(open(os.path.join(rel, man["resources"]["searchIndex"]), encoding="utf-8"))["products"]
    cands, seen = {}, {}
    for p in prods:
        rack, img, bc = p.get("rack"), p.get("img"), p.get("bc")
        if not (rack and img and bc):
            continue
        f = os.path.normpath(os.path.join(rel, img))
        if not os.path.exists(f):
            f = os.path.join(ROOT, "public", "thumbs", os.path.basename(img))
        if f not in seen:
            seen[f] = score(f)
        cands.setdefault(rack, []).append((seen[f], bc, f))
    # 매대마다 점수 높은 차례로: 얼굴(모델 사진)은 건너뛰고, 판 없는 사진은 그대로, 판이 남으면 누끼를 따서 쓴다
    out, cuts, pick = {}, {}, set()
    for r, cs in cands.items():
        cs.sort(key=lambda c: -c[0])
        out[r] = cs[0][1]
        for sc, bc, f in cs:
            if face(f):
                continue
            if sc >= 0.97:
                out[r] = bc; pick.add(r); break
            p = cut(f, bc)
            if p:
                out[r] = bc; cuts[r] = p; pick.add(r); break
    put_picks(store, out, cuts)
    write(store, out, cuts)
    print(store, "매대", len(out), "누끼", len(pick), "못 고름", len(out) - len(pick), "새로 딴 것", len(cuts))


args = sys.argv[1:]
run = only_picks if "--picks" in args else build
for s in ([a for a in args if a != "--picks"] or ["guro", "hanam"]):
    run(s)
