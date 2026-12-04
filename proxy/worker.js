/**
 * TVBox Web 自建 CORS 代理（Cloudflare Worker，免费版即可）
 *
 * 用法（二选一）：
 *   1) https://你的域名/?url=<encodeURIComponent(目标完整URL)>
 *   2) https://你的域名/https://example.com/path?query=1
 *
 * 部署：Cloudflare Dashboard → Workers & Pages → Create → Worker，
 * 把本文件内容粘贴进去，Deploy，然后把分配的 workers.dev 地址填到
 * index.html 的 CORS_PROXIES 里。
 */

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Expose-Headers": "*",
  "Access-Control-Max-Age": "86400",
};

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: CORS });
    }

    const u = new URL(request.url);
    let target = u.searchParams.get("url");

    if (!target) {
      // 路径形式：/https://example.com/a?b=1
      target = u.pathname.replace(/^\/+/, "");
      if (u.search) target += u.search;
      if (!/^https?:\/\//i.test(target)) {
        try {
          target = decodeURIComponent(target);
        } catch {}
      }
    }

    let dest;
    try {
      dest = new URL(target);
    } catch {
      return new Response("Bad target URL", { status: 400, headers: CORS });
    }
    if (dest.protocol !== "http:" && dest.protocol !== "https:") {
      return new Response("Bad protocol", { status: 400, headers: CORS });
    }

    const headers = new Headers();
    // 采集站/图床常用的请求头，原样转发
    for (const h of ["range", "referer", "user-agent", "accept", "accept-language"]) {
      const v = request.headers.get(h);
      if (v) headers.set(h, v);
    }

    let res;
    try {
      res = await fetch(dest.toString(), {
        method: request.method,
        headers,
        redirect: "follow",
      });
    } catch (e) {
      return new Response("Upstream error: " + e.message, { status: 502, headers: CORS });
    }

    const out = new Headers(res.headers);
    for (const [k, v] of Object.entries(CORS)) out.set(k, v);
    // 避免上游的安全头影响跨域播放
    out.delete("content-security-policy");
    out.delete("x-frame-options");

    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers: out,
    });
  },
};
