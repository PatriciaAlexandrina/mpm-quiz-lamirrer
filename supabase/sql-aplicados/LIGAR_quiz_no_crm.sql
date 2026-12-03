-- Toda vez que uma resposta cai em mpm_respostas, cria (ou atualiza) a Pessoa
-- e a Jornada dela no Gerenciador/CRM da Lamirrer — pra nenhuma lead do quiz
-- ficar isolada, fora do funil que você já acompanha lá.
--
-- Identifica a pessoa pelo WhatsApp (é o identificador que liga quiz e CRM).
-- Se ela já existir com uma jornada mais avançada (compradora/aluna ativa),
-- NÃO rebaixa o estágio dela de volta pra "quiz_pago".

create or replace function public.sync_mpm_resposta_para_crm()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org_id uuid := 'efbc6757-2434-4999-9a59-74fd4f550471'; -- Lamirrer Brand Boutique
  v_pessoa_id uuid;
begin
  select id into v_pessoa_id
  from public.pessoas
  where organization_id = v_org_id and whatsapp = new.whatsapp
  limit 1;

  if v_pessoa_id is null then
    insert into public.pessoas (organization_id, nome, whatsapp, email, canal_aquisicao)
    values (v_org_id, new.nome, new.whatsapp, nullif(new.email, ''), 'quiz')
    returning id into v_pessoa_id;
  else
    update public.pessoas
    set email = coalesce(nullif(email, ''), nullif(new.email, ''))
    where id = v_pessoa_id;
  end if;

  insert into public.jornadas (organization_id, pessoa_id, frente, estagio)
  values (v_org_id, v_pessoa_id, 'consultoria', 'quiz_pago')
  on conflict (pessoa_id, frente) do update
    set estagio = case when jornadas.estagio = 'isca' then excluded.estagio else jornadas.estagio end;

  return new;
end;
$$;

drop trigger if exists on_mpm_resposta_sync_crm on public.mpm_respostas;
create trigger on_mpm_resposta_sync_crm
  after insert on public.mpm_respostas
  for each row execute function public.sync_mpm_resposta_para_crm();
