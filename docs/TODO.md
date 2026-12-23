# TODO notes (not requirements)

- Karuta mode: Speaker interface (Web Speech API first impl) + grab-the-card round.
- Consider extracting src/kana into a shared packages/kana once a second app needs it.
- Hanafuda month themes for card backs (12 motifs).
- The chart's footnote kana (イェ グァ トゥ ドゥ ヴュ) are not in the game.
- E2E Docker run does `npm ci` each time; cache it if it gets slow.
- High scores: a clear button.
- Splash: `listAll()` reads at most 1000 games, fewest moves first. Past that, big setups drop off it; use a database view that ranks per setup.
