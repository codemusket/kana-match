# Shared high scores: setup

The shared board uses [Supabase](https://supabase.com) (Free plan). Until step 4 is done, the game simply hides the board.

1. Sign up at https://supabase.com and create an organization on the Free plan.
2. Create a project. Let it generate the database password and keep that in your password manager. The game never uses it.
3. In the project, open **SQL Editor**, paste all of [`apps/kana-match/db/shared-scores.sql`](../../apps/kana-match/db/shared-scores.sql) and run it once. Then do the same with [`shared-scores-2-chart-rows.sql`](../../apps/kana-match/db/shared-scores-2-chart-rows.sql), which allows the rows added by the kana chart, and with [`shared-scores-3-shuffle.sql`](../../apps/kana-match/db/shared-scores-3-shuffle.sql), which allows a board per shuffle, and with [`shared-scores-4-points.sql`](../../apps/kana-match/db/shared-scores-4-points.sql), which adds points.
4. Open the project's **Connect** dialog. Copy the project URL and the **publishable** key (`sb_publishable_...`) into `apps/kana-match/.env.production`:
   ```
   VITE_SCORES_URL=https://<project>.supabase.co
   VITE_SCORES_KEY=sb_publishable_...
   ```
   Both are public by design. Never put the secret key (`sb_secret_...`), the `service_role` key or the database password in this repo; a unit test fails if a non-publishable key is there.
5. Run `npm test`, commit and push. The board goes live with the Pages deploy.

To remove a bad entry: **Table Editor** > `scores` > select the row > delete.

Free projects [pause after about a week of low activity](https://supabase.com/docs/guides/platform/free-project-pausing). You get an email first; resume it in the dashboard.
