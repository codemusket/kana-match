# Kana Match — Spec

A memory (concentration) card game that teaches beginners hiragana and katakana.
Card art takes cues from hanafuda; a karuta mode is planned next.

## Milestone 1: First playable ("find the fun")

### Epic A: Kana data
- **A1** As a learner, the game knows all 46 basic hiragana and katakana with their romaji (Hepburn: shi, chi, tsu, fu, n). Further kana: Epic H.
- **A2** Kana are grouped by row (a, ka, sa, ta, na, ha, ma, ya, ra, wa+n) so I can practise a few rows at a time.
- **A3** Kana data sits behind a provider interface (`getKana({ rows, kinds })`) so the source can change later.

### Epic B: Deck building
- **B1** I pick a pair mode:
  - `hira-romaji`: hiragana card matches its romaji card
  - `kata-romaji`: katakana card matches its romaji card
  - `hira-kata`: hiragana card matches the same sound in katakana
- **B2** I pick which rows to play; each kana in those rows becomes one pair (two cards).
- **B3** Shuffling uses an injectable random source, so a seed gives the same layout every time (tests and screenshots rely on this).
- **B4** I pick how the cards are shuffled:
  - `rows` (default): the deck is laid out by kana row. Each row gives two lines, one per card kind, and each line is shuffled within itself. Neither side is in a predictable order.
  - `all`: every card, kana and answers together, is shuffled over the whole board.

### Epic C: Game rules (pure engine, no UI)
- **C1** All cards start face down.
- **C2** I flip one card, then a second. If they match (H4), both stay face up as matched.
- **C3** If they do not match, both turn face down again after a short pause; I cannot flip a third card meanwhile.
- **C4** Flipping a matched or already face-up card does nothing.
- **C5** Each two-card attempt counts as one move.
- **C5a** With the `rows` shuffle, the two sides are plain to see, so a second card from the same side as the first can never match. Tapping one does nothing: it stays face down and costs no move. With the `all` shuffle the sides are part of the puzzle, so that attempt counts.
- **C6** When every pair is matched the game is won.

### Epic D: Play screen
- **D1** A setup screen lets me choose pair mode and rows, then Start.
- **D2** Cards sit face down in a grid with a hanafuda-style back (deep red, gold border, a motif).
- **D2a** With the `rows` shuffle, each line of a kana row stays on one line at every screen size and never wraps. The answers sit to the right of their kana line on a wide screen and below it on a narrow one, so one chosen row is at most two lines. The chart's label (k, s, t...; "a" for the vowels) is beside each row.
- **D2c** With the `rows` shuffle, the kana side and the answer side look different: red backs on a red panel, green backs on a green panel, each side named above the board (for example "Hiragana" and "Romaji"). The names stay in view while I scroll.
- **D2d** After the first flip, the side that card is from is dimmed and the other side's name lights up.
- **D2b** With the `all` shuffle, the cards fill one plain grid with no row labels, 10 across on a wide screen and 5 on a narrow one.
- **D3** Face-up cards show the kana large; romaji cards show Latin text in a different style so the two kinds are told apart.
- **D4** A matched pair shows the reading under the kana and stays visible.
- **D5** Move counter and pairs-found counter are on screen.
- **D6** A win banner shows the move count with Play again and Change setup buttons.
- **D7** Works with mouse, touch and keyboard (cards are buttons with accessible labels).

### Epic E: Release
- **E1** The game is live at https://codemusket.github.io/kana-match/ and every script, style and font loads from under `/kana-match/`.
- **E2** Each push to `main` builds and deploys the site to GitHub Pages.

### Epic F: High scores
- **F1** When I win, the game is saved in this browser. My best 5 games over all setups are one list, because points (Epic P) make different setups comparable. The store keeps the best 5 per setup (pair mode + rows + shuffle), so a list per setup stays possible.
- **F2** The list is ranked by points. On a tie the earlier game stays ahead.
- **F3** The win banner shows the list, with each game's points, setup, moves, time and date. If this game made the list, its line is marked "this game".
- **F4** The setup screen shows the same list, whatever is picked. With no games yet, nothing is shown.
- **F5** Scores survive a reload. They live only in this browser, behind a `ScoreStore` interface (`load(key)`, `loadAll()`, `save(key, list)`), so storage can be swapped later.
- **F6** If storage is blocked, full or corrupt, the game still plays and wins normally.
- **F7** A timer is on screen during play. It starts at my first flip, stops when I win, and resets on Play again.

### Epic G: Shared high scores
- **G1** One public top 10 for everyone who plays, over all setups, ranked by points like my own list (F2). No accounts, rooms or invite links.
- **G2** When my win makes the top 10, I type a name, like an arcade machine, and save it. The game remembers my last name in this browser. The same name can appear more than once.
- **G3** The win banner and the setup screen both show the board. With no scores yet, the setup screen shows nothing extra.
- **G4** Names are 1 to 10 characters, trimmed, no control characters. The database enforces this and sane ranges for moves and time.
- **G5** If the service is down, paused, slow or blocked, the game and my own scores work as before; the board says it can't load, and a failed save can be retried.
- **G6** The board sits behind a `SharedScores` interface (`list(limit)`, `submit(key, { name, moves, seconds })`, both async), so the service can be swapped. With no service configured (the default, and always in `npm run dev`), nothing about it is shown.
- **G7** A browser can only read scores and add new ones. It cannot edit or delete, or set a score's date or points.

Accepted limits: with no sign-in, anyone can use any name, fake a score or flood the board. The owner deletes bad rows in the service's dashboard. Setup steps: [`shared-scores-setup.md`](shared-scores-setup.md).

### Testing
- Unit: Vitest for data, deck and engine; Testing Library for components. Full coverage target.
- E2E: Playwright plays a seeded game to a win. Screenshots of setup, board, mid-game and win are committed under `e2e/__screenshots__`, made in the pinned Playwright Docker image (same image locally and in CI).
- E2E tests ask for reduced motion, except the ones about motion, so the deal (Epic N) does not slow or blur them.
- `?seed=N` in the URL fixes the shuffle for tests and screenshots.

## Milestone 2: Learn the chart

The setup screen follows the organization of a textbook kana chart: vowels across, consonants down, gaps where no kana exists.

### Epic H: The chart
- **H1** Kana come in the chart's four sections: Basic, Dakuten and handakuten (が to ぱ), Combinations (きゃ to ぴゃ), and Extra katakana (ウィ to ヴォ).
- **H2** Each kana has a chart position: a line (labelled k, s, t...) and a vowel column (a i u e o). Gaps stay empty (や _ ゆ _ よ). ん has its own line but is practised with the wa row, because one pair alone is no game.
- **H3** Readings are the chart's: じ and ぢ are both "ji", ず and づ are both "zu", お and を are both "o".
- **H4** Cards that show the same reading are interchangeable: either "ji" card matches either じ or ぢ. Two kana cards never match each other in the romaji modes. In `hira-kata`, ぢ matches only ヂ.
- **H5** Kana that exist only in katakana (シェ, チェ, ジェ and the Extra section) appear only in `kata-romaji`. Rows picked there are ignored, not lost, when I switch to a mode without them.
- **H6** The setup screen is the chart. Each chart row is a checkbox showing every kana with its match under it (its romaji, or its katakana in `hira-kata`).
- **H6a** An "All" toggle picks every row, and each section has its own. Pressed when everything it covers is picked, it clears them instead. With only some picked, it shows as partly on. It covers only the rows of the current mode.
- **H7** The board does not follow the chart: with kana in chart order, a card's place gives it away (see B4).

### Epic I: Splash screen
- **I1** The game opens on a splash screen: the title, a Play button and everyone's top scores. Play goes to the setup screen. Leaving a game goes back to setup, not to the splash.
- **I2** The scores roll upwards like arcade credits, in an endless loop. They stop while the pointer is over them. If my system asks for reduced motion they stand still and I can scroll them.
- **I3** The roll is the top 30 games of all setups, best points first.
- **I4** Each game shows its name, points and setup: the pair mode, the rows (up to 5 by name, more as a count, and every row as "whole chart") and the shuffle, or "chart order" for older scores.
- **I5** With no scores yet, the splash invites me to set the first one. If the service is down, paused or slow, it says the scores can't load. Play works at once in every case. With no service configured, only the title and Play are shown.

### Epic P: Points
- **P1** A finished game earns 100 points a pair, less 10 for each miss (a move that found no pair) and 1 for each second.
- **P2** Harder boards are worth more: 200 a pair with the `all` shuffle. Games from before the shuffle choice, when kana lay in chart order, are worth 50 a pair.
- **P3** A game never earns less than 10 a pair, or more than a perfect game.
- **P4** Scores saved before points existed are converted, not lost: setup, moves and seconds are all it takes.
- **P5** The setup screen says how points work and what the picked setup is worth at most. The win banner shows the points and what they are made of.
- **P6** The database works out the points itself, so ranking needs no trust in the browser's sum. A test checks that both formulas agree.

- **P7** My points are on screen during play, by the same formula over the pairs found so far. They climb as I find pairs, drop with misses and time, and end on the final result.

### Epic R: Par
- **R1** Every board has a par, as in golf: the moves a player who forgets nothing needs on average, rounded. Such a player turns an unseen card, takes its match if they have seen it, and otherwise tries an unseen card. With the `rows` shuffle they know that a kana's answer is in the same row, and may start from either side.
- **R2** Par is worked out from the board's real size and shuffle, not picked by hand. A test plays thousands of games by the real rules to check it.
- **R3** During play I see par and where I am heading: my moves so far plus the moves the cards I have not matched should still take, against par. It starts on par. Luck and good memory take me under, slips take me over.
- **R4** The win banner says how many moves I finished under or over par, or that I made par. The setup screen shows the par of the picked setup.
- **R5** Par does not touch points, ranking or the shared board.

### Epic M: Memory
- **M1** A dial shows how perfectly I am remembering, from 0 to 100%. It is on screen during play, starts at 100% and moves at once when I slip. It never goes back up within a game.
- **M2** Only avoidable misses (slips) count against it: the misses the perfect memory of R1 never makes. A miss is a slip when either card was one I had already seen, when I had seen a card that matches my first one, or, with the `rows` shuffle, when the row of my second card holds no match for my first. Turning over a seen card whose match is still unknown counts, because an unseen card would have told me more. A miss between two new cards that could have matched is bad luck and costs nothing. So a game over par can still be 100%.
- **M3** Perfection is pairs / (pairs + slips), rounded down, with every pair on the board counted from the start. So 100% always means no slips, and the live dial ends on the final result.
- **M4** The win banner shows the dial with the number of avoidable misses. With none, it says the misses were bad luck, or that there were none.
- **M5** Perfection does not touch points, ranking or the shared board.
- **M6** Every finished game is logged in this browser, behind a `GameLog` interface (`load()`, `save(games)`). The latest 500 are kept. If storage is blocked, full or corrupt, the game plays on as normal. Games logged before M2 counted every slip are left out, because next to them later games would look like a drop.
- **M7** "Your memory" charts the perfection of my last 20 games on boards like this one, on the win banner and on the setup screen (for the picked setup). Alike means the same shuffle and a similar size (up to 5, 6 to 10, 11 to 20, 21 to 50, or over 50 pairs), because a bigger board is harder to remember. Match modes are charted together.
- **M8** From 6 games on it says whether I am improving: the average of the latest games against the earliest ones in the chart (up to 5 each). It is as plain about a drop as about a gain. A change under 5 points counts as steady. With fewer games it says how many are still needed.

### Epic N: Dealing the cards
- **N1** A game opens with the deck at the bottom of the screen. The cards slide off it, one after another, into their places. Play again deals again.
- **N2** After the last match I see the finished board for a moment. Then the cards turn face down and slide back into the deck, and the win banner opens.
- **N3** Each takes under a second and a half, however many cards there are.
- **N4** Any tap or key press skips the motion. A card can be flipped while others are still being dealt.
- **N5** The motion never costs points: the timer still starts at my first flip (F7) and stops at the last match. The game is saved at the last match, before the cards move.
- **N6** If my system asks for reduced motion, the board is simply there and the win banner opens at once.

## Next milestones
- Karuta mode: a kana sound is played (speech behind a `Speaker` interface), grab the matching card from a spread before the timer.
- Hanafuda month themes for card backs.
- Progress tracking per kana.
