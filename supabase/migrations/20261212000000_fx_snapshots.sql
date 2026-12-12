-- STS Calculate · taxas de câmbio de referência (BCE)
-- Guarda o ficheiro diário do BCE tal como publicado. A leitura e validação estritas
-- são feitas pelo motor (@sts/calculate-engine: parseEcbDailyXml), fonte única de verdade.
-- Projeto Supabase PRÓPRIO do STS Calculate: não aplicar em STS Cold, Staging ou Live.

create table if not exists public.fx_snapshots (
  id          bigint generated always as identity primary key,
  source      text        not null check (source in ('ECB')),
  ref_date    date        not null,
  payload     text        not null check (length(payload) between 200 and 20000),
  fetched_at  timestamptz not null default now(),
  unique (source, ref_date)
);

alter table public.fx_snapshots enable row level security;

-- Leitura pública (dados públicos do BCE); escrita só pela função, com a chave de serviço.
drop policy if exists "fx_snapshots_read" on public.fx_snapshots;
create policy "fx_snapshots_read" on public.fx_snapshots for select to anon, authenticated using (true);

create index if not exists fx_snapshots_latest on public.fx_snapshots (source, ref_date desc);
