# API PHP para cPanel

API independente para o site estático da Sulver Design. O PHP usa PDO com MySQL/MariaDB e chama a API oficial do Gemini no servidor. Não requer Node.js nem Supabase.

## Requisitos

- PHP 8.1 ou superior com `PDO`, `pdo_mysql`, `curl` e `mbstring`.
- MySQL 5.7+ ou MariaDB 10.3+.
- HTTPS ativo no domínio.
- Apache com `mod_rewrite` e permissão para `SetEnv` no `.htaccess`.

## Instalação no cPanel

1. Crie um banco MySQL/MariaDB e um usuário no cPanel, e conceda ao usuário acesso ao banco.
2. Importe `database/schema.sql` no banco pelo phpMyAdmin.
3. Copie o conteúdo de `public/` para `public_html/api/` (ou para a pasta pública equivalente). O frontend deve acessar os endpoints por `/api`.
4. Copie `src/` e `private/config.example.php` para uma pasta privada fora de `public_html`, por exemplo `/home/SEU_USUARIO/sulver-api/`. Renomeie a cópia para `config.php`.
5. Edite `config.php` com os dados do banco, uma chave aleatória longa para `app_key` e a chave Gemini. O modelo padrão é `gemini-3.5-flash-lite`.
6. No `.htaccess` de `public_html/api/`, antes das regras de reescrita, configure os caminhos privados. Substitua `SEU_USUARIO` pelo usuário cPanel:

   ```apache
   SetEnv SULVER_APP_PATH /home/SEU_USUARIO/sulver-api
   SetEnv SULVER_CONFIG_PATH /home/SEU_USUARIO/sulver-api/config.php
   ```

   Se o provedor não permitir `SetEnv`, configure as mesmas variáveis pelo seletor de PHP ou peça ao provedor para disponibilizá-las ao PHP. A API falha de forma fechada se não conseguir ler a configuração privada.
7. Gere o site estático com o modo PHP ativo. Remova as variáveis públicas do Supabase do ambiente do processo de build para que os valores da instalação Replit não entrem nos arquivos cPanel:

   ```sh
   env -u VITE_SUPABASE_URL \
     -u VITE_SUPABASE_PUBLISHABLE_KEY \
     -u VITE_SUPABASE_PROJECT_ID \
     VITE_SULVER_API_MODE=php \
     pnpm --filter @workspace/sulver-design run build
   ```

   Essa opção ativa o chat real; sem ela, o chat mantém sua simulação local. Publique os arquivos estáticos pelo fluxo de hospedagem do site, mantendo `/api` apontado para a pasta da API PHP.
8. Teste `https://SEU_DOMINIO/api/healthz`. A resposta esperada é `{"status":"ok"}`.

Não envie `private/config.example.php` editado, `config.php` ou qualquer chave ao navegador, ao controle de versão ou ao ZIP público do site. Guarde uma cópia segura da configuração fora da pasta pública.

## Endpoints

- `POST /api/chat/conversations` — cria e grava uma conversa e devolve a saudação da Ana.
- `POST /api/chat/messages` — recebe `{"conversationId":"UUID","message":"..."}`, grava a mensagem, consulta o Gemini, grava a resposta e retorna `{"reply":"..."}`.
- `POST /api/quote-requests` — recebe `name`, `phone`, `email` e, opcionalmente, `businessType` e `message`; grava o pedido e retorna `{"ok":true}`.
- `GET /api/healthz` — verifica que a aplicação e o banco estão acessíveis.

Os limites padrão são 10 novas conversas por hora, 30 mensagens por minuto e 5 pedidos de orçamento por hora, por endereço IP. Os endereços não são guardados em claro: a tabela de limites armazena somente um HMAC. Ajuste os limites no código conforme o tráfego e o plano do provedor. Erros internos são registrados no log PHP sem gravar chaves, conteúdo do chat, dados de contato ou mensagens completas de erro de serviços externos.

## Privacidade e operação

As conversas e solicitações de orçamento ficam no banco da hospedagem. Defina um prazo de retenção apropriado e faça backups protegidos. Não há endpoint público para consultar conversas ou contatos. O proprietário da hospedagem deve restringir o acesso ao banco e aos logs.
