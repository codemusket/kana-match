-- Lets the shared board take the rows added by the kana chart. Run once in the Supabase SQL Editor, after
-- shared-scores.sql. Scores already on the board are kept.
begin;
alter table public.scores
  drop constraint scores_setup_key_check,
  drop constraint scores_moves_check,
  add constraint scores_setup_key_check check (
    setup_key ~ '^(hira-romaji|kata-romaji|hira-kata):[a-z]+(,[a-z]+){0,32}$'
    and string_to_array(split_part(setup_key, ':', 2), ',') <@ array[
      'a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ya', 'ra', 'wa',
      'ga', 'za', 'da', 'ba', 'pa',
      'kya', 'sha', 'cha', 'nya', 'hya', 'mya', 'rya', 'gya', 'ja', 'bya', 'pya',
      'wi', 'kwa', 'tsa', 'ti', 'fa', 'di', 'va']),
  add constraint scores_moves_check check (moves between 2 and 9999); -- the smallest setup has 2 pairs
commit;
