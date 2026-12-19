#!/usr/bin/env python3
"""매대 칸 사진 고르기 — 검색 「세부 항목」 칸에 쓸 사진을 매대마다 하나씩 고른다(2026-12-20).

그 매대 상품 중 누끼(투명 바탕 또는 테두리가 흰 사진)를 먼저 고르고, 없으면 사진 있는 첫 상품.
결과는 src/stores/<지점>/rackThumbs.js 에 바코드로 적는다(화면은 검색 색인에서 그 바코드 사진을 쓴다).

  python3 scripts/rack-thumbs.py        두 지점 다시 만들기
상품 · 사진이 바뀌면(npm run sync:racks 뒤) 한 번 돌려 커밋한다. Pillow 필요.
"""
import json, os, sys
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


def build(store):
    base = os.path.join(ROOT, "public", "data", store)
    man = json.load(open(os.path.join(base, "manifest.json"), encoding="utf-8"))
    rel = os.path.join(base, man["baseUrl"])
    prods = json.load(open(os.path.join(rel, man["resources"]["searchIndex"]), encoding="utf-8"))["products"]
    best, seen = {}, {}
    for p in prods:
        rack, img, bc = p.get("rack"), p.get("img"), p.get("bc")
        if not (rack and img and bc):
            continue
        f = os.path.normpath(os.path.join(rel, img))
        if not os.path.exists(f):
            f = os.path.join(ROOT, "public", "thumbs", os.path.basename(img))
        if f not in seen:
            seen[f] = score(f)
        if rack not in best or seen[f] > best[rack][0]:
            best[rack] = (seen[f], bc)
    out = {r: v[1] for r, v in best.items()}
    pick = {r for r, v in best.items() if v[0] >= 0.5}
    dst = os.path.join(ROOT, "src", "stores", store, "rackThumbs.js")
    with open(dst, "w", encoding="utf-8") as fh:
        fh.write("/* 자동 생성 — scripts/rack-thumbs.py. 매대마다 칸 사진으로 쓸 상품 바코드(누끼 먼저) */\n")
        fh.write("export const RACK_THUMB = " + json.dumps(dict(sorted(out.items())), ensure_ascii=False, indent=0) + ";\n")
    print(store, "매대", len(out), "누끼", len(pick), "그 밖", len(out) - len(pick))


for s in (sys.argv[1:] or ["guro", "hanam"]):
    build(s)
