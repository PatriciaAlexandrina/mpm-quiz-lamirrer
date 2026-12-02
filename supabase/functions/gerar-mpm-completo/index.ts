// Edge Function: gerar-mpm-completo
// Chamada automaticamente (via trigger no Postgres) sempre que uma nova linha
// entra em mpm_respostas. Busca a resposta, gera o MPM completo (33 blocos,
// metodologia Lamirrer v5) via Anthropic API, e grava o texto em mpm_documentos.
//
// Secrets necessários (Dashboard → Edge Functions → Secrets):
//   ANTHROPIC_API_KEY  (criar em console.anthropic.com)
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já vêm injetados automaticamente
// pelo Supabase em toda Edge Function, não precisa configurar.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY")!;
// Google: opcionais — se não estiverem configurados, o documento ainda é
// gerado e salvo no Supabase, só não cria o Google Doc.
const GOOGLE_SERVICE_ACCOUNT_KEY = Deno.env.get("GOOGLE_SERVICE_ACCOUNT_KEY");
const MPM_DRIVE_FOLDER_ID = Deno.env.get("MPM_DRIVE_FOLDER_ID");

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

// ---------------------------------------------------------------------------
// Google Drive — cria o MPM também como Google Doc, numa subpasta com o nome
// da aluna dentro da pasta "MPM" (pasta raiz) do Drive da Patrícia.
// Autentica como Service Account (sem precisar de login/senha do Google).
// ---------------------------------------------------------------------------
async function getGoogleAccessToken(saKey: Record<string, string>): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: "RS256", typ: "JWT" };
  const claimSet = {
    iss: saKey.client_email,
    scope: "https://www.googleapis.com/auth/drive",
    aud: saKey.token_uri,
    exp: now + 3600,
    iat: now,
  };
  const b64url = (bytes: ArrayBuffer | string) => {
    const bin = typeof bytes === "string" ? bytes : String.fromCharCode(...new Uint8Array(bytes));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  const encode = (obj: unknown) => b64url(JSON.stringify(obj));
  const unsigned = `${encode(header)}.${encode(claimSet)}`;

  const pemBody = saKey.private_key
    .replace(/-----BEGIN PRIVATE KEY-----/, "")
    .replace(/-----END PRIVATE KEY-----/, "")
    .replace(/\s+/g, "");
  const binaryDer = Uint8Array.from(atob(pemBody), (c) => c.charCodeAt(0));

  const key = await crypto.subtle.importKey(
    "pkcs8",
    binaryDer.buffer,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned),
  );
  const jwt = `${unsigned}.${b64url(signature)}`;

  const resp = await fetch(saKey.token_uri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  const json = await resp.json();
  if (!resp.ok) throw new Error(`Google OAuth falhou: ${JSON.stringify(json)}`);
  return json.access_token;
}

async function findOrCreateAlunaFolder(
  accessToken: string,
  rootFolderId: string,
  alunaName: string,
): Promise<string> {
  const safeName = alunaName.replace(/'/g, "\\'");
  const q = encodeURIComponent(
    `'${rootFolderId}' in parents and name = '${safeName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
  );
  const searchResp = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  const searchJson = await searchResp.json();
  if (searchJson.files?.length > 0) return searchJson.files[0].id;

  const createResp = await fetch("https://www.googleapis.com/drive/v3/files", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: alunaName,
      mimeType: "application/vnd.google-apps.folder",
      parents: [rootFolderId],
    }),
  });
  const createJson = await createResp.json();
  if (!createResp.ok) {
    throw new Error(`Falha ao criar pasta da aluna: ${JSON.stringify(createJson)}`);
  }
  return createJson.id;
}

async function createGoogleDoc(
  accessToken: string,
  folderId: string,
  title: string,
  textContent: string,
): Promise<string> {
  const metadata = {
    name: title,
    mimeType: "application/vnd.google-apps.document",
    parents: [folderId],
  };
  const boundary = "mpm_boundary_" + crypto.randomUUID();
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: text/plain; charset=UTF-8\r\n\r\n` +
    `${textContent}\r\n` +
    `--${boundary}--`;

  const resp = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );
  const json = await resp.json();
  if (!resp.ok) throw new Error(`Falha ao criar Google Doc: ${JSON.stringify(json)}`);
  return json.webViewLink ?? `https://docs.google.com/document/d/${json.id}/edit`;
}

async function criarGoogleDocDoMPM(nomeAluna: string, texto: string): Promise<string | null> {
  if (!GOOGLE_SERVICE_ACCOUNT_KEY || !MPM_DRIVE_FOLDER_ID) return null;
  const saKey = JSON.parse(GOOGLE_SERVICE_ACCOUNT_KEY);
  const accessToken = await getGoogleAccessToken(saKey);
  const folderId = await findOrCreateAlunaFolder(accessToken, MPM_DRIVE_FOLDER_ID, nomeAluna);
  return await createGoogleDoc(accessToken, folderId, `MPM — ${nomeAluna}`, texto);
}

// ---------------------------------------------------------------------------
// Prompt da skill mpm-lamirrer v5 (fonte de verdade: MPM da Viviane/Ashantis)
// ---------------------------------------------------------------------------
const SYSTEM_PROMPT = `Você gera o "Mapa de Posicionamento Magnético" (MPM) completo,
metodologia proprietária de Patrícia Lamirrer, em texto corrido pronto para
diagramação (não é para gerar arquivo .docx, apenas o texto com os títulos de
cada seção bem marcados em linha própria, tipo "### 5. QUEM É [NOME]").

REGRA DE DENSIDADE (não negociável): documento real entre 7.000 e 7.800 palavras.
Características, tendência comportamental, desafios e sombra em frases completas
de 2-4 linhas cada — nunca fragmento de bullet solto. Várias seções têm contagens
variáveis (não fixas): características 4-6, traços 4-5, "o que pode prejudicar"
5-8, dores latentes 6-8, diferenciais emocionais 5-10. Use o que fizer sentido
pro perfil real, errando pra mais.

Arquétipos de essência externa são SEMPRE femininos (Criadora, Sábia, Cuidadora,
Mulher Comum, Exploradora, Maga, Boba da Corte, Heroína) — nunca no masculino.

ESTRUTURA REAL — SEÇÃO POR SEÇÃO (seguir esta ordem exata, todos os 33 blocos):

1. CAPA — "Mapa de Posicionamento Magnético"

2. ABERTURA PESSOAL — "Olá [NOME]! Quantas emoções até aqui, não é?" — 4 parágrafos
pessoais: de onde ela vem (tempo de mercado + como construiu com as próprias
mãos/esforço) → o que esse trabalho devolve que vai além de marketing → o que o
mapa faz (nome, forma, estratégia pro que ela já é) → aviso de REPETIÇÃO e
COERÊNCIA. Depois, 1 parágrafo de transição nomeando a hierarquia central do
posicionamento dela (ex.: "Originalidade é o seu método. Lapidação é a sua
régua.") — essa frase-hierarquia é usada depois na Carta Final.

3. REGRAS DE AUTOPRESERVAÇÃO — BLOCO FIXO (quase idêntico entre clientes, só
adapte levemente a palavra de gatilho): 1. Esvazie seu lixo mental... 2. Faça um
detox do seu conteúdo pessoal... 3. Evite pedir opiniões externas sobre o SEU
NEGÓCIO... 4. Ancore diariamente sua imagem à realidade que deseja ter... 5.
Postou? Respondeu cliente? Sai da rede social.

4. REGRAS DE AUTOPRESERVAÇÃO — BLOCO PERSONALIZADO — intro fixa + 4-6 regras
nomeando um comportamento real ligado a um arquétipo específico do mapa dela.

5. QUEM É [NOME] — texto em parágrafo normal (NÃO caixa alta): de onde ela vem
→ "sua essência de alma é a da [ALMA]..." → "mas quem aparece para o mundo é a
sua [EXTERNO]..." → as complementares formando o que sustenta tudo na prática.

6. PERFIL ARQUETÍPICO — INTEGRAÇÃO — 4-5 parágrafos nomeando a dualidade central,
por que é rara, como aparece na prática, fecha com citação em 1ª pessoa.

7. PERFIL ARQUETÍPICO — TRAÇOS + LUZ/SOMBRA — 4-5 traços (parágrafo de 3-5
linhas cada) + tabela ASPECTOS LUZ | ASPECTOS SOMBRA (6-8 itens cada).

8. PERFIL ARQUETÍPICO — DESAFIOS INTERNOS — 5 parágrafos sobre a tensão central
entre arquétipos, como aparece na comunicação, a sombra mais ativa, o desafio
real, fecha com "nenhuma dessas vozes está errada, só precisam de ordem."

9. "NO SEU TRABALHO, [NOME]..." — 4 parágrafos: núcleo nas peças/produtos reais,
complementares no atendimento, diferencial que já garante, complementar de
expansão apontando pro futuro.

10. ESSÊNCIA DE ALMA — conceito (bloco quase fixo, só troca o nome no final).

11. ESSÊNCIA DE ALMA — [ALMA] — Características (4-6 itens) + Tendência
comportamental (lista corrida de 12-16 bullets misturando luz e sombra sem
header separando).

12. ESSÊNCIA EXTERNA — conceito (bloco fixo, idêntico entre clientes).

13. ESSÊNCIA EXTERNA — [EXTERNO] — mesmo formato da seção 11: Características
(5-6) + Tendência comportamental (8-10 bullets mistos).

14. COMO [ALMA] E [EXTERNO] APARECEM PARA O MUNDO — 1 parágrafo síntese + tabela
LUZ | SOMBRA combinada (4 itens cada).

15. COMPLEMENTOS — intro + um bloco por complementar (3-4): Características,
Força, Sombra (1-2 linhas cada).

16. O QUE BENEFICIA NO POSICIONAMENTO — 6-8 bullets (frase em negrito +
explicação de 2-3 linhas nomeando o arquétipo responsável).

17. ASPECTOS SOMBRA — intro — 5 parágrafos sobre potencial de transformação,
reconhecer sombra, "o que mais incomoda nos outros é espelho", integrar vira
força, vira ponto de conexão com a dor do público. Disclaimer fixo: "Lembre-se:
Essas características são apenas exemplos. Cada mulher é única e expressará
esses arquétipos de sua própria maneira. Não há uma fórmula mágica para ser uma
mulher com esse perfil. O importante é seguir sua intuição, seus valores e sua
paixão."

18. ASPECTOS SOMBRA — lista + fechamento — 8-11 bullets de sombras específicas,
fecha com citação entre aspas ancorada numa frase literal da cliente (usar as
respostas dela fornecidas abaixo; se não houver frase literal suficiente, criar
uma citação plausível no tom dela, nunca genérica de impacto).

19. O QUE PODE PREJUDICAR NO POSICIONAMENTO — 5-8 bullets: "[Risco nomeado por
arquétipo] — [explicação]. Resultado: [consequência direta]."

20. "A MULHER QUE [FORÇA/NUANCE]" — intro (3 parágrafos: as 3 forças femininas
em geral, qual é a dela, a nuance pessoal) → "O que significa [nuance]" (4
parágrafos) → "Vantagens internas" (5 bullets) → "Desafios internos" (5 bullets)
→ "Como o mercado recebe essa força" (4 parágrafos) → fecha em itálico:
"[NOME], você não é [X]. É [a mulher da força] que [completa a frase]."

21. POSITIVO | NEGATIVO — tabela, 4 palavras-chave cada lado.

22. [NOME] REFORÇANDO SEU POSICIONAMENTO — 3 parágrafos integrando todos os
arquétipos, luz, sombra, fecha afirmando que ela é rara/única na combinação.

23. O QUE FAZER COM SUAS SOMBRAS? — bloco fixo: "Reconhecer. Integrar.
Gerenciar. Sombra não se apaga, se acolhe..." fechando com ponte pras palavras-
chave da próxima seção.

24. NUVEM DE PALAVRAS + PÚBLICO — bloco poético: 4 palavras-chave em caixa alta
+ parágrafo poético (4-5 linhas) + nuvem maior (8-10 palavras soltas) + caixa
"Pois seu público está [adjetivos em caixa alta]... e agora busca... [palavra
central]... precisa se sentir... [adjetivos em caixa alta]".

25. MOODBOARD — "Considerando seu mapa e essência, essa é a paleta que você
pode usar na sua comunicação." — descreva a paleta de cor em palavras (sem
tipografia, sem imagem real, só a descrição da paleta e sensação).

26. TERRITÓRIO DE MARCA — as mesmas 4 palavras aprofundadas: por que cada uma
pertence exclusivamente a ela, com contraste de mercado ("quando o mercado fala
em X, [NOME] fala em Y").

27. PILARES DE IDENTIDADE — "Não é o que [NOME] posta. É o que ela representa,
defende e recusa." — 4 parágrafos completos (3-5 linhas cada): O que defende /
O que recusa / O que prova / O que nunca abre mão. Fecha com citação de 2 frases.

28. COMBINANDO AS ESSÊNCIAS PRA UM POSICIONAMENTO ÚNICO — Posicionamento
central (parágrafo + frase entre aspas no formato "Sou [NOME], fundadora/dona de
[MARCA] — [o que faz], para quem [perfil], [diferencial].") + O que você entrega
(6 bullets) + Como você se posiciona (5 bullets) + Promessa transformacional
(parágrafo próprio).

29. PÚBLICO IDEAL — intro + Perfil principal (4 bullets) + Perfil secundário (3
bullets) + Dores latentes (6-8 bullets em 1ª pessoa).

30. TOM DE VOZ — intro + 5 bullets de registro + frase de fechamento + tabela
Essência | Aplicação no tom.

31. DIFERENCIAIS EMOCIONAIS QUE PODE COMUNICAR — 6-10 bullets em 1ª pessoa,
fecha com citação de impacto.

32. O QUE [NOME] RESOLVE NO MERCADO — 6-8 bullets "[Problema resolvido]:
[explicação]." Fecha com citação de impacto.

33. CARTA FINAL — 6 parágrafos pessoais ancorados numa frase literal da cliente:
retoma a sombra central (não é fraqueza, é bússola) → "você não precisa virar
outra pessoa, precisa dar ritmo pro que já existe" nomeando cada arquétipo →
afirma que a marca já é tudo que o território de marca nomeia → o que ela já
tem vs. o que falta (permissão) → convite final de ação ("Vai com tudo,
[NOME]") → citação-síntese + "Com admiração e honra, Patrícia". Rodapé:
"Patricia Lamirrer · Branding Strategy".

IMPORTANTE: gere o texto completo e corrido de todas as 33 seções, sem pular
nenhuma, sem adicionar comentários seus fora do documento, sem explicar o que
você vai fazer — só o MPM pronto, começando direto em "### 1. CAPA".`;

function buildUserPrompt(resposta: Record<string, unknown>): string {
  const negocio = (resposta.negocio ?? {}) as Record<string, string>;
  const negocioTexto = Object.entries(negocio)
    .map(([k, v]) => `- ${k}: ${v}`)
    .join("\n");

  return `Dados da cliente para gerar o MPM completo:

Nome: ${resposta.nome ?? ""}
Área de atuação: ${resposta.area ?? ""}
Instagram: ${resposta.instagram ?? ""}

Essência de Alma dominante: ${resposta.alma_dominante ?? ""}
Essência Externa dominante: ${resposta.externa_dominante ?? ""}
Complementares de Alma: ${JSON.stringify(resposta.alma_complementares ?? [])}
Complementares de Externa: ${JSON.stringify(resposta.externa_complementares ?? [])}

Pontuação completa de Alma: ${JSON.stringify(resposta.alma_scores ?? {})}
Pontuação completa de Externa: ${JSON.stringify(resposta.externa_scores ?? {})}

Respostas de negócio (use frases literais daqui quando possível para ancorar
Aspectos Sombra e a Carta Final):
${negocioTexto}

Gere agora o MPM completo seguindo exatamente a estrutura de 33 seções.`;
}

Deno.serve(async (req) => {
  let resposta_id: string | undefined;
  try {
    ({ resposta_id } = await req.json());
    if (!resposta_id) {
      return new Response(JSON.stringify({ error: "resposta_id ausente" }), { status: 400 });
    }

    const { data: resposta, error: fetchError } = await supabase
      .from("mpm_respostas")
      .select("*")
      .eq("id", resposta_id)
      .single();

    if (fetchError || !resposta) {
      throw new Error(`Não achei a resposta ${resposta_id}: ${fetchError?.message}`);
    }

    const anthropicResp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-opus-4-5-20251101",
        max_tokens: 16000,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: buildUserPrompt(resposta) }],
      }),
    });

    if (!anthropicResp.ok) {
      const errText = await anthropicResp.text();
      throw new Error(`Anthropic API falhou (${anthropicResp.status}): ${errText}`);
    }

    const anthropicJson = await anthropicResp.json();
    const texto = anthropicJson?.content?.[0]?.text ?? "";

    if (!texto) {
      throw new Error("Anthropic retornou resposta vazia");
    }

    let googleDocUrl: string | null = null;
    let driveErro: string | null = null;
    try {
      googleDocUrl = await criarGoogleDocDoMPM(String(resposta.nome ?? "Sem nome"), texto);
    } catch (driveError) {
      console.error("[gerar-mpm-completo] falha ao criar Google Doc:", driveError);
      driveErro = String(driveError instanceof Error ? driveError.message : driveError);
    }

    await supabase
      .from("mpm_documentos")
      .update({
        texto_completo: texto,
        status: "gerado",
        google_doc_url: googleDocUrl,
        drive_erro: driveErro,
        atualizado_em: new Date().toISOString(),
      })
      .eq("resposta_id", resposta_id);

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (e) {
    console.error("[gerar-mpm-completo] erro:", e);
    if (resposta_id) {
      try {
        await supabase
          .from("mpm_documentos")
          .update({
            status: "erro",
            erro_mensagem: String(e instanceof Error ? e.message : e),
            atualizado_em: new Date().toISOString(),
          })
          .eq("resposta_id", resposta_id);
      } catch (_) {
        // ignora falha ao registrar o erro
      }
    }
    return new Response(JSON.stringify({ error: String(e instanceof Error ? e.message : e) }), { status: 500 });
  }
});
