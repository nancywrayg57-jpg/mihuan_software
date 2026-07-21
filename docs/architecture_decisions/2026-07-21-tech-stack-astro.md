# ADR: Astro + TypeScript strict 官网工程骨架

## 状态

Accepted

## 背景

蜜獾官网首期是企业官网独立站，核心目标是静态页面可构建、三语内容可维护、SEO 友好，并能直接消费仓库根目录 `content/` 中的结构化 JSON 内容。Issue #10 对应路线图 S0，要求先完成可运行工程骨架、设计 token 和内容读取链路，不进入 S1 公共组件或 S2 业务页面实现。

## 候选方案

1. Astro + TypeScript strict
2. Next.js + TypeScript strict
3. Nuxt + TypeScript strict

## 裁决

采用 Astro + TypeScript strict，并以 npm 管理 `site/` 子工程依赖。

## 理由

- SSG 优先：官网当前以展示型静态内容为主，Astro 默认适合输出纯静态产物。
- 三语路由与 SEO：Astro 文件路由可以直接建立 `/`、`/en/`、`/ru/`，布局层可集中输出 `lang`、canonical 与 hreflang。
- 内容集合直接消费：Astro 页面构建阶段可以读取根目录 `content/*.json`，不需要先引入 CMS 或后端服务。
- 部署简单：`dist/` 是纯静态产物，后续可部署到静态托管、对象存储、CDN、Cloudflare Pages 或传统 Web 服务器。
- 工程边界清晰：TypeScript strict 能在内容读取层约束 locale、SEO 和站点配置访问，降低三语字段缺失风险。

## 影响范围

- 新增 `site/` Astro 子工程，作为后续官网前端实现入口。
- 新增内容读取层，构建时读取仓库根目录 `content/*.json`，当前首页仅渲染 `site_config.json` 的品牌名与关系声明证明链路。
- 新增设计 token CSS 变量，覆盖主蓝、浅色背景、字体栈、1200px 容器、8px spacing rhythm、76px header 和断点基线。
- CI 追加 `site-build` job，使用 Node 22、`npm ci` 和 `npm run build` 验证 Astro check 与静态构建。
- 不引入后端、CMS、数据库迁移、Tailwind 或 S1/S2 页面业务内容。

## 风险与约束

- `stitch_document_based_ui_generator/` 在当前仓库 checkout 中不可用，设计 token 以 `docs/开发路线图.md` §2.2 为落地基线。
- 客服账号、ICP备案、邮箱和版权信息仍来自 `content/site_config.json` 的待确认占位，S0 不将其伪装为真实上线值。
- Astro 版本需在 PR 中记录，后续升级应继续通过 `astro check` 和静态构建验证。
