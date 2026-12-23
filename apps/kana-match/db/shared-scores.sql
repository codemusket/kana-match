-- Shared high score board. Run once in the Supabase SQL Editor (docs/kana-match/shared-scores-setup.md).
-- Browsers use the `anon` role: they may read scores and add new ones, nothing else.
create table public.scores (
  id bigint generated always as identity primary key,
  setup_key text not null check (
    setup_key ~ '^(hira-romaji|kata-romaji|hira-kata):(a|ka|sa|ta|na|ha|ma|ya|ra|wa)(,(a|ka|sa|ta|na|ha|ma|ya|ra|wa)){0,9}$'),
  name text not null check (char_length(name) between 1 and 10 and name ~ '^\S(.*\S)?$' and name !~ '[[:cntrl:]]'),
  moves integer not null check (moves between 3 and 9999), -- the smallest setup has 3 pairs
  seconds integer not null check (seconds between 0 and 86400),
  created_at timestamptz not null default now()
);

create index scores_ranking on public.scores (setup_key, moves, seconds, created_at);

alter table public.scores enable row level security;
revoke all on public.scores from anon, authenticated;
grant select on public.scores to anon;
grant insert (setup_key, name, moves, seconds) on public.scores to anon; -- not id or created_at
create policy "anyone can read scores" on public.scores for select to anon using (true);
create policy "anyone can add a score" on public.scores for insert to anon with check (true);
