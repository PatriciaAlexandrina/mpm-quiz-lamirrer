-- =========================================================================
-- MPM Oficial — geração automática do documento completo
-- Rodar isso inteiro no SQL Editor do Supabase (projeto Lamirrer Brand Boutique)
-- =========================================================================

-- 1) Tabela onde o texto completo gerado pela IA fica guardado
create table if not exists public.mpm_documentos (
  id uuid primary key default gen_random_uuid(),
  resposta_id uuid not null references public.mpm_respostas(id) on delete cascade,
  texto_completo text,
  google_doc_url text,
  drive_erro text,
  status text not null default 'pendente', -- pendente | gerado | erro
  erro_mensagem text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- se a tabela já existia de uma rodada anterior, garante as colunas novas
alter table public.mpm_documentos add column if not exists google_doc_url text;
alter table public.mpm_documentos add column if not exists drive_erro text;

alter table public.mpm_documentos enable row level security;

-- só quem está logada (Patrícia, via Supabase Auth) pode ler
drop policy if exists "mpm_documentos_leitura_autenticada" on public.mpm_documentos;
create policy "mpm_documentos_leitura_autenticada"
  on public.mpm_documentos for select
  to authenticated
  using (true);

-- escrita só pela Edge Function (usa a service role, que ignora RLS por padrão,
-- mas deixamos a policy explícita por clareza/segurança)
drop policy if exists "mpm_documentos_escrita_service_role" on public.mpm_documentos;
create policy "mpm_documentos_escrita_service_role"
  on public.mpm_documentos for all
  to service_role
  using (true)
  with check (true);

grant select on public.mpm_documentos to authenticated;
grant all on public.mpm_documentos to service_role;

-- 2) Extensão que permite o Postgres chamar uma URL (a Edge Function) via trigger
create extension if not exists pg_net with schema extensions;

-- 3) Função + trigger: toda vez que uma resposta nova entra em mpm_respostas,
--    cria a linha "pendente" em mpm_documentos e chama a Edge Function
--    gerar-mpm-completo pra preencher o texto.
create or replace function public.trigger_gerar_mpm_completo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.mpm_documentos (resposta_id, status)
  values (new.id, 'pendente');

  perform extensions.net.http_post(
    url := 'https://dofnfgozwqrtsdwclkbk.supabase.co/functions/v1/gerar-mpm-completo',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer sb_publishable_Ka_Sb_8nsyzmlCjY5ijTDw_hk50lX0T'
    ),
    body := jsonb_build_object('resposta_id', new.id)
  );

  return new;
end;
$$;

drop trigger if exists on_mpm_resposta_insert on public.mpm_respostas;
create trigger on_mpm_resposta_insert
  after insert on public.mpm_respostas
  for each row execute function public.trigger_gerar_mpm_completo();

-- =========================================================================
-- Depois de rodar este SQL, falta:
-- 1. Publicar a Edge Function "gerar-mpm-completo" (arquivo em
--    supabase/functions/gerar-mpm-completo/index.ts) — ver instruções no README_MPM_AUTOMACAO.md
-- 2. Criar o secret ANTHROPIC_API_KEY nela (Dashboard → Edge Functions → Secrets)
-- =========================================================================
