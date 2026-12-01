import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { INK, SUB, LINE, SOFT, MINT } from "../ui.jsx";
import { createGame, setFilling, serve, trayCount, stampsFor, comboMult, FILLINGS, STAMP_MAX, STAMP_WON, TRAY_MAX, ROUND, HEARTS, HEAT_AT, BURN_COST, COMBO_1, COMBO_2 } from "./tycoon.js";
import pamiHi from "../pamitop/pami-hi.webp";
import Guest from "./Guest.jsx";
import ScoreSave from "../arcade/ScoreSave.jsx";

/* 파미빵 타이쿤 — 60초 동안 파미 얼굴 틀에 빵을 구워 손님에게 파는 게임. 3D 굽기판(three.js)은 이 화면을 열 때만 받아 온다.
 * 매출 5,000원마다 스탬프 하나(최대 5). 스탬프는 직원이 봉투 겉에 찍는다 — 키오스크는 개수만 보여 준다. 규칙은 docs/arcade-rules.md */
const FILL_DOT = { 팥: "#5B2A1E", 슈크림: "#F2CF6B" };
const won = (n) => n.toLocaleString("ko-KR") + "원";

const CSS = `
.pt-stage{position:relative;overflow:hidden;display:flex;flex-direction:column;background:linear-gradient(180deg,#152A3A 0%,#24384A 32%,#3A2E2A 62%,#2A211D 100%);user-select:none;-webkit-user-select:none}
.pt-lights{position:absolute;left:0;right:0;top:58px;height:20px;pointer-events:none;background:radial-gradient(circle,#FFE3A3 0 3px,rgba(255,200,110,.35) 4px,transparent 9px) 0 0/34px 20px repeat-x;opacity:.9}
.pt-top{position:relative;z-index:2;display:flex;align-items:center;gap:12px;height:60px;padding:0 18px;color:#fff}
.pt-time{font-size:30px;font-weight:600;min-width:56px}
.pt-time.low{color:#FF8A6B}
.pt-bar{flex:1;height:8px;border-radius:4px;background:rgba(255,255,255,.15);overflow:hidden}
.pt-bar i{display:block;height:100%;background:#fff;border-radius:4px}
.pt-money{font-size:17px;font-weight:600;text-align:right;min-width:92px}
.pt-hearts{display:flex;gap:3px}
.pt-hearts svg{display:block}
.pt-combo{position:absolute;z-index:3;right:14px;top:66px;padding:4px 10px;border-radius:12px;background:rgba(255,255,255,.14);color:#fff;font-size:14px;font-weight:600;pointer-events:none}
.pt-combo b{color:#A7E4DD;font-weight:600}
.pt-vip{position:absolute;top:-12px;left:50%;transform:translateX(-50%);padding:1px 8px;border-radius:9px;background:#F2A93B;color:#fff;font-size:12px;font-weight:600;letter-spacing:.04em}
.pt-bubble.vip{box-shadow:0 0 0 3px #F2A93B,0 6px 18px rgba(0,0,0,.25)}
.pt-guests{position:relative;z-index:2;height:196px;display:flex;gap:10px;padding:18px 14px 0;align-items:flex-start}
.pt-guest{flex:1;max-width:33.3%;display:flex;flex-direction:column;align-items:center;cursor:pointer;animation:ptIn .35s ease-out}
@keyframes ptIn{0%{transform:translateY(24px);opacity:0}100%{transform:none;opacity:1}}
.pt-guest.shake{animation:ptShake .35s}
@keyframes ptShake{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
.pt-bubble{position:relative;background:#fff;border-radius:14px;padding:8px 10px;min-height:44px;display:flex;flex-wrap:wrap;gap:4px 8px;justify-content:center;align-items:center;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.pt-bubble:after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:#fff}
.pt-bubble.ok{outline:3px solid ${MINT}}
.pt-ord{display:flex;align-items:center;gap:4px;font-size:15px;font-weight:600;color:${INK};white-space:nowrap}
.pt-guest svg{margin-top:8px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.25))}
.pt-pat{width:70px;height:6px;border-radius:3px;background:rgba(255,255,255,.18);margin-top:8px;overflow:hidden}
.pt-pat i{display:block;height:100%;border-radius:3px}
.pt-pay{position:absolute;z-index:4;left:0;right:0;text-align:center;font-size:24px;font-weight:600;color:#A7E4DD;text-shadow:0 2px 10px rgba(0,0,0,.4);pointer-events:none;animation:ptPay .9s ease-out forwards}
@keyframes ptPay{0%{transform:translateY(10px) scale(.7);opacity:0}25%{transform:scale(1.1);opacity:1}100%{transform:translateY(-30px);opacity:0}}
.pt-grill{position:relative;flex:1;min-height:240px}
.pt-toast{position:absolute;z-index:3;left:50%;top:10px;transform:translateX(-50%);background:rgba(20,20,20,.75);color:#fff;font-size:15px;padding:8px 14px;border-radius:20px;white-space:nowrap;pointer-events:none;animation:ptFade 1.1s forwards}
@keyframes ptFade{0%,70%{opacity:1}100%{opacity:0}}
.pt-bottom{position:relative;z-index:2;display:flex;align-items:center;gap:10px;height:92px;padding:0 14px 6px;background:rgba(0,0,0,.28)}
.pt-chip{height:56px;padding:0 16px;border-radius:14px;border:2px solid rgba(255,255,255,.25);background:transparent;color:#fff;font-size:17px;font-weight:600;display:flex;align-items:center;gap:8px;cursor:pointer}
.pt-chip.on{background:#fff;color:${INK};border-color:#fff}
.pt-dot{width:14px;height:14px;border-radius:50%;flex:none;box-shadow:0 0 0 2px rgba(255,255,255,.6)}
.pt-tray{flex:1;display:flex;flex-direction:column;align-items:flex-end;gap:4px;color:#fff}
.pt-tray small{font-size:12px;opacity:.7}
.pt-tray div{display:flex;gap:10px;font-size:17px;font-weight:600}
.pt-tray span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
/* 폰 폭 — 「팔 0」 이 두 줄로 꺾였다(2026-12-01). 속 칩 · 쟁반 글자를 한 단계 줄여 한 줄에 */
@media (max-width:420px){.pt-bottom{gap:8px;padding:0 12px 6px}.pt-chip{padding:0 12px;font-size:16px;gap:6px}.pt-tray div{gap:8px;font-size:15px}.pt-tray .pt-bread{width:20px;height:16px}}
.pt-bread{display:inline-block;position:relative;width:24px;height:19px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#FAD99A,#D9984D);vertical-align:middle}
.pt-bread:before,.pt-bread:after{content:"";position:absolute;top:-4px;width:10px;height:10px;border-radius:50%;background:#E3A85C}
.pt-bread:before{left:0}.pt-bread:after{right:0}
.pt-dim{position:absolute;inset:0;z-index:4;background:rgba(10,16,22,.55)}
/* 안내 카드 — 굽기판 한가운데, 화면 높이 안에 다 들어오게(2026-11-27 사용자 「팝업은 화면 안에 들어오게 줄여」). 파미는 카드 위로 삐져나오지 않고 안에 앉는다.
   넘치면 카드 안에서만 굴린다 */
.pt-card{z-index:5;position:absolute;left:16px;right:16px;top:50%;transform:translateY(-50%);max-width:480px;margin:0 auto;max-height:calc(100% - 24px);overflow-y:auto;box-sizing:border-box;background:#fff;border-radius:20px;padding:16px 18px 16px;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.3)}
.pt-card .pt-pami{display:block;width:60px!important;max-width:none!important;height:auto;margin:0 auto 4px}
.pt-card h2{margin:0;font-size:22px;font-weight:600;color:${INK}}
.pt-card p{margin:6px 0 0;font-size:14px;line-height:1.5;color:${SUB};word-break:keep-all}
.pt-steps{margin:12px 0 0;padding:0;list-style:none;text-align:left;display:flex;flex-direction:column;gap:6px}
.pt-steps li{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.45;color:${INK};word-break:keep-all}
.pt-rules{margin:12px 0 0;padding:12px 0 0;border-top:1px solid ${LINE};display:grid;grid-template-columns:1fr 1fr;gap:10px 12px;text-align:left}
.pt-rules div{display:flex;gap:10px;align-items:flex-start}
.pt-card .pt-rules p{margin:0}
.pt-rules svg{width:18px;height:16px}
.pt-rules i{flex:none;width:30px;height:30px;border-radius:50%;background:${SOFT};display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;font-weight:600;color:${INK}}
.pt-rules b{display:block;font-size:14px;font-weight:600;color:${INK};line-height:1.35}
.pt-rules span{display:block;margin-top:2px;font-size:13px;line-height:1.4;color:${SUB};word-break:keep-all}
.pt-steps b{flex:none;width:22px;height:22px;border-radius:50%;background:${SOFT};font-size:13px;font-weight:600;display:flex;align-items:center;justify-content:center}
.pt-sum{display:flex;justify-content:center;gap:22px;margin:10px 0 0}
.pt-sum div{display:flex;flex-direction:column;gap:2px}
.pt-sum span{font-size:13px;color:${SUB}}
.pt-sum strong{font-size:22px;font-weight:600;color:${INK}}
.pt-btns{display:flex;gap:10px;justify-content:flex-end;margin-top:14px}
.pt-btn{flex:1;height:52px;border-radius:14px;font-size:17px;font-weight:600;cursor:pointer;border:1px solid ${LINE};background:#fff;color:${INK}}
.pt-btn.main{border:none;background:${MINT};color:#fff}
/* 스탬프 — 판 한 장에 동그라미 다섯과 개수 · 직원 안내를 묶는다. 무엇을 세는지 바로 읽히게 */
.pt-stampbox{margin:12px 0 0;padding:12px 14px;border-radius:14px;background:#F2F5F5}
.pt-stampbox b{display:block;font-size:15px;font-weight:600;color:${INK}}
.pt-card .pt-stampbox p{margin:6px 0 0;font-size:13px}
.pt-stamps{display:flex;gap:8px;justify-content:center;margin:8px 0 0}
.pt-stamps i{width:30px;height:30px;border-radius:50%;background:${SOFT};border:2px solid ${LINE}}
.pt-stamps i.on{background:${MINT};border-color:${MINT}}
`;

const TOAST = { wait: "아직 덜 익었어요", full: "쟁반이 꽉 찼어요. 손님에게 먼저 건네요", short: "쟁반에 빵이 모자라요", burn: `앗, 탔어요! 재료비 ${BURN_COST}원`, leave: "손님이 기다리다 갔어요. 하트 하나 잃었어요", heat: "불이 세졌어요! 더 빨리 익어요" };

function Heart({ on }) {
  return <svg width="22" height="20" viewBox="0 0 22 20" aria-hidden="true"><path d="M11 19 C4 13.5 1 10 1 6.2 1 3.2 3.4 1 6.2 1 8.3 1 10 2.3 11 4 12 2.3 13.7 1 15.8 1 18.6 1 21 3.2 21 6.2 21 10 18 13.5 11 19Z" fill={on ? "#FF7A6B" : "rgba(255,255,255,.18)"} /></svg>;
}

export default function PamiBreadGame({ onExit, tabBar = 64 }) {
  const stageRef = useRef(null);
  const grillRef = useRef(null);
  const engRef = useRef(null);
  const gameRef = useRef(null);
  const [phase, setPhase] = useState("ready");   // ready | play | over | fail
  const [, setTick] = useState(0);
  const [toast, setToast] = useState(null);
  const [pays, setPays] = useState([]);
  const [shake, setShake] = useState(null);
  const [stageH, setStageH] = useState(720);

  /* 화면 높이 맞춤 — 키오스크는 폭에 맞춘 zoom 이 걸려 있어 vh 를 쓰지 않는다(App.jsx 껍데기 주석). 아래 탭 줄 64 를 뺀다 */
  useLayoutEffect(() => {
    const fit = () => {
      const el = stageRef.current; if (!el) return;
      const z = parseFloat(document.documentElement.style.zoom) || 1;
      const top = el.getBoundingClientRect().top;
      setStageH(Math.max(560, Math.round((window.innerHeight - top) / z - tabBar)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    let alive = true, frame = 0;
    const onEvents = (evs) => {
      for (const e of evs) {
        if (TOAST[e.type]) setToast({ text: TOAST[e.type], k: Date.now() + Math.random() });
        if (e.type === "short") setShake({ id: e.id, k: Date.now() });
        if (e.type === "serve") setPays((p) => [...p.slice(-3), { id: e.id, pay: e.pay, mult: comboMult(e.combo), vip: e.vip, k: Date.now() + Math.random() }]);
        if (e.type === "over") setTimeout(() => alive && setPhase("over"), 600);
      }
      setTick((x) => x + 1);
    };
    import("./grillEngine.js").then(({ PamiGrill }) => {
      if (!alive || !grillRef.current) return;
      try {
        const eng = new PamiGrill(grillRef.current, { onEvents });
        const base = eng.update.bind(eng);
        eng.update = (dt) => { base(dt); if (++frame % 6 === 0) setTick((x) => x + 1); };   // 시간 · 인내심 막대는 1초에 10번만 다시 그림
        engRef.current = eng;
        eng.setGame(createGame(1));
        eng.running = false;
      } catch {
        setPhase("fail");
      }
    }).catch(() => alive && setPhase("fail"));
    return () => { alive = false; engRef.current?.dispose(); engRef.current = null; };
  }, []);

  const start = () => {
    const g = createGame((Date.now() % 100000) + 1);
    gameRef.current = g;
    setPays([]); setToast(null);
    engRef.current?.setGame(g);
    setPhase("play");
  };

  const g = gameRef.current;
  const playing = phase === "play" && g;
  const stamps = g ? stampsFor(g.money) : 0;
  const pick = (f) => { if (g) { setFilling(g, f); setTick((x) => x + 1); } };

  return (
    <div>
      <style>{CSS}</style>
      <div className="pt-stage" ref={stageRef} style={{ height: stageH }}>
        <div className="pt-lights" />
        <div className="pt-top">
          <span className={"pt-time" + (g && g.left < 10 && phase === "play" ? " low" : "")}>{g ? Math.ceil(g.left) : ROUND}</span>
          <span className="pt-bar"><i style={{ width: `${g ? (g.left / ROUND) * 100 : 100}%` }} /></span>
          <span className="pt-hearts" aria-label={`하트 ${g ? g.hearts : HEARTS}개`}>{Array.from({ length: HEARTS }, (_, i) => <Heart key={i} on={i < (g ? g.hearts : HEARTS)} />)}</span>
          <span className="pt-money">{won(g ? g.money : 0)}</span>
        </div>
        {playing && g.combo >= 2 && <div className="pt-combo">연속 {g.combo}{comboMult(g.combo) > 1 && <> <b>×{comboMult(g.combo)}</b></>}</div>}

        <div className="pt-guests">
          {playing && g.customers.map((cu) => {
            const ok = FILLINGS.every((f) => trayCount(g, f) >= cu.order[f]);
            const left = cu.patience / cu.max;
            return (
              <div key={cu.id + (shake?.id === cu.id ? "-" + shake.k : "")} className={"pt-guest" + (shake?.id === cu.id ? " shake" : "")}
                onPointerDown={(e) => { e.preventDefault(); serve(g, cu.id); }} role="button" aria-label={`손님 ${cu.id} 에게 건네기`}>
                <div className={"pt-bubble" + (ok ? " ok" : "") + (cu.vip ? " vip" : "")}>
                  {cu.vip && <span className="pt-vip">VIP ×2</span>}
                  {FILLINGS.filter((f) => cu.order[f] > 0).map((f) => (
                    <span key={f} className="pt-ord"><i className="pt-dot" style={{ background: FILL_DOT[f], boxShadow: "none" }} />{f} {cu.order[f]}</span>
                  ))}
                </div>
                <Guest look={cu.look} id={cu.id} mood={left < 0.3 ? "mad" : ok ? "happy" : "normal"} />
                <div className="pt-pat"><i style={{ width: `${left * 100}%`, background: left < 0.3 ? "#FF7A5C" : left < 0.6 ? "#F2CF6B" : "#A7E4DD" }} /></div>
              </div>
            );
          })}
          {pays.map((p) => <div key={p.k} className="pt-pay" style={{ top: 40 }}>+{won(p.pay)}{p.mult > 1 ? ` ×${p.mult}` : ""}</div>)}
        </div>

        <div className="pt-grill" ref={grillRef}>
          {toast && phase === "play" && <div key={toast.k} className="pt-toast">{toast.text}</div>}
        </div>

        <div className="pt-bottom">
          {FILLINGS.map((f) => (
            <button key={f} type="button" className={"pt-chip" + ((g ? g.filling : "팥") === f ? " on" : "")} onPointerDown={(e) => { e.preventDefault(); pick(f); }}>
              <i className="pt-dot" style={{ background: FILL_DOT[f] }} />{f}
            </button>
          ))}
          <div className="pt-tray">
            <small>쟁반 {g ? g.tray.length : 0} / {TRAY_MAX}</small>
            <div>{FILLINGS.map((f) => <span key={f}><i className="pt-bread" /> {f} {g ? trayCount(g, f) : 0}</span>)}</div>
          </div>
        </div>

        {phase !== "play" && <div className="pt-dim" />}   {/* 안내 카드 뒤 딤(2026-11-26 사용자 「뒤에 딤드 넣어」) */}
        {phase === "ready" && (
          <div className="pt-card">
            <img className="pt-pami" src={pamiHi} alt="" />
            <h2>파미빵 타이쿤</h2>
            <p>{ROUND}초 동안 파미빵을 구워 팔아요.<br />매출 {won(STAMP_WON)}마다 스탬프 하나!</p>
            <ol className="pt-steps">
              <li><b>1</b>속을 고르고 빈 틀을 눌러 반죽을 부어요</li>
              <li><b>2</b>테두리가 민트로 빛나면 눌러서 뒤집어요</li>
              <li><b>3</b>한 번 더 민트일 때 눌러 쟁반에 담아요</li>
              <li><b>4</b>주문만큼 담기면 손님을 눌러 건네요</li>
            </ol>
            <div className="pt-rules">
              <div><i><Heart on /></i><p><b>하트 {HEARTS}개</b><span>놓치면 하나씩 잃어요</span></p></div>
              <div><i>×1.5</i><p><b>연속 보너스</b><span>{COMBO_1}연속 ×1.2<br />{COMBO_2}연속 ×1.5</span></p></div>
              <div><i>VIP</i><p><b>VIP 손님</b><span>두 배, 대신 빨리 가요</span></p></div>
              <div><i>{HEAT_AT}초</i><p><b>센 불</b><span>빨리 익고 금방 타요</span></p></div>
            </div>
            <div className="pt-btns"><button type="button" className="pt-btn main" onClick={start}>시작하기</button></div>
          </div>
        )}

        {phase === "over" && g && (
          <div className="pt-card">
            <img className="pt-pami" src={pamiHi} alt="" />
            <h2>{g.end === "hearts" ? "손님을 세 번 놓쳤어요" : `${g.sold}개 팔았어요`}</h2>
            <div className="pt-sum">
              <div><span>점수(매출)</span><strong>{won(g.money)}</strong></div>
              <div><span>잘 구운 빵</span><strong>{g.perfectSold}개</strong></div>
              <div><span>최고 연속</span><strong>{g.bestCombo}</strong></div>
            </div>
            <div className="pt-stampbox">
              <b>{stamps > 0 ? `스탬프 ${stamps}개 받았어요` : "아직 스탬프가 없어요"}</b>
              <div className="pt-stamps" aria-label={`스탬프 ${stamps} / ${STAMP_MAX}`}>
                {Array.from({ length: STAMP_MAX }, (_, i) => <i key={i} className={i < stamps ? "on" : ""} />)}
              </div>
              <p>{stamps > 0 ? "이 화면을 직원에게 보여 주면 봉투 겉에 찍어 드려요." : `매출 ${won(STAMP_WON)}마다 하나씩 받아요.`}</p>
            </div>
            <ScoreSave game="tycoon" score={g.money} detail={{ sold: g.sold, perfect: g.perfectSold, combo: g.bestCombo }} />
            <div className="pt-btns">
              <button type="button" className="pt-btn" onClick={onExit}>나가기</button>
              <button type="button" className="pt-btn main" onClick={start}>다시 하기</button>
            </div>
          </div>
        )}

        {phase === "fail" && (
          <div className="pt-card">
            <h2>이 기기에서는 게임을 열 수 없어요</h2>
            <p>3D 그리기를 지원하지 않는 화면이에요.</p>
            <div className="pt-btns"><button type="button" className="pt-btn" onClick={onExit}>나가기</button></div>
          </div>
        )}
      </div>
    </div>
  );
}
