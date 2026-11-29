# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## Current Homepage Decisions

- Begin the page directly with the main hero title. Do not restore the separate logo/privacy header or the eyebrow tagline above the title.
- Remove the separate hero supporting sentence. Show “免费使用”, “无需注册”, “支持批量”, and “支持JPG、PNG、WebP” directly below the hero title as centered benefits with green check icons.
- In the empty state, show only the large centered upload dropzone below the hero; hide the toolbar, file table, footnote, and fixed footer until files exist.
- Once files exist, replace the dropzone with the selected-file summary and list. Keep Select All on the left; place a blue primary “继续添加图片” button and a light red-outline “清空列表” button on the right above the list. Do not show a sort control or wrap these actions in a raised card.
- Add an individual compressed-image download action between preview and remove in each completed row; keep it disabled until that row has a result.
- Keep the preview modal focused on before/after comparison only. Do not add a download action there; individual downloads live in each completed list row.
- For completed rows, show “无需压缩” when the original image already meets the 1 MB target; otherwise show “压缩已完成”. Label the fixed-footer batch action “下载全部”, while retaining “正在打包…” during ZIP creation.
- Derive the two completed-state labels from the worker's explicit `skipped` result, not from output/input byte-size equality. Revoke source and output object URLs when rows are removed or the app unmounts.
- Use the supplied blue-to-cyan image-compression mark at `public/favicon.png` as the browser-tab favicon; do not fall back to the generic globe icon.
- Before publishing, run `npm run test:release`, open `tests/browser-check.html` and `tests/ui-check.html` through the local Vite server, and confirm both end with `ALL PASSED`. Use Node.js 20 or newer.
