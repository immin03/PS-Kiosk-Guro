/* 켜 둔 매장 화면이 새 배포를 알아채고 스스로 새로고침한다(2026-12-02 사용자 「매장 키오스크 새로고침은 어떻게 해야 해」 · 「만들어」).
 *
 * 10분마다 지금 주소의 HTML(시작 스크립트 이름)과 상품 묶음 manifest(currentVersion)를 새로 받아, 켤 때와 다르면 새로고침할 차례로 둔다.
 * 실제 새로고침은 손님이 없을 때만 — 홈에서 90초 넘게 아무도 안 만진 때(App.jsx 의 idle).
 * 새 스크립트가 실제로 열리는지 먼저 보고(배포 도중 · 인터넷 끊김에 흰 화면이 되지 않게), 같은 배포로는 한 번만 새로고침한다.
 */
export const CHECK_MS = 600_000;
const SEEN = "ps_reloaded_for";

/* HTML 글에서 시작 스크립트 주소 — 빌드본만(개발 서버는 /src/main.jsx 라 null) */
export const entryOf = (html) => (/<script[^>]+src="([^"]*assets\/[^"]+\.js)"/.exec(html || "") || [])[1] || null;

export function createFreshness({ entry, data, fetchFn, htmlUrl, manifestUrl, storage, reload }) {
  let bootData = data || null, next = null;
  const text = async (url) => { const r = await fetchFn(url, { cache: "no-store" }); if (!r.ok) throw new Error(String(r.status)); return r.text(); };
  return {
    /* 새 배포가 있으면 그 이름(없으면 null). 못 받으면 조용히 넘어간다 */
    async check() {
      try {
        const now = entryOf(await text(htmlUrl));
        if (!entry || !now) return null;
        const ver = JSON.parse(await text(manifestUrl)).currentVersion;
        if (!bootData) bootData = ver;
        if (now === entry && ver === bootData) { next = null; return null; }
        const js = await fetchFn(new URL(now, htmlUrl).href, { cache: "no-store" });
        if (!js.ok || !/javascript/.test(js.headers.get("content-type") || "")) return null;
        next = now + "|" + ver;
        return next;
      } catch (e) { return null; }
    },
    /* 손님이 없을 때 부른다 */
    apply(idle) {
      if (!next || !idle) return false;
      try {
        if (storage.getItem(SEEN) === next) return false;   /* 이미 이 배포로 새로고침했는데도 옛 화면이면 되풀이하지 않는다 */
        storage.setItem(SEEN, next);
      } catch (e) { return false; }
      reload();
      return true;
    },
  };
}
