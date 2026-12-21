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
npx playwright install chromium  # once per machine
npm run e2e                      # end-to-end + visual snapshots
```

Visual snapshots live in `apps/kana-match/e2e/__screenshots__` and are generated on Linux (CI). Regenerate with `npm run e2e:update`.
Running e2e on macOS will differ from the Linux baselines because of font rendering; CI is the source of truth.

Specs: [`docs/kana-match/spec.md`](docs/kana-match/spec.md). Notes for later: [`docs/TODO.md`](docs/TODO.md).
