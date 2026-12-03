-- Atualiza o gatilho que manda o quiz pro CRM:
-- 1) marca qual quiz foi (produto_atual da jornada) — você tem mais de um quiz
--    alimentando o mesmo canal "quiz" no CRM, esse aqui é o "MPM".
-- 2) grava o resultado (arquétipos dominantes + complementares) como um
--    evento na linha do tempo da pessoa, pra aparecer na ficha dela no CRM
--    (hoje só o contato chegava lá, o resultado ficava só na Área da Paty).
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

  insert into public.jornadas (organization_id, pessoa_id, frente, estagio, produto_atual)
  values (v_org_id, v_pessoa_id, 'consultoria', 'quiz_pago', 'MPM')
  on conflict (pessoa_id, frente) do update
    set estagio = case when jornadas.estagio = 'isca' then excluded.estagio else jornadas.estagio end,
        produto_atual = coalesce(jornadas.produto_atual, excluded.produto_atual);

  insert into public.eventos (organization_id, pessoa_id, tipo, payload)
  values (
    v_org_id,
    v_pessoa_id,
    'quiz_mpm_respondido',
    jsonb_build_object(
      'quiz', 'MPM',
      'area', new.area,
      'alma_dominante', new.alma_dominante,
      'externa_dominante', new.externa_dominante,
      'alma_complementares', new.alma_complementares,
      'externa_complementares', new.externa_complementares,
      'negocio', new.negocio
    )
  );

  return new;
end;
$$;
