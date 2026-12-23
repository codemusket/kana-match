-- Gives each shuffle its own shared board: a setup can now end in :rows or :all. Run once in the Supabase SQL
-- Editor, after shared-scores-2-chart-rows.sql. Scores already on the board are kept.
begin;
alter table public.scores
  drop constraint scores_setup_key_check,
  add constraint scores_setup_key_check check (
    setup_key ~ '^(hira-romaji|kata-romaji|hira-kata):[a-z]+(,[a-z]+){0,32}(:(rows|all))?$'
    and string_to_array(split_part(setup_key, ':', 2), ',') <@ array[
      'a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ya', 'ra', 'wa',
      'ga', 'za', 'da', 'ba', 'pa',
      'kya', 'sha', 'cha', 'nya', 'hya', 'mya', 'rya', 'gya', 'ja', 'bya', 'pya',
      'wi', 'kwa', 'tsa', 'ti', 'fa', 'di', 'va']);
commit;
