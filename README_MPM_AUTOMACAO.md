# Automação do MPM completo — passo a passo pra publicar

Já escrevi todo o código. Faltam só 3 passos no seu Supabase (uns 5 minutos, tudo pelo navegador, sem instalar nada).

## 1. Rodar o SQL

1. Abra o [dashboard do Supabase](https://supabase.com/dashboard), projeto **Lamirrer Brand Boutique**.
2. Menu lateral → **SQL Editor** → **New query**.
3. Abra o arquivo `supabase_migration_mpm_documentos.sql` (está nesta mesma pasta), copie tudo, cole no editor e clique **Run**.
4. Confirme que não deu erro (deve aparecer "Success. No rows returned").

## 2. Publicar a Edge Function

1. Menu lateral → **Edge Functions** → **Deploy a new function** (ou **Create a function**).
2. Nome da função: `gerar-mpm-completo` (exatamente assim, com hífen, igual ao nome usado no SQL).
3. Abra o arquivo `supabase/functions/gerar-mpm-completo/index.ts` (nesta pasta), copie todo o conteúdo e cole no editor da função.
4. Clique em **Deploy**.

## 3. Criar o secret da IA

1. Se ainda não tiver: entre em [console.anthropic.com](https://console.anthropic.com), crie uma conta/chave de API (**API Keys** → **Create Key**). Vai precisar de um cartão cadastrado lá pra ativar o faturamento por uso (não tem plano fixo, cobra só pelo que usar — cada MPM gerado deve custar na faixa de poucos centavos a R$1, dependendo do tamanho).
2. No Supabase: **Edge Functions** → clique na função `gerar-mpm-completo` → aba **Secrets** (ou **Settings**, dependendo da versão do dashboard).
3. Adicione um secret: nome `ANTHROPIC_API_KEY`, valor = a chave que você copiou do console da Anthropic.
4. Salve.

## 4. (Opcional, mas você pediu) Criar o Google Doc automaticamente na pasta MPM

Isso cria, pra cada aluna, uma subpasta com o nome dela dentro da sua pasta "MPM" do Drive, com o MPM completo já em Google Doc pronto pra você abrir e diagramar — sem precisar copiar/colar.

**4.1. Criar a "chave de robô" no Google Cloud (só uma vez):**
1. Entre em [console.cloud.google.com](https://console.cloud.google.com) (pode usar sua conta Google normal).
2. Crie um projeto novo (nome sugerido: `lamirrer-mpm-automacao`).
3. Menu → **APIs e serviços** → **Biblioteca** → procure e ative **Google Drive API**.
4. Menu → **APIs e serviços** → **Credenciais** → **Criar credenciais** → **Conta de serviço**. Dê um nome (ex.: `mpm-robo`) e conclua (não precisa dar nenhuma permissão de projeto a ela).
5. Clique na conta de serviço criada → aba **Chaves** → **Adicionar chave** → **Criar nova chave** → tipo **JSON** → baixa um arquivo `.json` no seu computador.
6. Abra esse arquivo `.json` baixado (num bloco de notas), copie o conteúdo **inteiro** dele.

**4.2. Dar acesso à pasta MPM do seu Drive:**
1. No arquivo JSON que você abriu, ache o campo `"client_email"` — é um e-mail tipo `mpm-robo@lamirrer-mpm-automacao.iam.gserviceaccount.com`.
2. No seu Google Drive, crie (se ainda não existir) uma pasta chamada **MPM** — é dentro dela que vão nascer as subpastas de cada aluna.
3. Clique com o botão direito na pasta **MPM** → **Compartilhar** → cole o `client_email` do robô → permissão **Editor** → enviar.
4. Abra a pasta MPM e copie o ID dela na barra de endereço do navegador: é o trecho depois de `folders/` na URL (ex.: `https://drive.google.com/drive/folders/`**`1AbCdEfGhIjKlMnOp`**` — esse último pedaço é o ID).

**4.3. Configurar os secrets no Supabase:**
Na mesma tela de **Secrets** da função `gerar-mpm-completo` (passo 3 acima), adicione mais dois:
- `GOOGLE_SERVICE_ACCOUNT_KEY` → cole o conteúdo inteiro do arquivo `.json` que você copiou em 4.1.6.
- `MPM_DRIVE_FOLDER_ID` → cole o ID da pasta MPM que você pegou em 4.2.4.

Se você pular essa parte 4, tudo continua funcionando normalmente — só não vai criar o Google Doc, fica só o texto no painel "Ver documento" (que você já pode copiar/colar manualmente).

## Pronto — como testar

Responda o quiz uma vez (pode ser com seus próprios dados, só pra testar). Espere uns 30-60 segundos (o texto é grande, a IA demora um pouco pra escrever as 33 seções) e entre em **Área da Paty** → a linha da resposta deve mostrar o botão **"Ver documento"**. Se aparecer "erro" no lugar, clique em cima pra ver a mensagem (ou me chama que eu leio o log da função no dashboard).

## O que foi feito

- Tabela nova `mpm_documentos` no banco (texto completo + status: pendente/gerado/erro + link do Google Doc).
- Toda resposta nova do quiz já dispara, sozinha, a geração do MPM completo (33 blocos, mesma estrutura da skill `mpm-lamirrer` v5, a que bate com o modelo da Viviane).
- Se os secrets do Google estiverem configurados (passo 4), cria também uma subpasta com o nome da aluna dentro da sua pasta **MPM** do Drive, com o MPM já em Google Doc.
- Painel admin ganhou a coluna "MPM completo" com botão pra ver/copiar o texto e um link "Abrir no Google Docs" quando existir.

## O que NÃO faz (por enquanto)

- Sem o passo 4, não cria Google Doc — só o texto no painel, pra você colar na sua diagramação.
- Não avisa você por e-mail/WhatsApp quando terminar — você confere no painel quando quiser.
- Se já existir uma subpasta com o nome exato da aluna dentro de MPM, reusa ela (não duplica pasta se a aluna fizer o quiz de novo).
