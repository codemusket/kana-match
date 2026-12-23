Copyright (c) 2026 Jonathan Dymond. All rights reserved.

# NihongoTanoshi 日本語たのしい

A suite of small, fun tools for learning Japanese.

| App | What it is |
| --- | --- |
| [`apps/kana-match`](apps/kana-match) | Hanafuda-style memory game for hiragana and katakana |

## Quick start

```bash
npm install                      # from repo root, installs all apps (npm workspaces)
cd apps/kana-match
npm run dev                      # play at http://localhost:5173  (add ?seed=1 for a fixed shuffle)
npm test                         # unit + component tests, 100% coverage enforced
npm run e2e                      # end-to-end + visual snapshots (needs Docker running)
```

E2E runs inside the pinned Playwright Docker image (`mcr.microsoft.com/playwright:v<version>-noble`, linux/amd64), the same image CI uses, so screenshots match on every machine.
Visual snapshots live in `apps/kana-match/e2e/__screenshots__`. Regenerate with `npm run e2e:update` and commit them.
When you upgrade `@playwright/test`, bump the image tag in `.github/workflows/ci.yml` to match; `tooling/pinned-playwright.test.js` fails until you do.

Specs: [`docs/kana-match/spec.md`](docs/kana-match/spec.md). Notes for later: [`docs/TODO.md`](docs/TODO.md).
