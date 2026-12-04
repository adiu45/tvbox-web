# 站点 CORS 代理

`index.html` / `lite.html` 里的 `CORS_PROXIES` 首选本站自建代理：

```
https://tvbox-cors-proxy-adiu.pages.dev/?url=<encodeURIComponent(目标URL)>
```

它同时支持路径形式：`https://tvbox-cors-proxy-adiu.pages.dev/https://example.com/a?b=1`。

## 为什么自建

内置的第三方代理不可靠：`corsmirror.com` 已失效；公共代理会丢 query、按 IP 限流，
播放页还会按出口地区返回 403。自建代理跑在 Cloudflare 边缘，无第三方额度限制。

## 重新部署

本目录的 `worker.js` 即 Cloudflare Pages Function（高级模式，文件名在 Pages 上需为 `_worker.js`）：

```bash
mkdir -p /tmp/tvbox-proxy && cp worker.js /tmp/tvbox-proxy/_worker.js
npx wrangler pages project create tvbox-cors-proxy-adiu --production-branch=main
npx wrangler pages deploy /tmp/tvbox-proxy --project-name=tvbox-cors-proxy-adiu --branch=main
```

当前生产地址：https://tvbox-cors-proxy-adiu.pages.dev

> 注：`workers.dev` 域名在部分网络下会被 DNS 污染/TLS 重置，所以用 `pages.dev`。
