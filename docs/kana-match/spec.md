# Kana Match — Spec

A memory (concentration) card game that teaches beginners hiragana and katakana.
Card art takes cues from hanafuda; a karuta mode is planned next.

## Milestone 1: First playable ("find the fun")

### Epic A: Kana data
- **A1** As a learner, the game knows all 46 basic hiragana and katakana with their romaji (Hepburn: shi, chi, tsu, fu, n).
- **A2** Kana are grouped by row (a, ka, sa, ta, na, ha, ma, ya, ra, wa+n) so I can practise a few rows at a time.
- **A3** Kana data sits behind a provider interface (`getKana({ rows })`) so the source can change later.

### Epic B: Deck building
- **B1** I pick a pair mode:
  - `hira-romaji`: hiragana card matches its romaji card
  - `kata-romaji`: katakana card matches its romaji card
  - `hira-kata`: hiragana card matches the same sound in katakana
- **B2** I pick which rows to play; each kana in those rows becomes one pair (two cards).
- **B3** Shuffling uses an injectable random source, so a seed gives the same layout every time (tests and screenshots rely on this).
- **B4** The deck is laid out by kana row. Each row gives two lines, one per card kind: the first line is in chart order (a i u e o), the second is shuffled within that row.

### Epic C: Game rules (pure engine, no UI)
- **C1** All cards start face down.
- **C2** I flip one card, then a second. If they share a pair, both stay face up as matched.
- **C3** If they do not match, both turn face down again after a short pause; I cannot flip a third card meanwhile.
- **C4** Flipping a matched or already face-up card does nothing.
- **C5** Each two-card attempt counts as one move.
- **C6** When every pair is matched the game is won.

### Epic D: Play screen
- **D1** A setup screen lets me choose pair mode and rows, then Start.
- **D2** Cards sit face down in a grid with a hanafuda-style back (deep red, gold border, a motif).
- **D2a** Each line of a kana row (B4) stays on one line at every screen size and never wraps. One chosen row therefore gives a board of exactly two lines.
- **D3** Face-up cards show the kana large; romaji cards show Latin text in a different style so the two kinds are told apart.
- **D4** A matched pair shows the reading under the kana and stays visible.
- **D5** Move counter and pairs-found counter are on screen.
- **D6** A win banner shows the move count with Play again and Change setup buttons.
- **D7** Works with mouse, touch and keyboard (cards are buttons with accessible labels).

### Epic E: Release
- **E1** The game is live at https://codemusket.github.io/kana-match/ and every script, style and font loads from under `/kana-match/`.
- **E2** Each push to `main` builds and deploys the site to GitHub Pages.

### Epic F: High scores
- **F1** When I win, the game is saved to a top 5 list for that exact setup (pair mode + rows). Different setups never share a list, because their pair counts differ.
- **F2** The list is ranked by fewest moves, then by fastest time (whole seconds). On a full tie the earlier game stays ahead. A game outside the top 5 is not saved.
- **F3** The win banner shows the list, with each game's moves, time and date. If this game made the list, its line is marked "this game".
- **F4** The setup screen shows the list for the mode and rows picked right now, and updates as I change them. With no games yet, nothing is shown.
- **F5** Scores survive a reload. They live only in this browser, behind a `ScoreStore` interface (`load(key)`, `save(key, list)`), so storage can be swapped later.
- **F6** If storage is blocked, full or corrupt, the game still plays and wins normally.
- **F7** A timer is on screen during play. It starts at my first flip, stops when I win, and resets on Play again.

### Testing
- Unit: Vitest for data, deck and engine; Testing Library for components. Full coverage target.
- E2E: Playwright plays a seeded game to a win. Screenshots of setup, board, mid-game and win are committed under `e2e/__screenshots__`, made in the pinned Playwright Docker image (same image locally and in CI).
- `?seed=N` in the URL fixes the shuffle for tests and screenshots.

## Next milestones (not in M1)
- Karuta mode: a kana sound is played (speech behind a `Speaker` interface), grab the matching card from a spread before the timer.
- Dakuten / handakuten / combo kana rows.
- Hanafuda month themes for card backs.
- Progress tracking per kana.
