# UI Static Split Consolidation

Date: 2026-07-12

## Context

The source file `workspace\mihuan_software\honey_badger_standalone_site.html` was a single-file static prototype with inline CSS and inline JavaScript. The requested delivery was to split it into five page-level HTML files under `UI/`, with shared CSS and JavaScript referenced globally by each page.

## Decision

Create a standalone `UI/` directory with five HTML entry files:

- `UI/index.html` maps to the home page and Stitch sample `honey_badger_1`.
- `UI/products.html` maps to the products page and Stitch sample `honey_badger_2`.
- `UI/news.html` maps to the news / case-style content page and Stitch sample `honey_badger_4`.
- `UI/careers.html` maps to the careers / service-style content page and Stitch sample `honey_badger_5`.
- `UI/about.html` maps to the about page and Stitch sample `honey_badger_3`; the contact configuration block is embedded here because the first-phase website scope is five pages.

Shared resources:

- `UI/assets/styles.css` contains the extracted global styles.
- `UI/assets/app.js` contains the shared multilingual content, page rendering, navigation, language switcher, and customer-service floating entry.

## Constraints Preserved

- No external frontend framework.
- No image tags, external image links, or external CSS/JS.
- Five first-phase pages only: home, products, news, careers, about.
- Language switch state is persisted with `localStorage` and rendered per page.
- Customer service entries route to the about/contact block until real WeChat, QQ, DingTalk, and enterprise email values are confirmed.

## Validation

- `node --check UI/assets/app.js`
- Static scan for inline style blocks, image tags, external style/script references, `fetch`, and `XMLHttpRequest`.
- DOM-mock render smoke test for 5 pages.
- DOM-mock multilingual render smoke test for 5 pages x 3 languages.

## Open Risks

- Real browser visual QA was not executed in this session.
- Official support account values, ICP text, enterprise email, and final copyright text remain placeholders pending administrator confirmation.
