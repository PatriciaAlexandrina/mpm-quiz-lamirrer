# Design — Mini Espelho de Presença + Quiz Assinatura Magnética (ligação ao motor do MPM)

Data: 2026-12-03

## Contexto

A Lamirrer tem hoje o motor oficial do MPM (`quiz-mpm-engine.js`, consumido por `quiz-mpm-lamirrer.html` e `mpm-aluna.html`, neste repositório), publicado em `mpm.lamirrer.com.br`, ligado ao Supabase e ao CRM da Lamirrer. É o quiz de consultoria, usado em sessão ao vivo ou no acesso automático da aluna (20 perguntas: 10 Alma + 10 Persona).

A Frente 1 está construindo um produto de entrada novo, a **Assinatura Magnética** (R$47), formado por dois quizzes:
- **Mini Espelho de Presença** (grátis, isca): 6 perguntas, define um grupo entre as 3 forças femininas — nutrir e cuidar / amadurecer e integrar / criar e expandir.
- **Quiz pago** (Assinatura Magnética): 28 perguntas fechadas (20 Arquetípicas + 8 das outras 4 Inteligências: Autoral, Ancestral, Afetiva, Artificial) + 4 campos de texto.

Nenhum dos dois ainda existe em código — só como spec em `patricia-lamirrer-consultoria/estrategia/`. Este documento desenha como construí-los ligados ao motor que já existe, sem duplicar lógica e sem risco de os resultados contradizerem entre produtos.

## Escopo desta etapa

Só **captura + pontuação + gravação automática**. Não entra nesta etapa: a geração do resultado de 14 seções por IA, nem o agente Artificial. Essas duas peças já estão desenhadas (ver `Quiz Completo — Prompt de Geração (teste).md` e `Quiz Completo — Agente Artificial (desenho).md`) e ficam para a próxima etapa.

## Decisões fechadas

1. **Repositório novo**: `assinatura-magnetica-lamirrer`, GitHub Pages, sem domínio próprio por enquanto (usa a URL padrão do GitHub Pages até a Patrícia decidir e configurar um domínio).
2. **Motor compartilhado, sem duplicar**: as duas páginas novas carregam `quiz-mpm-engine.js` direto de `https://mpm.lamirrer.com.br/quiz-mpm-engine.js` via tag `<script>`. Qualquer correção no motor (perguntas, pontuação, textos de arquétipo) vale para os três produtos (MPM oficial, Mini Espelho, Quiz pago) ao mesmo tempo — fonte única de verdade.
3. **Mesmo projeto Supabase** da Lamirrer (`dofnfgozwqrtsdwclkbk`), para compartilhar identificação por WhatsApp e ligação com o CRM.
4. **As 20 perguntas Arquetípicas do quiz pago são IDÊNTICAS às do MPM oficial** (não criar uma versão nova/diferente) — ver "Mecânica de upsell" abaixo para o motivo.
5. **A força do Mini Espelho trava só o núcleo de Alma** no quiz pago (os 10 arquétipos do Sagrado Feminino, dentro do grupo nutrir/amadurecer/criar já definido). O núcleo de Persona (os 12 de Jung) continua sendo calculado livre, só pela pontuação das próprias perguntas — hoje não existe uma ligação escrita entre os grupos de Jung e as 3 forças femininas, então não travamos isso.
6. **A trava é automática e obrigatória, nunca manual.** O produto é 100% automatizado por desenho (esse é o próprio motivo dele existir — tirar a Patrícia da operação); não pode depender de revisão dela para não contradizer. Por isso a restrição do núcleo de Alma ao grupo travado é uma regra de cálculo, não uma bandeira pra revisar depois.
7. **CRM**: réplica do padrão que já existe (`sync_mpm_resposta_para_crm` / `LIGAR_quiz_no_crm.sql`). Mini Espelho grava `estagio='isca'`, Quiz pago grava `estagio='quiz_pago'`, sempre `frente='consultoria'`, nunca rebaixando estágio de quem já estiver mais avançada na jornada.

## Mecânica de upsell (Quiz pago → MPM completo)

Pergunta original da Patrícia: se uma cliente compra a Assinatura Magnética e depois quer o MPM completo (consultoria, R$897+), ela teria que refazer as 20 perguntas de arquétipo?

**Resposta: não.** As 20 perguntas continuam idênticas entre os dois produtos exatamente para permitir isso: quando a mesma pessoa (mesmo WhatsApp) já tem uma resposta gravada em `quiz_pago_respostas`, o fluxo do MPM completo (`mpm-aluna.html`, e futuramente `quiz-mpm-lamirrer.html` na sessão ao vivo) pula as 20 perguntas de arquétipo e os textos de transição (`soulIntro`/`externalIntro`) e usa o núcleo + complementares já calculados. A cliente só responde as 8 perguntas abertas sobre o negócio (`NEGOCIO_QUESTIONS`), que são mais profundas que a Camada 0 do quiz pago e específicas da sessão de consultoria.

Isso resolve dois problemas de uma vez: zero fricção pra cliente (não repete 20 perguntas) e zero risco de divergência de resultado (o núcleo nunca é recalculado duas vezes com respostas potencialmente diferentes). O gancho de venda do MPM completo pra quem já tem a Assinatura Magnética muda de "descubra seu arquétipo" para "você já sabe o que é — agora vem a hora de aplicar isso com profundidade, comigo, ao vivo" (sessão viva + Theta Healing + documento de 33 blocos).

### Fluxo de `mpm-aluna.html` (ajuste necessário, fora do escopo desta etapa de build mas desenhado aqui para não quebrar depois)

Fluxo atual: `intro` → `negocio` (8 perguntas) → `soulIntro` → 10 perguntas Alma → `externalIntro` → 10 perguntas Persona → `processing` → resultado.

Fluxo novo, só quando o WhatsApp já existe em `quiz_pago_respostas`:
`intro` → (reconhece o WhatsApp) → `negocio` (8 perguntas) → `processing` (usa núcleo/complementares já gravados) → resultado.

Quem nunca fez o quiz pago segue o fluxo de hoje, sem nenhuma mudança.

## Arquitetura técnica

### Páginas novas (repositório `assinatura-magnetica-lamirrer`)

- `mini-espelho.html`: abertura → captura nome + WhatsApp → 6 perguntas (pontuação N/A/C definida em texto próprio desta página, não no engine compartilhado, pois é uma lógica simples e exclusiva deste produto) → calcula força dominante → resultado (um dos 3 textos já escritos) → gancho pro quiz pago.
- `quiz-pago.html`: Camada 0 (nome, WhatsApp, área de atuação, o que faz) → busca força travada pelo WhatsApp em `mini_espelho_respostas` → 20 perguntas Arquetípicas (via `SOUL_QUESTIONS`/`EXTERNAL_QUESTIONS` do engine compartilhado, cálculo de Alma restrito ao grupo travado) → Autoral (2 + texto) → Ancestral (2 + texto) → Afetiva (3) → Artificial (1, configuração) → grava tudo.

### Tabelas novas (Supabase, mesmo projeto)

**`mini_espelho_respostas`**
- `id`, `nome`, `whatsapp`, `pontos_n`, `pontos_a`, `pontos_c`, `forca` (nutrir | amadurecer | criar), `created_at`.

**`quiz_pago_respostas`**
- `id`, `nome`, `whatsapp`, `area_atuacao`, `o_que_faz`, `respostas_arquetipicas` (jsonb, as 20 escolhas), `nucleo_alma`, `complementares_alma` (array), `nucleo_persona`, `complementares_persona` (array), `balde_autoral`, `texto_autoral`, `balde_ancestral`, `texto_ancestral`, `balde_afetiva`, `modo_artificial`, `forca_mini_espelho` (preenchido via lookup, para registro/consistência, não recalculado), `created_at`.

### Função de restrição do núcleo de Alma

Nova função utilitária (vive em `quiz-pago.html`, não no engine compartilhado, porque é uma regra exclusiva deste produto — o MPM oficial não tem essa restrição):
- Recebe a pontuação bruta das 10 perguntas de Alma (via `scoreOf` do engine) e o grupo travado.
- Filtra o `ranked()` para considerar só os arquétipos do grupo travado (mapa de 3-4 arquétipos por grupo, hoje documentado em `MPM.md` no vault: Grupo nutrir = Mãe, Curadora, Sacerdotisa · Grupo amadurecer = Anciã, Feiticeira, Rainha, Selvagem · Grupo criar = Donzela, Guerreira, Amante).
- Define núcleo = 1º lugar dentro do grupo; complementares = 2º/3º lugar, também dentro do grupo (nunca saem do grupo).

### Trigger CRM

Réplica de `sync_mpm_resposta_para_crm` para cada tabela nova, mesma lógica de não rebaixar estágio:
- `mini_espelho_respostas` → `estagio='isca'`.
- `quiz_pago_respostas` → `estagio='quiz_pago'`.

## Fora do escopo desta etapa (fica para depois)

- Geração do resultado de 14 seções por IA.
- Agente Artificial (liberação e system prompt em produção).
- Página de venda, checkout, preço exato, order bump.
- Ajuste efetivo em `mpm-aluna.html` para o desvio de quem já tem quiz pago (desenhado aqui, não implementado nesta etapa).
- Domínio próprio para o repositório novo.

## Relacionado

- `README_MPM_AUTOMACAO.md` (este repo) — automação do MPM completo.
- `patricia-lamirrer-consultoria/estrategia/Checklist — Quiz 5 Inteligencias + MPM Automacao (amanha).md` — checklist geral do Trilho A/B.
- `MPM.md` no vault — fonte da divisão em 3 forças e grupos de arquétipos de Alma.
