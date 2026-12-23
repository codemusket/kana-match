-- Ranks the shared board by points. Run once in the Supabase SQL Editor, after shared-scores-3-shuffle.sql.
-- Scores already on the board are kept, and get their points here. Same sum as src/scores/points.js.
begin;

create function public.score_points(setup_key text, moves integer, seconds integer) returns integer
language sql immutable set search_path = '' as $$
  select greatest(
    pairs * case split_part(setup_key, ':', 3) when 'all' then 200 when 'rows' then 100 else 50 end
      - greatest(moves - pairs, 0) * 10 - seconds,
    pairs * 10)::integer
  from (
    select coalesce(sum(case
      when k in ('a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ra', 'ga', 'za', 'da', 'ba', 'pa') then 5
      when k in ('ya', 'wa', 'kya', 'nya', 'hya', 'mya', 'rya', 'gya', 'bya', 'pya') then 3
      when k in ('sha', 'cha', 'ja') then case when katakana then 4 else 3 end
      when not katakana then 0 -- the rows below are written in katakana only
      when k in ('fa', 'va') then 5
      when k in ('kwa', 'tsa') then 4
      when k = 'wi' then 3
      when k in ('ti', 'di') then 2
      else 0
    end), 0)::bigint as pairs
    from (
      select distinct k, split_part(setup_key, ':', 1) = 'kata-romaji' as katakana
      from unnest(string_to_array(split_part(setup_key, ':', 2), ',')) as k
    ) as picked
  ) as counted
$$;
grant execute on function public.score_points(text, integer, integer) to anon, authenticated;

-- A generated column: the database fills it in, and nobody can write to it.
alter table public.scores
  add column points integer not null generated always as (public.score_points(setup_key, moves, seconds)) stored;

drop index public.scores_ranking;
create index scores_ranking on public.scores (points desc, created_at);

commit;
notify pgrst, 'reload schema';
