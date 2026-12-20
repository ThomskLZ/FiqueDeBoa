# Conectar o Google Agenda

O FiqueDeBoa lê sua agenda (só leitura) para mostrar os eventos em **Hoje** e avisar antes de começarem. O acesso é direto do seu PC para o Google: nenhum servidor no meio.

Para isso o Google pede uma credencial de app. É grátis e leva uns 5 minutos.

## 1. Criar o projeto

1. Abra o [Google Cloud Console](https://console.cloud.google.com/) com a sua conta Google.
2. No topo, clique no seletor de projetos → **Novo projeto**. Nome: `FiqueDeBoa`. Criar.

## 2. Ligar a API do Google Agenda

1. Menu → **APIs e serviços** → **Biblioteca**.
2. Procure **Google Calendar API** e clique em **Ativar**.

## 3. Tela de consentimento

1. **APIs e serviços** → **Tela de permissão OAuth** (ou "Google Auth Platform").
2. Tipo de usuário: **Externo**. Preencha nome do app (`FiqueDeBoa`) e o seu e-mail.
3. Em **Público-alvo / Usuários de teste**, adicione o seu próprio e-mail.

O app fica em modo "teste", e só os e-mails da lista conseguem entrar. Para uso próprio, é isso.

## 4. Criar a credencial

1. **APIs e serviços** → **Credenciais** → **Criar credenciais** → **ID do cliente OAuth**.
2. Tipo de aplicativo: **App para computador** (Desktop app).
3. Copie o **ID do cliente** e a **Chave secreta do cliente**.

## 5. Conectar no FiqueDeBoa

1. **Config → Google Agenda**: cole o Client ID e o Client secret.
2. Clique em **Conectar**. O navegador abre a tela do Google.
3. O Google vai avisar que o app "não foi verificado": é o seu próprio app em modo teste. Clique em **Continuar**.
4. Autorize a leitura da agenda. Pronto: pode fechar a aba.

## Detalhes

- Permissão pedida: `calendar.readonly` (só leitura, só a agenda principal por enquanto).
- O token fica criptografado pelo Windows em `%APPDATA%\FiqueDeBoa\google-token.bin`.
- **Desconectar** apaga o token e revoga o acesso no Google.
- A agenda sincroniza a cada 5 minutos e guarda uma cópia local para funcionar offline.

> Num lançamento público, o próprio projeto pode publicar uma credencial (com verificação do Google), e esse passo a passo deixa de ser necessário.
