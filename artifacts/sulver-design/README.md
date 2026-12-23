# Sulver Design

Site da Sulver Design para apresentar sites e aplicativos voltados a negócios locais, incluindo cardápio digital, agendamentos e ordens de serviço.

## Páginas

- **Início:** apresentação da marca, soluções e seções comerciais.
- **Soluções:** modelos de apps para delivery, salões, oficinas e borracharias.
- **Orçamento:** formulário validado que registra pedidos na tabela `quote_requests` do Supabase.

No modo Replit, o chat flutuante usa uma simulação local de atendimento. O build cPanel ativa o chat PHP/Gemini. O botão do WhatsApp abre uma conversa com a Sulver Design.

## Desenvolvimento

```sh
pnpm install
pnpm --filter @workspace/sulver-design run dev
```

Testes e tipos:

```sh
pnpm --filter @workspace/sulver-design run test
pnpm --filter @workspace/sulver-design run typecheck
```

## Configuração

Configure as variáveis listadas em `.env.example` no ambiente do projeto. A `SUPABASE_SERVICE_ROLE_KEY` deve ficar somente nos Secrets do Replit; nunca a coloque no código do navegador.

A API compartilhada recebe o formulário e grava os dados no Supabase usando a chave de serviço somente no servidor. A migração para criar `quote_requests` está em `drizzle/migrations/0000_create_quote_requests.sql`; aplique-a ao projeto Supabase antes de enviar pedidos, caso a tabela ainda não exista. A aplicação não executa essa migração automaticamente.

O painel Replit usa `SULVER_ADMIN_EMAIL` como variável de ambiente e `SULVER_ADMIN_PASSWORD` como Secret (mínimo de 14 caracteres). A sessão usa `SESSION_SECRET`. O painel Replit lista pedidos de orçamento; conversas do chat só são persistidas no modo cPanel.

## Pacote para cPanel

Gere `sulverdesign-cpanel.zip` na raiz do projeto com:

```sh
pnpm --filter @workspace/sulver-design run package:cpanel
```

Esse comando usa um build SPA separado em `vite.cpanel.config.ts`, ativa a API PHP e valida o conteúdo do ZIP. A instalação no cPanel usa MySQL/MariaDB, não precisa de Node.js e não altera os dados Supabase da versão Replit. Consulte `cpanel-package/INSTALL.md` para os passos de instalação.
