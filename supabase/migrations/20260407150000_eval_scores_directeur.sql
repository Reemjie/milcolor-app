-- Évaluation directeur (même grille) pour comparer les radars
alter table public.evaluations_bafa
  add column if not exists scores_directeur jsonb default '{}'::jsonb;

comment on column public.evaluations_bafa.scores_directeur is
  'Notes du directeur sur la même grille que scores (auto-évaluation)';
