import { useEffect, useRef } from "react";
import { watchVideo } from "./videoGate.js";

/* 홈 쪽 영상 한 편 — 보이는 동안(on)만 연다. 안 열린 동안은 포스터가 보인다. src 를 화면 코드에 직접 적지 않는다(videoGate.js) */
export default function OneVideo({ src, on = true, ...rest }) {
  const ref = useRef(null);
  useEffect(() => (on && src ? watchVideo(ref.current, src) : undefined), [on, src]);
  return <video ref={ref} muted loop playsInline {...rest} />;
}
