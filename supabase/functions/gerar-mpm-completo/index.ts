// Edge Function: gerar-mpm-completo
// Chamada automaticamente (via trigger no Postgres) sempre que uma nova linha
// entra em mpm_respostas. Busca a resposta e gera um RESUMO CURTO de
// preparação (não o MPM completo de 33 blocos — isso estourava o limite de
// CPU/memória da Edge Function no plano Free) via Anthropic API, gravando o
// texto em mpm_documentos. A Patrícia usa esse resumo depois pra rodar a
// skill mpm-lamirrer manualmente e escrever o MPM completo com profundidade.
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
  const safeName = alunaName.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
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
// NOTA (02/12): a geração automática do MPM COMPLETO (33 blocos, 7-8 mil
// palavras) foi pausada — estourava o limite de CPU/memória da Edge Function
// no plano Free do Supabase. Em vez disso, esta função gera um RESUMO curto
// de preparação, rápido e leve, que a Patrícia usa depois pra rodar a skill
// `mpm-lamirrer` manualmente e escrever o MPM completo com mais profundidade.
const SYSTEM_PROMPT = `Você prepara o material bruto para o "Mapa de
Posicionamento Magnético" (MPM) completo, metodologia proprietária de
Patrícia Lamirrer. Isto NÃO é o documento final — é um resumo curto que a
Patrícia vai usar depois, manualmente, como ponto de partida pra escrever o
MPM completo de 33 blocos com a skill mpm-lamirrer.

Arquétipos de essência externa são SEMPRE femininos (Criadora, Sábia, Cuidadora,
Mulher Comum, Exploradora, Maga, Boba da Corte, Heroína) — nunca no masculino.

Gere em texto corrido, entre 400 e 600 palavras, com exatamente estas 5 seções
(título em linha própria, tipo "### NÚCLEO"):

### NÚCLEO
1 parágrafo nomeando a dupla (Alma dominante + Externa dominante) e a tensão
ou combinação central entre elas — o que essa dupla específica tem de raro.

### COMPLEMENTARES
Liste as complementares (2º/3º lugar de cada camada) e, em 1 linha cada, o que
cada uma tempera no núcleo (nunca compete com ele).

### FRASE-HIERARQUIA
Sugira 1 frase curta no formato "[Conceito A] é o método. [Conceito B] é a
régua." (ou equivalente) que capture a essência dela — será usada depois na
abertura e na carta final do MPM completo.

### GANCHOS DE ANCORAGEM
2-3 frases ou ideias, baseadas nas respostas de negócio dela (use frases
literais ou próximas do que ela escreveu, quando houver), que podem ancorar os
Aspectos Sombra e a Carta Final quando o MPM completo for escrito.

### ALERTA DE SOMBRA CENTRAL
1 parágrafo curto nomeando a tensão/sombra mais provável entre os arquétipos
dela — o que mais precisa de atenção na sessão ao vivo.

IMPORTANTE: só as 5 seções acima, sem comentários fora delas, sem gerar o
documento completo — isso é só o rascunho de preparação.`;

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

Gere agora o resumo de preparação seguindo exatamente as 5 seções indicadas.`;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  let resposta_id: string | undefined;
  // só marca "erro" num documento que esta chamada realmente reservou
  let reservado = false;
  try {
    ({ resposta_id } = await req.json());
    if (!resposta_id || !UUID_RE.test(String(resposta_id))) {
      return new Response(JSON.stringify({ error: "resposta_id ausente ou inválido" }), { status: 400 });
    }

    // Proteção contra abuso (13/12): a função é chamável com a chave pública,
    // então só trabalha se conseguir RESERVAR um documento ainda "pendente",
    // criado nos últimos 15 min pelo gatilho do insert. Chamada repetida, ou
    // com id inventado/antigo, não gera nada e não gasta crédito da IA.
    const limite = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { data: reserva, error: reservaError } = await supabase
      .from("mpm_documentos")
      .update({ status: "gerando", atualizado_em: new Date().toISOString() })
      .eq("resposta_id", resposta_id)
      .eq("status", "pendente")
      .gte("criado_em", limite)
      .select("id");
    if (reservaError) throw new Error(`Falha ao reservar o documento: ${reservaError.message}`);
    if (!reserva || reserva.length === 0) {
      return new Response(JSON.stringify({ error: "nada pendente para essa resposta" }), { status: 409 });
    }
    reservado = true;

    const { data: resposta, error: fetchError } = await supabase
      .from("mpm_respostas")
      .select("*")
      .eq("id", resposta_id)
      .single();

    if (fetchError || !resposta) {
      throw new Error(`Não achei a resposta ${resposta_id}: ${fetchError?.message}`);
    }

    // Resumo curto (não o MPM completo de 33 blocos) — ver nota acima do
    // SYSTEM_PROMPT. Resposta pequena, não precisa de streaming nem de
    // timeout alto.
    const anthropicResp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5",
        max_tokens: 1500,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: buildUserPrompt(resposta) }],
      }),
    });

    if (!anthropicResp.ok) {
      const errText = await anthropicResp.text();
      throw new Error(`Anthropic API falhou (${anthropicResp.status}): ${errText}`);
    }

    const anthropicJson = await anthropicResp.json();
    const blocoTexto = (anthropicJson?.content ?? []).find(
      (b: Record<string, unknown>) => b?.type === "text",
    );
    const texto = (blocoTexto?.text as string) ?? "";

    if (!texto) {
      throw new Error(
        `Anthropic retornou resposta vazia. stop_reason=${anthropicJson?.stop_reason}. ` +
          `Resposta crua: ${JSON.stringify(anthropicJson).slice(0, 800)}`,
      );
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
    if (resposta_id && reservado) {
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
