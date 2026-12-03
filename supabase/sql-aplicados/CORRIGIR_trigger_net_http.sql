-- Corrige o bug real que estava cancelando toda resposta do quiz:
-- a extensão pg_net cria suas funções no schema "net", não dentro de
-- "extensions.net" (isso não existe e quebra a transação inteira).
create or replace function public.trigger_gerar_mpm_completo()
returns trigger
language plpgsql
security definer
set search_path = public, net
as $$
begin
  insert into public.mpm_documentos (resposta_id, status)
  values (new.id, 'pendente');

  perform net.http_post(
    url := 'https://dofnfgozwqrtsdwclkbk.supabase.co/functions/v1/gerar-mpm-completo',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer sb_publishable_Ka_Sb_8nsyzmlCjY5ijTDw_hk50lX0T'
    ),
    body := jsonb_build_object('resposta_id', new.id),
    timeout_milliseconds := 120000
  );

  return new;
end;
$$;
