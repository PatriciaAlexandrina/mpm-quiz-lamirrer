-- Corrige o bug: respostas do quiz público estavam sendo bloqueadas
-- silenciosamente por falta de uma política de RLS que libere inserção
-- anônima (o quiz usa a chave "anon/publishable", que por padrão não tem
-- permissão nenhuma até a gente criar essa política).

alter table public.mpm_respostas enable row level security;

drop policy if exists "mpm_respostas_insert_publico" on public.mpm_respostas;
create policy "mpm_respostas_insert_publico"
  on public.mpm_respostas
  for insert
  to anon
  with check (true);
