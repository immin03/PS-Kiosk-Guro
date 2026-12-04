/* 자동 생성 — 직접 고치지 마세요.
   * 정본: PS-OS catalog/promotions.json (2026-11-26 기준)
   * 갱신: node scripts/sync-racks.mjs
   *
   * 프칼(records) 건이 먼저, 상시(running) 건은 프칼 건이 그날 하나도 없을 때만 뜹니다(src 로 가름).
   * 날짜(from · to)는 키오스크가 그날 기준으로 거릅니다.
   */
  export const PROMOTIONS = [
  {
    "id": "pr-2611-하남월드",
    "src": "프칼",
    "status": "확정",
    "from": "2026-11-22",
    "to": null,
    "tag": "아케이드",
    "title": "파마스퀘어 월드",
    "ownTitle": false,
    "sub": "하남점 3D 매장 오픈",
    "link": "https://kiosk.phamasquare.com/hanam/?view=events",
    "stores": [
      "하남점"
    ],
    "desc": "파미랑 하남점 3D 매장을 걷고, 숨은 보물도 찾아요",
    "view": "world",
    "image": "2612-world-0.jpg",
    "images": [
      "2612-world-0.jpg"
    ],
    "detailVideo": null,
    "video": null,
    "imageHasText": true,
    "page": null
  },
  {
    "id": "pr-2612-파미오너먼트",
    "src": "프칼",
    "status": "확정",
    "from": "2026-12-01",
    "to": "2026-12-06",
    "tag": "경품 · 응모 이벤트",
    "title": "파미 오너먼트",
    "ownTitle": false,
    "sub": "크리스마스 에디션",
    "link": "https://kiosk.phamasquare.com/hanam/?view=events",
    "stores": [
      "하남점",
      "구로점"
    ],
    "desc": "4,900원 이상 구매 시 핫팩 증정, 12월 4일부터 파미 오너먼트 참여",
    "view": null,
    "image": "2612-pami-0.jpg",
    "images": [
      "2612-pami-feed-1.jpg",
      "2612-pami-feed-2.jpg",
      "2612-pami-feed-3.jpg"
    ],
    "detailVideo": null,
    "video": null,
    "imageHasText": true,
    "page": {
      "offer": [
        {
          "k": "조건",
          "v": "4,900원 이상 구매"
        },
        {
          "k": "혜택",
          "v": "핫팩 증정"
        },
        {
          "k": "오너먼트",
          "v": "구매 고객 누구나 · 12월 4일 ~ 1월 3일"
        }
      ],
      "gifts": [],
      "products": [],
      "points": [
        {
          "icon": "🔥",
          "t": "4,900원이면 핫팩",
          "d": "따뜻한 마음을 담아 핫팩을 드려요"
        },
        {
          "icon": "🎄",
          "t": "소원을 적어 트리에",
          "d": "파미 오너먼트로 트리를 함께 꾸며요"
        },
        {
          "icon": "📍",
          "t": "하남 · 구로 두 지점",
          "d": "어느 매장에서나 같은 이벤트"
        }
      ],
      "where": {
        "store": "하남",
        "mark": "계산대",
        "t": "계산대 옆 트리",
        "d": "소원을 적어 파미와 함께 트리를 꾸며 보세요"
      },
      "whereImg": "where/pr-2612-pami-ornament.jpg",
      "notes": [
        "행사 내용과 사은품은 매장 사정에 따라 바뀔 수 있습니다.",
        "사은품은 한정 수량이라 일찍 끝날 수 있습니다.",
        "자세한 내용은 매장 직원에게 물어보세요.",
        "파미 오너먼트 추첨 이벤트는 12월 4일부터 1월 3일까지, 당첨자 발표는 1월 11일입니다."
      ],
      "baseNotes": [
        "행사 내용과 사은품은 매장 사정에 따라 바뀔 수 있습니다.",
        "사은품은 한정 수량이라 일찍 끝날 수 있습니다.",
        "자세한 내용은 매장 직원에게 물어보세요."
      ]
    }
  },
  {
    "id": "pr-2612-파미오너먼트-추첨",
    "src": "프칼",
    "status": "확정",
    "from": "2026-12-07",
    "to": "2027-01-03",
    "tag": "경품 · 응모 이벤트",
    "title": "파미 오너먼트",
    "ownTitle": false,
    "sub": "추첨 이벤트",
    "link": "https://kiosk.phamasquare.com/hanam/?view=events",
    "stores": [
      "하남점",
      "구로점"
    ],
    "desc": "12월 4일 ~ 1월 3일 파미 오너먼트 추첨 이벤트, 당첨자 발표 1월 11일",
    "view": null,
    "image": "2612-pami-draw-0.jpg",
    "images": [
      "2612-pami-draw-0.jpg"
    ],
    "detailVideo": null,
    "video": null,
    "imageHasText": true,
    "page": {
      "offer": [
        {
          "k": "이벤트 기간",
          "v": "2026년 12월 4일 ~ 2027년 1월 3일"
        },
        {
          "k": "선물",
          "v": "추첨을 통해 10명"
        },
        {
          "k": "당첨자 발표",
          "v": "2027년 1월 11일"
        }
      ],
      "gifts": [],
      "products": [],
      "points": [
        {
          "icon": "🎄",
          "t": "소원을 적어 트리에",
          "d": "오너먼트 뒷면에 적어 트리에 걸어 주세요"
        },
        {
          "icon": "📷",
          "t": "인증샷을 인스타그램에",
          "d": "게시물을 올려주신 분께 추첨으로 소정의 상품을 드립니다"
        },
        {
          "icon": "📍",
          "t": "하남 · 구로 두 지점",
          "d": "어느 매장에서나 같은 이벤트"
        }
      ],
      "where": {
        "store": "하남",
        "mark": "계산대",
        "t": "계산대 옆 트리",
        "d": "소원을 적어 파미와 함께 트리를 꾸며 보세요"
      },
      "whereImg": "where/pr-2612-pami-ornament.jpg",
      "notes": [
        "행사 내용과 사은품은 매장 사정에 따라 바뀔 수 있습니다.",
        "사은품은 한정 수량이라 일찍 끝날 수 있습니다.",
        "자세한 내용은 매장 직원에게 물어보세요.",
        "필수 계정 태그 @phamasquare_official, 필수 해시태그 #파마스퀘어 #오너먼트이벤트를 모두 넣은 게시물만 응모됩니다(스토리 · 비공개 계정 제외).",
        "당첨자는 DM으로 개별 안내합니다."
      ],
      "baseNotes": [
        "행사 내용과 사은품은 매장 사정에 따라 바뀔 수 있습니다.",
        "사은품은 한정 수량이라 일찍 끝날 수 있습니다.",
        "자세한 내용은 매장 직원에게 물어보세요."
      ]
    }
  }
];
  