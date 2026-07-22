# 蜜獾官网上线验收检查清单

## DNS 与证书

- [ ] `dig +short www.honeybadgersoft.com A` 返回 `43.111.225.107`。
- [ ] 如启用裸域，`dig +short honeybadgersoft.com A` 返回 `43.111.225.107`。
- [ ] HTTPS 证书有效，至少覆盖 `www.honeybadgersoft.com`。
- [ ] 如启用裸域，HTTPS 证书同时覆盖 `honeybadgersoft.com`。
- [ ] `sudo certbot renew --dry-run` 通过。

## 跳转链

- [ ] `curl -I http://www.honeybadgersoft.com/` 返回 301，`Location` 为 `https://www.honeybadgersoft.com/`。
- [ ] 如启用裸域，`curl -I http://honeybadgersoft.com/` 返回 301，`Location` 为 `https://www.honeybadgersoft.com/`。
- [ ] 如启用裸域，`curl -I https://honeybadgersoft.com/` 返回 301，`Location` 为 `https://www.honeybadgersoft.com/`。

## 页面可达性

- [ ] `curl -I https://www.honeybadgersoft.com/` 返回 200。
- [ ] 中文一级页抽查 3 页返回 200：首页、产品、新闻。
- [ ] 英文一级页抽查 3 页返回 200：首页、产品、新闻。
- [ ] 俄语一级页抽查 3 页返回 200：首页、产品、新闻。
- [ ] 每种语言至少抽查 1 个产品详情页返回 200。
- [ ] 每种语言至少抽查 1 个新闻详情页返回 200。
- [ ] 54 个 sitemap URL 可按抽样或脚本批量检查，失败项为 0。

## 关键资源

- [ ] `https://www.honeybadgersoft.com/sitemap.xml` 可达且返回 200。
- [ ] `https://www.honeybadgersoft.com/robots.txt` 可达且返回 200。
- [ ] `https://www.honeybadgersoft.com/favicon.png` 可达且返回 200。
- [ ] 随机不存在路径返回 404，且渲染自定义 404 页面。
- [ ] CSS、JavaScript、WebP、SVG、favicon 等静态资源加载正常。
- [ ] 浏览器控制台无混合内容警告。

## SEO 与多语言

- [ ] 页面 canonical 使用 `https://www.honeybadgersoft.com` 正式域名。
- [ ] 页面 hreflang 使用正式域名，并覆盖中文、英文、俄语路径。
- [ ] 语言切换后 URL 与页面语言一致，不回退为混合语言。

## CI 与发布记录

- [ ] 部署 commit 上 `governance-check` 通过。
- [ ] 部署 commit 上 `ui-static-check` 通过。
- [ ] 部署 commit 上 `content-matrix-check` 通过。
- [ ] 部署 commit 上 `site-build` 通过。
- [ ] 发布前记录当前 `current` 软链指向的 release id。
- [ ] 发布后记录新 release id 与发布时间。
- [ ] 上一版 release 目录已保留，可按 `DEPLOY.md` 回滚。
