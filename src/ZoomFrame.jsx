import { useEffect, useState } from "react";
import { frameFix, zoomGap } from "./zoom.js";

/* 키오스크 안에 다른 페이지를 띄우는 창 — 확대가 안쪽까지 따라가지 않는 셋탑에서도 화면 폭에 꽉 차게(zoom.js). 바깥 상자가 높이를 정한다 */
export default function ZoomFrame({ style, title, ...rest }) {
  const [k, setK] = useState(zoomGap);
  useEffect(() => {
    const fit = () => setK(zoomGap());
    fit();
    /* 배율은 App 이 html 에 건다 — 처음 뜰 때는 이 창이 먼저 그려질 수 있어 바뀌는 것을 지켜본다 */
    const mo = new MutationObserver(fit);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
    return () => mo.disconnect();
  }, []);
  return <iframe title={title} {...rest} style={{ display: "block", border: 0, ...style, ...frameFix(k) }} />;
}
