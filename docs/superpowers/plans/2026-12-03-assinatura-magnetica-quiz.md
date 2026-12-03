# Mini Espelho de Presença + Quiz Assinatura Magnética — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Mini Espelho de Presença (free quiz) and the Quiz Assinatura Magnética (R$47 paid quiz) as two static pages in a new repository, reusing the existing MPM scoring engine, writing to Supabase, and syncing into the Lamirrer CRM — exactly as designed in `docs/superpowers/specs/2026-12-03-assinatura-magnetica-quiz-design.md`.

**Architecture:** Two standalone static HTML+JS pages (no build step, no framework), same pattern as `quiz-mpm-lamirrer.html`/`mpm-aluna.html` in this repo. Both load `quiz-mpm-engine.js` straight from `https://mpm.lamirrer.com.br/quiz-mpm-engine.js` so the Arquetípica scoring is never duplicated. Two new Supabase tables (`mini_espelho_respostas`, `quiz_pago_respostas`) each with a CRM-sync trigger mirroring the existing `sync_mpm_resposta_para_crm` pattern. A dedicated module (`quiz-pago-nucleo.js`) restricts the Alma núcleo to the group already locked by the Mini Espelho — the only genuinely new piece of scoring logic, and the one with real unit tests.

**Tech Stack:** Vanilla JS (ES2017+), `@supabase/supabase-js@2` via CDN, Supabase Postgres + RLS + triggers, GitHub Pages, Node's built-in test runner (`node --test`) for the pure-logic modules.

## Global Constraints

- No build tooling, no npm dependencies — plain `<script>` tags, same as every other page in this family of products.
- `SUPABASE_URL = "https://dofnfgozwqrtsdwclkbk.supabase.co"` and `SUPABASE_ANON_KEY = "sb_publishable_Ka_Sb_8nsyzmlCjY5ijTDw_hk50lX0T"` — same project as the MPM oficial quiz, so WhatsApp identification and CRM sync work across products.
- `canal_aquisicao` on `public.pessoas` has a DB check constraint allowing only `'whatsapp' | 'instagram' | 'site' | 'indicacao' | 'quiz' | 'kiwify' | 'podcast' | 'outro'`. Always use `'quiz'` — never invent a new value, it will violate the constraint and roll back the insert.
- `frente` for both products is `'consultoria'`. Valid `estagio` values for that frente: `'isca' | 'quiz_pago' | 'compradora' | 'aluna_ativa'`. Mini Espelho → `'isca'`. Quiz pago → `'quiz_pago'`.
- Organization id for the Lamirrer: `efbc6757-2434-4999-9a59-74fd4f550471`.
- Copy (question text, result text, CTA text) comes verbatim from `patricia-lamirrer-consultoria/estrategia/Mini Espelho de Presença — Qual é a sua Força (conteúdo).md` and `Quiz Completo — Perguntas das 5 Inteligências.md`. Never paraphrase or improve on approved copy — it was already reviewed and signed off by the Patrícia.
- Portuguese (pt-BR) in every user-facing string, comment, and commit message.
- The 3 grupos de Alma (ver `MPM.md` no vault): `N` (nutrir e cuidar) = Mãe, Curadora, Sacerdotisa · `A` (amadurecer e integrar) = Anciã, Feiticeira, Rainha, Selvagem · `C` (criar e expandir) = Donzela, Guerreira, Amante.

---

### Task 1: Criar o repositório e habilitar o GitHub Pages

**Files:**
- Create: `README.md` (novo repositório `assinatura-magnetica-lamirrer`)

**Interfaces:**
- Produces: a URL pública GitHub Pages onde as próximas tasks publicam `mini-espelho.html` e `quiz-pago.html`.

- [ ] **Step 1: Criar o repositório no GitHub**

```bash
gh repo create PatriciaAlexandrina/assinatura-magnetica-lamirrer --public --description "Mini Espelho de Presenca + Quiz Assinatura Magnetica - Lamirrer Brand Boutique"
```

Expected: imprime a URL `https://github.com/PatriciaAlexandrina/assinatura-magnetica-lamirrer`.

- [ ] **Step 2: Clonar localmente**

```bash
git clone https://github.com/PatriciaAlexandrina/assinatura-magnetica-lamirrer.git "C:/Users/Patricia/projetos/assinatura-magnetica-lamirrer"
```

- [ ] **Step 3: Criar o README e o primeiro commit**

Conteúdo de `C:/Users/Patricia/projetos/assinatura-magnetica-lamirrer/README.md`:

```markdown
# Assinatura Magnética — Lamirrer Brand Boutique

Mini Espelho de Presença (isca grátis) + Quiz Assinatura Magnética (R$47),
produto de entrada da Frente 1. Reusa o motor de pontuação do MPM oficial
(`https://mpm.lamirrer.com.br/quiz-mpm-engine.js`) e grava respostas no
mesmo projeto Supabase, sincronizando automaticamente com o CRM da
Lamirrer.

Design e plano: ver `docs/superpowers/` no repositório `mpm-quiz-lamirrer`.
```

```bash
cd "C:/Users/Patricia/projetos/assinatura-magnetica-lamirrer"
git add README.md
git commit -m "docs: adiciona README inicial"
git push
```

- [ ] **Step 4: Habilitar o GitHub Pages (branch main, raiz)**

```bash
echo '{"source":{"branch":"main","path":"/"}}' | gh api -X POST repos/PatriciaAlexandrina/assinatura-magnetica-lamirrer/pages --input -
```

Expected: resposta JSON com `"status":"built"` ou `"building"` e um campo `"html_url"` do tipo `https://patriciaalexandrina.github.io/assinatura-magnetica-lamirrer/`.

Se retornar erro 409 (Pages já existe), confirmar que já está habilitado:

```bash
gh api repos/PatriciaAlexandrina/assinatura-magnetica-lamirrer/pages
```

- [ ] **Step 5: Anotar a URL pública** para uso nas próximas tasks (ex.: `https://patriciaalexandrina.github.io/assinatura-magnetica-lamirrer/`).

---

### Task 2: Motor de pontuação do Mini Espelho (`mini-espelho-engine.js`)

**Files:**
- Create: `mini-espelho-engine.js`
- Test: `tests/mini-espelho-engine.test.js`

**Interfaces:**
- Produces: `MINI_ESPELHO_QUESTIONS` (array de 6 perguntas), `FORCA_LABELS` (`{N,A,C} -> texto`), `scoreMiniEspelho(answers) -> {N,A,C}`, `forcaDominante(scores) -> "N"|"A"|"C"`. Consumido por `mini-espelho.html` (Task 5).

- [ ] **Step 1: Escrever os testes que falham**

Criar `tests/mini-espelho-engine.test.js`:

```js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  MINI_ESPELHO_QUESTIONS,
  scoreMiniEspelho,
  forcaDominante
} = require("../mini-espelho-engine.js");

test("conta 1 ponto por resposta na força certa", () => {
  const answers = [0, 2, 1, 2, 1, 1];
  const scores = scoreMiniEspelho(answers);
  assert.equal(scores.N, 3);
  assert.equal(scores.A, 2);
  assert.equal(scores.C, 1);
});

test("ignora perguntas não respondidas (null)", () => {
  const answers = [0, null, null, null, null, null];
  const scores = scoreMiniEspelho(answers);
  assert.equal(scores.N, 1);
  assert.equal(scores.A, 0);
  assert.equal(scores.C, 0);
});

test("força dominante é a de maior pontuação", () => {
  assert.equal(forcaDominante({ N: 1, A: 4, C: 2 }), "A");
});

test("em empate, prioriza na ordem N, A, C", () => {
  assert.equal(forcaDominante({ N: 2, A: 2, C: 0 }), "N");
  assert.equal(forcaDominante({ N: 0, A: 2, C: 2 }), "A");
});

test("todas as 6 perguntas têm exatamente as 3 forças (N, A, C)", () => {
  MINI_ESPELHO_QUESTIONS.forEach((q) => {
    const letras = q.options.map((o) => o.a).sort();
    assert.deepEqual(letras, ["A", "C", "N"]);
  });
});
```

- [ ] **Step 2: Rodar os testes e confirmar que falham**

```bash
cd "C:/Users/Patricia/projetos/assinatura-magnetica-lamirrer"
node --test tests/mini-espelho-engine.test.js
```

Expected: FAIL — `Cannot find module '../mini-espelho-engine.js'`.

- [ ] **Step 3: Escrever `mini-espelho-engine.js`**

```js
/* =========================================================================
   MOTOR DO MINI ESPELHO DE PRESENÇA — 6 perguntas, 3 forças
   N = nutrir e cuidar · A = amadurecer e integrar · C = criar e expandir
   Copia literal de "Mini Espelho de Presença — Qual é a sua Força
   (conteúdo).md" — não alterar o texto sem aprovação da Patrícia.
   ========================================================================= */

const MINI_ESPELHO_QUESTIONS = [
  { q: "Você se sente mais você quando vende de qual jeito?", options: [
    { t: "Quando é quase um papo de amiga: eu acolho, cuido, e a pessoa sente que pode confiar em mim.", a: "N" },
    { t: "Quando eu chego inteira e firme: não preciso convencer de nada, a minha presença já diz o valor.", a: "A" },
    { t: "Quando eu movimento: lanço, provoco, mostro o novo e puxo a pessoa pra ação.", a: "C" }
  ]},
  { q: "Depois de um trabalho com você, como você quer ser lembrada?", options: [
    { t: "“Ela me transformou por dentro — eu saí outra pessoa.”", a: "A" },
    { t: "“Ela me tirou da inércia, me fez criar e ousar o que eu não ousava.”", a: "C" },
    { t: "“Ela me acolheu, me senti cuidada e segura do começo ao fim.”", a: "N" }
  ]},
  { q: "O que mais te trava hoje?", options: [
    { t: "Começo muito e não fecho: mil ideias ao mesmo tempo, e aí me disperso.", a: "C" },
    { t: "Me doo demais, cuido de todo mundo e me esqueço — e aí me sobrecarrego.", a: "N" },
    { t: "A autoexigência: medo de errar, de não estar pronta, e aí eu seguro as coisas.", a: "A" }
  ]},
  { q: "Como é a sua relação com quem você atende?", options: [
    { t: "Vira quase família: eu construo comunidade, relação longa e próxima.", a: "N" },
    { t: "É relação de energia e movimento: eu inspiro, contagio, abro caminho.", a: "C" },
    { t: "É relação de profundidade: poucos clientes, bem fundos, que me veem como referência.", a: "A" }
  ]},
  { q: "No fundo, o que te move a empreender?", options: [
    { t: "Criar o que ainda não existe, expandir, abrir as portas sem esperar permissão.", a: "C" },
    { t: "Transformar de verdade, com profundidade, e ocupar o meu lugar com maturidade.", a: "A" },
    { t: "Cuidar de gente, criar um lugar seguro, deixar as pessoas melhores do que chegaram.", a: "N" }
  ]},
  { q: "De que jeito você se sente mais à vontade pra aparecer e falar do seu negócio?", options: [
    { t: "Em conteúdo com profundidade: um texto, uma fala pensada, quando eu tenho algo de verdade pra dizer.", a: "A" },
    { t: "No improviso e no movimento: story ao vivo, vídeo, no calor da hora, sem muito roteiro.", a: "C" },
    { t: "Na conversa próxima: DM, grupo pequeno, de perto, construindo confiança aos pouquinhos.", a: "N" }
  ]}
];

const FORCA_LABELS = { N: "nutrir e cuidar", A: "amadurecer e integrar", C: "criar e expandir" };

function scoreMiniEspelho(answers) {
  const scores = { N: 0, A: 0, C: 0 };
  answers.forEach((choice, i) => {
    if (choice === null || choice === undefined) return;
    const a = MINI_ESPELHO_QUESTIONS[i].options[choice].a;
    scores[a] = (scores[a] || 0) + 1;
  });
  return scores;
}

function forcaDominante(scores) {
  const ordem = ["N", "A", "C"];
  let melhor = ordem[0];
  ordem.forEach((k) => { if (scores[k] > scores[melhor]) melhor = k; });
  return melhor;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { MINI_ESPELHO_QUESTIONS, FORCA_LABELS, scoreMiniEspelho, forcaDominante };
}
```

- [ ] **Step 4: Rodar os testes de novo e confirmar que passam**

```bash
node --test tests/mini-espelho-engine.test.js
```

Expected: PASS, 5 testes verdes.

- [ ] **Step 5: Commit**

```bash
git add mini-espelho-engine.js tests/mini-espelho-engine.test.js
git commit -m "feat: motor de pontuacao do Mini Espelho de Presenca"
git push
```

---

### Task 3: Motor de restrição do núcleo de Alma (`quiz-pago-nucleo.js`)

**Files:**
- Create: `quiz-pago-nucleo.js`
- Test: `tests/quiz-pago-nucleo.test.js`

**Interfaces:**
- Consumes: um objeto `scores` no formato produzido por `scoreOf()` do `quiz-mpm-engine.js` (chave = nome do arquétipo de Alma, valor = pontuação).
- Produces: `GRUPOS_ALMA` (`{N,A,C} -> string[]`), `nucleoAlmaRestrito(scores, letra) -> { nucleo: string, complementares: string[] }`. Consumido por `quiz-pago.html` (Task 7).

- [ ] **Step 1: Escrever os testes que falham**

Criar `tests/quiz-pago-nucleo.test.js`:

```js
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { GRUPOS_ALMA, nucleoAlmaRestrito } = require("../quiz-pago-nucleo.js");

test("grupos de Alma batem com o mapeamento do MPM.md", () => {
  assert.deepEqual(GRUPOS_ALMA.N, ["Mãe", "Curadora", "Sacerdotisa"]);
  assert.deepEqual(GRUPOS_ALMA.A, ["Anciã", "Feiticeira", "Rainha", "Selvagem"]);
  assert.deepEqual(GRUPOS_ALMA.C, ["Donzela", "Guerreira", "Amante"]);
});

test("escolhe o núcleo só entre os arquétipos do grupo travado", () => {
  const scores = { "Mãe": 1, "Curadora": 5, "Sacerdotisa": 2, "Rainha": 9, "Donzela": 9 };
  const resultado = nucleoAlmaRestrito(scores, "N");
  assert.equal(resultado.nucleo, "Curadora");
});

test("ignora pontuação mais alta fora do grupo travado", () => {
  const scores = { "Mãe": 1, "Curadora": 2, "Sacerdotisa": 0, "Rainha": 100 };
  const resultado = nucleoAlmaRestrito(scores, "N");
  assert.notEqual(resultado.nucleo, "Rainha");
  assert.equal(resultado.nucleo, "Curadora");
});

test("complementares são o 2º e 3º lugar dentro do grupo", () => {
  const scores = { "Anciã": 5, "Feiticeira": 3, "Rainha": 1, "Selvagem": 0 };
  const resultado = nucleoAlmaRestrito(scores, "A");
  assert.equal(resultado.nucleo, "Anciã");
  assert.deepEqual(resultado.complementares, ["Feiticeira", "Rainha"]);
});

test("arquétipo sem pontuação (undefined) conta como zero", () => {
  const scores = { "Donzela": 3 };
  const resultado = nucleoAlmaRestrito(scores, "C");
  assert.equal(resultado.nucleo, "Donzela");
  assert.deepEqual(resultado.complementares.sort(), ["Amante", "Guerreira"]);
});

test("lança erro se a letra do grupo não existir", () => {
  assert.throws(() => nucleoAlmaRestrito({}, "X"), /desconhecida/);
});
```

- [ ] **Step 2: Rodar os testes e confirmar que falham**

```bash
node --test tests/quiz-pago-nucleo.test.js
```

Expected: FAIL — `Cannot find module '../quiz-pago-nucleo.js'`.

- [ ] **Step 3: Escrever `quiz-pago-nucleo.js`**

```js
/* =========================================================================
   RESTRIÇÃO DO NÚCLEO DE ALMA — só usado no Quiz pago (Assinatura
   Magnética), quando a cliente já tem uma força travada pelo Mini
   Espelho de Presença. O MPM oficial (quiz-mpm-engine.js) NUNCA usa
   essa restrição — lá o núcleo de Alma é sempre livre.

   Mapeamento de grupos conforme "MPM.md" no vault (seção "As 3 forças
   femininas" / "Essência de Alma — Grupo 1/2/3").
   ========================================================================= */

const GRUPOS_ALMA = {
  N: ["Mãe", "Curadora", "Sacerdotisa"],
  A: ["Anciã", "Feiticeira", "Rainha", "Selvagem"],
  C: ["Donzela", "Guerreira", "Amante"]
};

function nucleoAlmaRestrito(scores, letra) {
  const grupo = GRUPOS_ALMA[letra];
  if (!grupo) throw new Error(`Força do Mini Espelho desconhecida: ${letra}`);

  const rank = grupo
    .map((arquetipo) => [arquetipo, scores[arquetipo] || 0])
    .sort((a, b) => b[1] - a[1]);

  const nucleo = rank[0][0];
  const complementares = rank.slice(1, 3).map(([arquetipo]) => arquetipo);
  return { nucleo, complementares };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { GRUPOS_ALMA, nucleoAlmaRestrito };
}
```

- [ ] **Step 4: Rodar os testes de novo e confirmar que passam**

```bash
node --test tests/quiz-pago-nucleo.test.js
```

Expected: PASS, 6 testes verdes.

- [ ] **Step 5: Commit**

```bash
git add quiz-pago-nucleo.js tests/quiz-pago-nucleo.test.js
git commit -m "feat: restricao do nucleo de Alma ao grupo travado pelo Mini Espelho"
git push
```

---

### Task 4: Tabela `mini_espelho_respostas` no Supabase + sincronização com o CRM

**Files:**
- Create: `supabase/01_mini_espelho_respostas.sql`

**Interfaces:**
- Produces: tabela `public.mini_espelho_respostas` com colunas `id, nome, whatsapp, pontos_n, pontos_a, pontos_c, forca, forca_codigo, created_at`. Consumida por `mini-espelho.html` (grava) e `quiz-pago.html` (lê `forca_codigo` pelo `whatsapp`).

- [ ] **Step 1: Escrever o SQL**

Criar `supabase/01_mini_espelho_respostas.sql`:

```sql
-- =========================================================================
-- Mini Espelho de Presença — tabela + RLS + sincronização com o CRM
-- Rodar isso inteiro no SQL Editor do Supabase (projeto Lamirrer Brand Boutique)
-- =========================================================================

create table if not exists public.mini_espelho_respostas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  whatsapp text not null,
  pontos_n integer not null default 0,
  pontos_a integer not null default 0,
  pontos_c integer not null default 0,
  forca text not null,          -- texto humano, ex: "nutrir e cuidar"
  forca_codigo text not null,   -- "N" | "A" | "C", usado pelo Quiz pago
  created_at timestamptz not null default now()
);

alter table public.mini_espelho_respostas enable row level security;

drop policy if exists "mini_espelho_insert_publico" on public.mini_espelho_respostas;
create policy "mini_espelho_insert_publico"
  on public.mini_espelho_respostas
  for insert
  to anon
  with check (true);

drop policy if exists "mini_espelho_select_publico" on public.mini_espelho_respostas;
create policy "mini_espelho_select_publico"
  on public.mini_espelho_respostas
  for select
  to anon
  using (true);

-- Sincroniza com o CRM: cria/atualiza a Pessoa e a Jornada em estágio "isca".
-- Nunca rebaixa quem já estiver mais avançada (a trigger só faz "do nothing"
-- em conflito, porque "isca" é o primeiro estágio possível).
create or replace function public.sync_mini_espelho_para_crm()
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
    insert into public.pessoas (organization_id, nome, whatsapp, canal_aquisicao)
    values (v_org_id, new.nome, new.whatsapp, 'quiz')
    returning id into v_pessoa_id;
  end if;

  insert into public.jornadas (organization_id, pessoa_id, frente, estagio)
  values (v_org_id, v_pessoa_id, 'consultoria', 'isca')
  on conflict (pessoa_id, frente) do nothing;

  return new;
end;
$$;

drop trigger if exists on_mini_espelho_resposta_sync_crm on public.mini_espelho_respostas;
create trigger on_mini_espelho_resposta_sync_crm
  after insert on public.mini_espelho_respostas
  for each row execute function public.sync_mini_espelho_para_crm();
```

- [ ] **Step 2: Abrir o arquivo pra Patrícia e guiar o clique no Supabase**

```bash
start "supabase/01_mini_espelho_respostas.sql"
```

Pedir pra ela: abrir `https://supabase.com/dashboard/project/dofnfgozwqrtsdwclkbk/sql/new`, colar o conteúdo do arquivo inteiro, clicar em "Run". Confirmar com ela que apareceu "Success. No rows returned" e não um erro.

- [ ] **Step 3: Commit**

```bash
git add supabase/01_mini_espelho_respostas.sql
git commit -m "feat: tabela do Mini Espelho de Presenca com sync para o CRM"
git push
```

---

### Task 5: Página do Mini Espelho (`mini-espelho.html`)

**Files:**
- Create: `mini-espelho.html`

**Interfaces:**
- Consumes: `MINI_ESPELHO_QUESTIONS`, `FORCA_LABELS`, `scoreMiniEspelho`, `forcaDominante` (de `mini-espelho-engine.js`, Task 2); tabela `mini_espelho_respostas` (Task 4).
- Produces: redireciona para `quiz-pago.html?whatsapp=<numero>` no CTA final.

- [ ] **Step 1: Escrever `mini-espelho.html`**

```html
<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Qual é o seu Jeito de Marcar Presença?</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="mini-espelho-engine.js"></script>
<style>
  body{font-family:Georgia,serif;background:#f7f1ec;color:#3a2c22;max-width:640px;margin:0 auto;padding:24px;line-height:1.5;}
  .card{background:#fff;border-radius:12px;padding:28px;box-shadow:0 2px 10px rgba(0,0,0,.08);}
  button{background:#7a3b2e;color:#fff;border:none;border-radius:8px;padding:12px 20px;font-size:1rem;cursor:pointer;margin-top:16px;}
  input{width:100%;padding:10px;font-size:1rem;margin-top:8px;border:1px solid #ccc;border-radius:6px;box-sizing:border-box;}
  .opcao{display:block;width:100%;text-align:left;background:#fff;border:1px solid #d9c9bd;color:#3a2c22;margin-top:10px;}
  .opcao:hover{background:#f0e4da;}
  blockquote{color:#6b5848;font-style:italic;}
  label{font-weight:bold;display:block;margin-top:16px;}
</style>
</head>
<body>
<div id="app">Carregando…</div>
<script>
const SUPABASE_URL = "https://dofnfgozwqrtsdwclkbk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Ka_Sb_8nsyzmlCjY5ijTDw_hk50lX0T";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const RESULTADOS = {
  N: {
    titulo: "Você é das que acolhem e criam pertencimento.",
    corpo: "Deixa eu te falar uma coisa: você é daquelas que o cliente escreve meses depois só pra agradecer de novo. Porque a sua marca se constrói no vínculo, não no barulho. Você olha pra cada cliente e enxerga uma pessoa inteira. E isso, num mercado onde todo mundo quer vender rápido e seguir pro próximo, é raríssimo, tá?",
    luz: "O que você faz melhor que ninguém é criar lugar. Um lugar onde quem chega inseguro vai, de perto de você, ganhando coragem no próprio ritmo. Você cuida de verdade, lembra dos detalhes, cria laço — e laço é o que faz a pessoa ficar por anos, te indicar, virar comunidade. Enquanto muita gente corre atrás do lançamento da semana, você constrói a base que sustenta uma marca a vida inteira. Esse calor é o seu maior ativo.",
    frase: "“Comigo, quem chega encontra um lugar seguro pra crescer no próprio ritmo.”",
    porque: "O seu cuidado é real, mas na hora de se apresentar ele sai sempre do mesmo jeito — “sou acolhedora, sou humana, cuido de cada cliente como gente”. E aí mora o problema: o seu nicho inteiro fala exatamente isso. Pra não parecer arrogante, pra não incomodar, você suaviza as bordas, tira o seu tempero, se encolhe um tiquinho — e o que só você tem acaba sumindo no meio de um monte de gente que também jura que acolhe. Repara: não falta valor em você, falta o seu valor aparecer. O que te diferencia existe, forte. Ele só ainda não está na sua comunicação do jeito que já está na sua entrega."
  },
  A: {
    titulo: "Você é das que transformam com profundidade.",
    corpo: "Você já reparou que não precisa levantar a voz pra ser levada a sério? Quando você entra inteira numa sala, numa call, num texto bem pensado, a sua presença fala antes de você abrir a boca. Você é daquelas que fazem quem passa por elas sair diferente de dentro pra fora, sentindo isso no corpo, mesmo sem saber explicar direito o que mudou. Isso é raro, e é seu.",
    luz: "O seu diferencial é a profundidade. Você enxerga as camadas que os outros passam batido, conduz com uma firmeza serena, e transforma de verdade, no fundo e não no verniz. Quem passa por você quer mais que resultado, quer você, porque sente que ali tem maturidade, lastro, alguém que já viveu o que fala. Essa autoridade silenciosa é o tipo de coisa que dinheiro nenhum compra e tempo nenhum apressa.",
    frase: "“Eu transformo de dentro pra fora, e isso leva o tempo que precisa levar.”",
    porque: "De tão exigente com você mesma, você segura o que é seu esperando estar impecável. Enquanto não está “pronta”, você mostra só a versão polida, prudente, cuidadosa — justamente a mesma versão que toda “especialista séria” do seu nicho mostra. Aí dá o nó: a sua potência é a profundidade, mas é exatamente ela que você guarda, com medo de parecer demais ou de errar na frente dos outros. Resultado: a transformação que você entrega não chega em quem precisava dela, porque não aparece antes da venda. O que te diferencia existe. Ele só está esperando uma hora perfeita que, sozinha, nunca chega."
  },
  C: {
    titulo: "Você é das que criam movimento e abrem portas.",
    corpo: "Você é daquelas que não espera convite pra nada. Onde ainda não tem caminho, você abre na marra, e nem percebe que já tem gente andando atrás de você. A sua cabeça não para: nasce ideia enquanto você toma banho, no meio da conversa, três da manhã. Essa energia é contagiante — perto de você, as pessoas se sentem capazes de ousar o que não ousavam sozinhas. Isso é poder, viu?",
    luz: "O que você faz como ninguém é gerar movimento. Você tem coragem de fazer o que os outros acham cedo demais, você provoca, inventa, reposiciona, puxa a fila. Marca que tem você na frente não fica parada, não envelhece, não some. E esse magnetismo não é sorte, é a sua natureza: você acende as coisas e as pessoas ao redor.",
    frase: "“Eu abro caminho onde ainda não tem, e levo gente comigo.”",
    porque: "A sua cabeça ferve e você muda de assunto, de oferta, de direção o tempo todo — hoje é uma coisa, semana que vem é outra. De fora, toda essa riqueza vira barulho: muita energia, muita empolgação, igualzinho a todo mundo que vive animado na internet. Falta o fio que amarra tudo e mostra pelo que você existe de verdade. Aí o que só você tem, que é muita coisa, se perde no excesso antes de virar marca na cabeça das pessoas. O que te diferencia existe, e é potente. Ele só precisa de um eixo pra parar de escorrer pelos dedos."
  }
};

const state = {
  step: "intro",
  lead: { nome: "", whatsapp: "" },
  answers: new Array(MINI_ESPELHO_QUESTIONS.length).fill(null),
  idx: 0,
  forca: null
};

function render(){
  const el = document.getElementById("app");
  if(state.step === "intro") el.innerHTML = renderIntro();
  else if(state.step === "lead") el.innerHTML = renderLead();
  else if(state.step === "pergunta") el.innerHTML = renderPergunta();
  else if(state.step === "resultado") el.innerHTML = renderResultado();
}

function renderIntro(){
  return `
  <div class="card">
    <h1>Por que você soa igual todo mundo do seu nicho?</h1>
    <p>Você sabe o que faz. Mas na hora de se apresentar, parece todo mundo. Em alguns minutos, a gente descobre de onde isso vem — e o que, em você, ninguém consegue copiar. Sem resposta certa, só a verdade de como você já funciona.</p>
    <button onclick="goTo('lead')">Começar</button>
  </div>`;
}

function renderLead(){
  return `
  <div class="card">
    <label>Como você quer ser chamada?</label>
    <input id="campo-nome" value="${state.lead.nome}">
    <label>Número de WhatsApp</label>
    <input id="campo-whatsapp" value="${state.lead.whatsapp}" placeholder="DDD + número">
    <button onclick="salvarLead()">Continuar</button>
  </div>`;
}

function salvarLead(){
  const nome = document.getElementById("campo-nome").value.trim();
  const whatsapp = document.getElementById("campo-whatsapp").value.trim();
  if(!nome || !whatsapp){ alert("Preenche nome e WhatsApp pra continuar."); return; }
  state.lead.nome = nome;
  state.lead.whatsapp = whatsapp;
  goTo("pergunta");
}

function renderPergunta(){
  const q = MINI_ESPELHO_QUESTIONS[state.idx];
  const opcoesHtml = q.options.map((op, i) =>
    `<button class="opcao" onclick="responder(${i})">${op.t}</button>`
  ).join("");
  return `
  <div class="card">
    <p>${state.idx + 1} de ${MINI_ESPELHO_QUESTIONS.length}</p>
    <h2>${q.q}</h2>
    ${opcoesHtml}
  </div>`;
}

function responder(i){
  state.answers[state.idx] = i;
  if(state.idx < MINI_ESPELHO_QUESTIONS.length - 1){
    state.idx++;
    render();
  } else {
    finalizar();
  }
}

async function finalizar(){
  const scores = scoreMiniEspelho(state.answers);
  state.forca = forcaDominante(scores);
  const row = {
    nome: state.lead.nome,
    whatsapp: state.lead.whatsapp,
    pontos_n: scores.N,
    pontos_a: scores.A,
    pontos_c: scores.C,
    forca: FORCA_LABELS[state.forca],
    forca_codigo: state.forca
  };
  try{
    const { error } = await supabaseClient.from("mini_espelho_respostas").insert(row);
    if(error) console.warn("Falha ao salvar no Supabase", error);
  }catch(e){
    console.warn("Falha ao salvar no Supabase", e);
  }
  goTo("resultado");
}

function renderResultado(){
  const r = RESULTADOS[state.forca];
  return `
  <div class="card">
    <h1>${r.titulo}</h1>
    <p>${r.corpo}</p>
    <p><strong>A sua luz:</strong> ${r.luz}</p>
    <blockquote>${r.frase}</blockquote>
    <p><strong>Agora, por que você às vezes soa igual todo mundo:</strong> ${r.porque}</p>
    <hr>
    <h2>Isso foi só a porta. Agora vem a sua Assinatura Magnética.</h2>
    <p>Esse Mini Espelho de Presença te mostrou o seu jeito de marcar presença, e por que às vezes você some no meio de todo mundo. Mas ver de onde vem o problema é só o começo. Falta a parte que resolve.</p>
    <p>A <strong>Assinatura Magnética</strong> é onde a gente revela o que é só seu, inteiro, e te devolve duas coisas na mão: o formato de produto que combina com você, e a comunicação que flui pra você.</p>
    <button onclick="irParaQuizPago()">Quero a minha Assinatura Magnética</button>
  </div>`;
}

function irParaQuizPago(){
  window.location.href = "quiz-pago.html?whatsapp=" + encodeURIComponent(state.lead.whatsapp);
}

function goTo(step){ state.step = step; render(); }

render();
</script>
</body>
</html>
```

- [ ] **Step 2: Testar manualmente no navegador**

```bash
cd "C:/Users/Patricia/projetos/assinatura-magnetica-lamirrer"
npx --yes serve .
```

Abrir `http://localhost:3000/mini-espelho.html` no Chrome (usar o `claude-in-chrome` para navegar e checar o console). Preencher nome/WhatsApp, responder as 6 perguntas, confirmar que a tela de resultado aparece com um dos 3 textos e que o console não mostra erro de rede (`read_console_messages`). Confirmar no Supabase (SQL Editor: `select * from mini_espelho_respostas order by created_at desc limit 1;`) que a linha foi gravada com `forca_codigo` igual à força mostrada na tela.

- [ ] **Step 3: Commit**

```bash
git add mini-espelho.html
git commit -m "feat: pagina do Mini Espelho de Presenca"
git push
```

---

### Task 6: Tabela `quiz_pago_respostas` no Supabase + sincronização com o CRM

**Files:**
- Create: `supabase/02_quiz_pago_respostas.sql`

**Interfaces:**
- Produces: tabela `public.quiz_pago_respostas`. Consumida por `quiz-pago.html` (Task 7).

- [ ] **Step 1: Escrever o SQL**

Criar `supabase/02_quiz_pago_respostas.sql`:

```sql
-- =========================================================================
-- Quiz Assinatura Magnética — tabela + RLS + sincronização com o CRM
-- Rodar isso inteiro no SQL Editor do Supabase (projeto Lamirrer Brand Boutique)
-- =========================================================================

create table if not exists public.quiz_pago_respostas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  whatsapp text not null,
  area_atuacao text not null,
  o_que_faz text not null,
  respostas_arquetipicas jsonb not null,
  nucleo_alma text not null,
  complementares_alma jsonb not null,
  nucleo_persona text not null,
  complementares_persona jsonb not null,
  balde_autoral jsonb not null,
  texto_autoral text,
  balde_ancestral jsonb not null,
  texto_ancestral text,
  balde_afetiva jsonb not null,
  modo_artificial text not null,
  forca_mini_espelho text,
  created_at timestamptz not null default now()
);

alter table public.quiz_pago_respostas enable row level security;

drop policy if exists "quiz_pago_insert_publico" on public.quiz_pago_respostas;
create policy "quiz_pago_insert_publico"
  on public.quiz_pago_respostas
  for insert
  to anon
  with check (true);

-- Sincroniza com o CRM, igual ao padrão já usado pelo MPM oficial
-- (sync_mpm_resposta_para_crm): nunca rebaixa quem já está em
-- "compradora" ou "aluna_ativa".
create or replace function public.sync_quiz_pago_para_crm()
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
    insert into public.pessoas (organization_id, nome, whatsapp, canal_aquisicao)
    values (v_org_id, new.nome, new.whatsapp, 'quiz')
    returning id into v_pessoa_id;
  end if;

  insert into public.jornadas (organization_id, pessoa_id, frente, estagio)
  values (v_org_id, v_pessoa_id, 'consultoria', 'quiz_pago')
  on conflict (pessoa_id, frente) do update
    set estagio = case when jornadas.estagio = 'isca' then excluded.estagio else jornadas.estagio end;

  return new;
end;
$$;

drop trigger if exists on_quiz_pago_resposta_sync_crm on public.quiz_pago_respostas;
create trigger on_quiz_pago_resposta_sync_crm
  after insert on public.quiz_pago_respostas
  for each row execute function public.sync_quiz_pago_para_crm();
```

- [ ] **Step 2: Abrir o arquivo pra Patrícia e guiar o clique no Supabase**

```bash
start "supabase/02_quiz_pago_respostas.sql"
```

Mesmo caminho da Task 4: colar no SQL Editor do Supabase, clicar "Run", confirmar "Success. No rows returned".

- [ ] **Step 3: Commit**

```bash
git add supabase/02_quiz_pago_respostas.sql
git commit -m "feat: tabela do Quiz pago com sync para o CRM"
git push
```

---

### Task 7: Página do Quiz pago (`quiz-pago.html`)

**Files:**
- Create: `quiz-pago.html`

**Interfaces:**
- Consumes: `SOUL_QUESTIONS`, `EXTERNAL_QUESTIONS`, `TEXT_SOUL_INTRO`, `TEXT_EXTERNAL_INTRO`, `scoreOf`, `ranked`, `dominant`, `getComplementares`, `displayName` (globais de `quiz-mpm-engine.js`, carregado via `<script>` de `mpm.lamirrer.com.br`); `GRUPOS_ALMA`, `nucleoAlmaRestrito` (de `quiz-pago-nucleo.js`, Task 3); tabelas `mini_espelho_respostas` (lê `forca_codigo`) e `quiz_pago_respostas` (grava).
- Produces: linha em `quiz_pago_respostas`.

- [ ] **Step 1: Escrever `quiz-pago.html`**

```html
<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Assinatura Magnética — Quiz Completo</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="https://mpm.lamirrer.com.br/quiz-mpm-engine.js"></script>
<script src="quiz-pago-nucleo.js"></script>
<style>
  body{font-family:Georgia,serif;background:#f7f1ec;color:#3a2c22;max-width:640px;margin:0 auto;padding:24px;line-height:1.5;}
  .card{background:#fff;border-radius:12px;padding:28px;box-shadow:0 2px 10px rgba(0,0,0,.08);}
  button{background:#7a3b2e;color:#fff;border:none;border-radius:8px;padding:12px 20px;font-size:1rem;cursor:pointer;margin-top:16px;}
  input,textarea{width:100%;padding:10px;font-size:1rem;margin-top:8px;border:1px solid #ccc;border-radius:6px;font-family:inherit;box-sizing:border-box;}
  .opcao{display:block;width:100%;text-align:left;background:#fff;border:1px solid #d9c9bd;color:#3a2c22;margin-top:10px;}
  .opcao:hover{background:#f0e4da;}
  label{font-weight:bold;display:block;margin-top:16px;}
</style>
</head>
<body>
<div id="app">Carregando…</div>
<script>
const SUPABASE_URL = "https://dofnfgozwqrtsdwclkbk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Ka_Sb_8nsyzmlCjY5ijTDw_hk50lX0T";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const AUTORAL_QUESTIONS = [
  { q: "O que você faz no seu trabalho que, quando você vê gente do seu nicho fazendo “parecido”, sabe que não é igual?", options: [
    { t: "Um jeito de processo/método que eu mesma criei, do meu jeito.", a: "a" },
    { t: "Uma combinação de habilidades que ninguém mais tem junto.", a: "b" },
    { t: "Um formato de entrega que é só meu (como eu estruturo, como eu acompanho).", a: "c" },
    { t: "Um olhar, uma forma de ver o problema, que é diferente de todo mundo.", a: "d" }
  ]},
  { q: "Se alguém tentasse copiar o seu trabalho, o que ficaria impossível de copiar?", options: [
    { t: "A forma como eu conduzo — não dá pra copiar o jeito, só o passo a passo.", a: "a" },
    { t: "A bagagem que eu trago de outras áreas, que ninguém mais soma assim.", a: "b" },
    { t: "O resultado final que eu entrego, que tem a minha marca por dentro.", a: "c" },
    { t: "A forma como eu penso e conecto as coisas, que vem de mim.", a: "d" }
  ]}
];

const ANCESTRAL_QUESTIONS = [
  { q: "De onde vem o que você sabe hoje, na raiz?", options: [
    { t: "De uma vivência pessoal muito específica que mudou o meu olhar pra sempre.", a: "a" },
    { t: "De uma trajetória longa — anos de prática que me deram propriedade.", a: "b" },
    { t: "De uma herança — família, cultura, comunidade — que eu carrego e traduzo no meu trabalho.", a: "c" },
    { t: "De uma dor ou desafio que eu atravessei e virei em método.", a: "d" }
  ]},
  { q: "Quando você fala do que faz, o que te dá mais segurança pra defender o seu preço?", options: [
    { t: "Eu vivi isso na pele, sei exatamente a dor de quem me procura.", a: "a" },
    { t: "Eu já fiz isso tantas vezes que domino cada detalhe.", a: "b" },
    { t: "Eu trago um legado que vem de antes de mim.", a: "c" },
    { t: "Eu já atravessei o que a minha cliente está atravessando agora.", a: "d" }
  ]}
];

const AFETIVA_QUESTIONS = [
  { q: "Quando alguém sai de um contato com você (uma call, um atendimento, um conteúdo seu), o que ela sente no corpo?", options: [
    { t: "Acolhida e segura.", a: "a" },
    { t: "Impactada, emocionada, tocada de verdade.", a: "b" },
    { t: "Estimulada, com energia, com vontade de agir.", a: "c" },
    { t: "Clara, leve, em paz.", a: "d" }
  ]},
  { q: "Qual dessas palavras mais te representa quando você está falando do que ama, no seu auge?", options: [
    { t: "Calorosa.", a: "a" }, { t: "Intensa.", a: "b" }, { t: "Vibrante.", a: "c" }, { t: "Serena.", a: "d" }
  ]},
  { q: "Se a sua presença fosse um ambiente, qual seria?", options: [
    { t: "Uma sala de estar aconchegante, onde todo mundo se sente em casa.", a: "a" },
    { t: "Um palco, onde a emoção toma conta de quem assiste.", a: "b" },
    { t: "Uma oficina cheia de movimento, coisas acontecendo.", a: "c" },
    { t: "Um jardim quieto, onde dá pra respirar.", a: "d" }
  ]}
];

const ARTIFICIAL_QUESTIONS = [
  { q: "Depois do resultado, no que você quer ajuda pra aplicar isso no seu negócio agora?", options: [
    { t: "Criar ou organizar um produto/oferta.", a: "produto" },
    { t: "Melhorar minha comunicação (textos, bio, roteiros).", a: "comunicacao" },
    { t: "Pensar estratégia (preço, funil, posicionamento).", a: "estrategia" },
    { t: "Um pouco de tudo — ainda não sei por onde começar.", a: "geral" }
  ]}
];

const state = {
  step: "camada0",
  camada0: { nome: "", whatsapp: new URLSearchParams(location.search).get("whatsapp") || "", area: "", oQueFaz: "" },
  forcaMiniEspelho: null,
  soulAnswers: new Array(SOUL_QUESTIONS.length).fill(null),
  externalAnswers: new Array(EXTERNAL_QUESTIONS.length).fill(null),
  autoralAnswers: new Array(AUTORAL_QUESTIONS.length).fill(null),
  autoralTexto: "",
  ancestralAnswers: new Array(ANCESTRAL_QUESTIONS.length).fill(null),
  ancestralTexto: "",
  afetivaAnswers: new Array(AFETIVA_QUESTIONS.length).fill(null),
  artificialAnswer: null,
  soulIdx: 0,
  externalIdx: 0,
  autoralIdx: 0,
  ancestralIdx: 0,
  afetivaIdx: 0
};

function render(){
  const el = document.getElementById("app");
  const passos = {
    camada0: renderCamada0,
    soulIntro: renderSoulIntro,
    soul: renderSoul,
    externalIntro: renderExternalIntro,
    external: renderExternal,
    autoral: renderAutoral,
    ancestral: renderAncestral,
    afetiva: renderAfetiva,
    artificial: renderArtificial,
    processando: renderProcessando,
    concluido: renderConcluido
  };
  el.innerHTML = passos[state.step]();
}

function renderCamada0(){
  return `
  <div class="card">
    <h1>Antes de começar</h1>
    <label>Como você quer ser chamada?</label>
    <input id="c0-nome" value="${state.camada0.nome}">
    <label>Número de WhatsApp</label>
    <input id="c0-whatsapp" value="${state.camada0.whatsapp}">
    <label>Em que área você atua?</label>
    <input id="c0-area" value="${state.camada0.area}" placeholder="ex: nutrição, advocacia, estética...">
    <label>O que você faz, especificamente, dentro dessa área? O que você entrega pra quem te procura?</label>
    <textarea id="c0-oquefaz" rows="3">${state.camada0.oQueFaz}</textarea>
    <button onclick="salvarCamada0()">Continuar</button>
  </div>`;
}

async function salvarCamada0(){
  const nome = document.getElementById("c0-nome").value.trim();
  const whatsapp = document.getElementById("c0-whatsapp").value.trim();
  const area = document.getElementById("c0-area").value.trim();
  const oQueFaz = document.getElementById("c0-oquefaz").value.trim();
  if(!nome || !whatsapp || !area || !oQueFaz){ alert("Preenche todos os campos pra continuar."); return; }
  state.camada0 = { nome, whatsapp, area, oQueFaz };

  const { data } = await supabaseClient
    .from("mini_espelho_respostas")
    .select("forca_codigo")
    .eq("whatsapp", whatsapp)
    .order("created_at", { ascending: false })
    .limit(1);
  state.forcaMiniEspelho = (data && data[0]) ? data[0].forca_codigo : null;

  state.step = "soulIntro";
  render();
}

function renderSoulIntro(){
  return `<div class="card"><p>${TEXT_SOUL_INTRO.kicker}</p><h1>${TEXT_SOUL_INTRO.title}</h1>${TEXT_SOUL_INTRO.body}<button onclick="irPara('soul')">Continuar</button></div>`;
}
function renderExternalIntro(){
  return `<div class="card"><p>${TEXT_EXTERNAL_INTRO.kicker}</p><h1>${TEXT_EXTERNAL_INTRO.title}</h1>${TEXT_EXTERNAL_INTRO.body}<button onclick="irPara('external')">Continuar</button></div>`;
}
function irPara(passo){ state.step = passo; render(); }

function renderOpcoes(lista, idx, aoResponder){
  const q = lista[idx];
  return `<p>${idx+1} de ${lista.length}</p><h2>${q.q}</h2>` +
    q.options.map((op,i) => `<button class="opcao" onclick="${aoResponder}(${i})">${op.t}</button>`).join("");
}

function renderSoul(){ return `<div class="card">${renderOpcoes(SOUL_QUESTIONS, state.soulIdx, "responderSoul")}</div>`; }
function responderSoul(i){
  state.soulAnswers[state.soulIdx] = i;
  if(state.soulIdx < SOUL_QUESTIONS.length - 1){ state.soulIdx++; render(); }
  else { state.step = "externalIntro"; render(); }
}

function renderExternal(){ return `<div class="card">${renderOpcoes(EXTERNAL_QUESTIONS, state.externalIdx, "responderExternal")}</div>`; }
function responderExternal(i){
  state.externalAnswers[state.externalIdx] = i;
  if(state.externalIdx < EXTERNAL_QUESTIONS.length - 1){ state.externalIdx++; render(); }
  else { state.step = "autoral"; render(); }
}

function renderAutoral(){
  if(state.autoralIdx < AUTORAL_QUESTIONS.length){
    return `<div class="card">${renderOpcoes(AUTORAL_QUESTIONS, state.autoralIdx, "responderAutoral")}</div>`;
  }
  return `<div class="card">
    <h2>Em uma frase, o que é “só seu” no seu trabalho?</h2>
    <textarea id="autoral-texto" rows="2">${state.autoralTexto}</textarea>
    <button onclick="salvarAutoralTexto()">Continuar</button>
  </div>`;
}
function responderAutoral(i){ state.autoralAnswers[state.autoralIdx] = i; state.autoralIdx++; render(); }
function salvarAutoralTexto(){
  state.autoralTexto = document.getElementById("autoral-texto").value.trim();
  state.step = "ancestral";
  render();
}

function renderAncestral(){
  if(state.ancestralIdx < ANCESTRAL_QUESTIONS.length){
    return `<div class="card">${renderOpcoes(ANCESTRAL_QUESTIONS, state.ancestralIdx, "responderAncestral")}</div>`;
  }
  return `<div class="card">
    <h2>Em uma frase, qual é a origem (vivência, trajetória, herança ou travessia) que te trouxe até aqui?</h2>
    <textarea id="ancestral-texto" rows="2">${state.ancestralTexto}</textarea>
    <button onclick="salvarAncestralTexto()">Continuar</button>
  </div>`;
}
function responderAncestral(i){ state.ancestralAnswers[state.ancestralIdx] = i; state.ancestralIdx++; render(); }
function salvarAncestralTexto(){
  state.ancestralTexto = document.getElementById("ancestral-texto").value.trim();
  state.step = "afetiva";
  render();
}

function renderAfetiva(){ return `<div class="card">${renderOpcoes(AFETIVA_QUESTIONS, state.afetivaIdx, "responderAfetiva")}</div>`; }
function responderAfetiva(i){
  state.afetivaAnswers[state.afetivaIdx] = i;
  if(state.afetivaIdx < AFETIVA_QUESTIONS.length - 1){ state.afetivaIdx++; render(); }
  else { state.step = "artificial"; render(); }
}

function renderArtificial(){ return `<div class="card">${renderOpcoes(ARTIFICIAL_QUESTIONS, 0, "responderArtificial")}</div>`; }
function responderArtificial(i){
  state.artificialAnswer = ARTIFICIAL_QUESTIONS[0].options[i].a;
  state.step = "processando";
  render();
  finalizar();
}

function renderProcessando(){ return `<div class="card"><h2>Lendo sua essência…</h2><p>Só um instante enquanto cruzamos suas respostas.</p></div>`; }
function renderConcluido(){ return `<div class="card"><h1>Pronto, ${state.camada0.nome}.</h1><p>Suas respostas foram registradas. O seu resultado completo chega em breve.</p></div>`; }

function baldes(lista, respostas){
  return respostas.map((escolha, i) => escolha === null ? null : lista[i].options[escolha].a);
}

async function finalizar(){
  const soulScores = scoreOf(state.soulAnswers, SOUL_QUESTIONS);
  const externalScores = scoreOf(state.externalAnswers, EXTERNAL_QUESTIONS);

  let almaNucleo, almaComplementares;
  if(state.forcaMiniEspelho){
    const restrito = nucleoAlmaRestrito(soulScores, state.forcaMiniEspelho);
    almaNucleo = restrito.nucleo;
    almaComplementares = restrito.complementares;
  } else {
    almaNucleo = dominant(soulScores);
    almaComplementares = getComplementares(soulScores, almaNucleo).map(([a]) => a);
  }

  const externalNucleo = dominant(externalScores);
  const externalComplementares = getComplementares(externalScores, externalNucleo).map(([a]) => displayName(a));

  const row = {
    nome: state.camada0.nome,
    whatsapp: state.camada0.whatsapp,
    area_atuacao: state.camada0.area,
    o_que_faz: state.camada0.oQueFaz,
    respostas_arquetipicas: { soul: state.soulAnswers, external: state.externalAnswers },
    nucleo_alma: almaNucleo,
    complementares_alma: almaComplementares,
    nucleo_persona: displayName(externalNucleo),
    complementares_persona: externalComplementares,
    balde_autoral: baldes(AUTORAL_QUESTIONS, state.autoralAnswers),
    texto_autoral: state.autoralTexto,
    balde_ancestral: baldes(ANCESTRAL_QUESTIONS, state.ancestralAnswers),
    texto_ancestral: state.ancestralTexto,
    balde_afetiva: baldes(AFETIVA_QUESTIONS, state.afetivaAnswers),
    modo_artificial: state.artificialAnswer,
    forca_mini_espelho: state.forcaMiniEspelho
  };

  try{
    const { error } = await supabaseClient.from("quiz_pago_respostas").insert(row);
    if(error) console.warn("Falha ao salvar no Supabase", error);
  }catch(e){
    console.warn("Falha ao salvar no Supabase", e);
  }

  state.step = "concluido";
  render();
}

render();
</script>
</body>
</html>
```

- [ ] **Step 2: Testar manualmente no navegador — duas vezes**

Com o `npx serve .` da Task 5 ainda de pé (ou reiniciado), usar o `claude-in-chrome`:

1. **Caminho com força travada:** abrir `http://localhost:3000/mini-espelho.html`, completar o quiz grátis até a tela de resultado, clicar em "Quero a minha Assinatura Magnética" (isso leva pra `quiz-pago.html?whatsapp=...` com o mesmo WhatsApp). Completar o quiz pago. No Supabase, rodar `select nucleo_alma, forca_mini_espelho from quiz_pago_respostas order by created_at desc limit 1;` e confirmar que `nucleo_alma` é um dos arquétipos do grupo de `forca_mini_espelho` (usar o mapa de `GRUPOS_ALMA`).
2. **Caminho sem força travada:** abrir `http://localhost:3000/quiz-pago.html` direto, com um WhatsApp novo que nunca passou pelo Mini Espelho. Completar o quiz. Confirmar que `forca_mini_espelho` fica `null` e que `nucleo_alma` ainda assim tem um valor válido (calculado livre, sem erro no console).

Checar o console (`read_console_messages`) nos dois casos: sem erros de `nucleoAlmaRestrito` nem de rede.

- [ ] **Step 3: Commit**

```bash
git add quiz-pago.html
git commit -m "feat: pagina do Quiz Assinatura Magnetica"
git push
```

---

### Task 8: Verificação de ponta a ponta e publicação

**Files:** nenhum arquivo novo — só verificação.

- [ ] **Step 1: Confirmar o GitHub Pages publicado**

```bash
gh api repos/PatriciaAlexandrina/assinatura-magnetica-lamirrer/pages --jq .html_url
```

Abrir a URL retornada + `mini-espelho.html` no `claude-in-chrome` (ex.: `https://patriciaalexandrina.github.io/assinatura-magnetica-lamirrer/mini-espelho.html`) e repetir o fluxo completo (Mini Espelho → Quiz pago) direto em produção, não só localhost.

- [ ] **Step 2: Confirmar a sincronização com o CRM**

No SQL Editor do Supabase:

```sql
select p.nome, p.whatsapp, j.frente, j.estagio
from public.pessoas p
join public.jornadas j on j.pessoa_id = p.id
where p.whatsapp = '<o whatsapp usado no teste>';
```

Expected: uma linha com `estagio = 'quiz_pago'` (o teste de ponta a ponta sempre termina no quiz pago, que é o estágio mais avançado dos dois).

- [ ] **Step 3: Rodar a suíte de testes completa uma última vez**

```bash
cd "C:/Users/Patricia/projetos/assinatura-magnetica-lamirrer"
node --test tests/
```

Expected: todos os testes PASS (11 no total: 5 do Mini Espelho + 6 do núcleo de Alma).

- [ ] **Step 4: Avisar a Patrícia**

Resumo pra ela: as duas páginas estão no ar nas URLs de produção, os testes automáticos passam, e os dados já aparecem no CRM. Deixar claro o que ainda falta (fora do escopo desta etapa): domínio próprio, resultado de 14 seções por IA, agente Artificial, página de venda/checkout, e o ajuste em `mpm-aluna.html` para pular as 20 perguntas de quem já comprou a Assinatura Magnética (desenhado no spec, não implementado agora).
