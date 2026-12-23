# API PHP para cPanel

API independente para o site estático da Sulver Design. O PHP usa PDO com MySQL/MariaDB e chama a API oficial do Gemini no servidor. Não requer Node.js nem Supabase.

## Requisitos

- PHP 8.1 ou superior com `PDO`, `pdo_mysql`, `curl` e `mbstring`.
- MySQL 5.7+ ou MariaDB 10.3+.
- HTTPS ativo no domínio.
- Apache com `mod_rewrite` e permissão para `SetEnv` no `.htaccess`.

## Pacote para cPanel

Para instalar o site e a API juntos, gere o pacote separado do build Replit:

```sh
pnpm --filter @workspace/sulver-design run package:cpanel
```

O build usa um arquivo Vite independente, não carrega arquivos `.env` nem injeta variáveis Supabase/Replit e ativa as chamadas à API PHP. Siga `cpanel-package/INSTALL.md`; a instalação cria um banco MySQL/MariaDB separado. O restante deste README documenta os endpoints e as proteções da API.
8. Teste `https://SEU_DOMINIO/api/healthz`. A resposta esperada é `{"status":"ok"}`.

Não envie `private/config.example.php` editado, `config.php` ou qualquer chave ao navegador, ao controle de versão ou ao ZIP público do site. Guarde uma cópia segura da configuração fora da pasta pública.

## Endpoints

- `POST /api/chat/conversations` — cria e grava uma conversa e devolve a saudação da Ana.
- `POST /api/chat/messages` — recebe `{"conversationId":"UUID","message":"..."}`, grava a mensagem, consulta o Gemini, grava a resposta e retorna `{"reply":"..."}`.
- `POST /api/quote-requests` — recebe `name`, `phone`, `email` e, opcionalmente, `businessType` e `message`; grava o pedido e retorna `{"ok":true}`.
- `POST /api/analytics/events` — registra somente eventos permitidos, caminho da página e horário; não registra IP, identificadores de visitante ou conteúdo digitado.
- `GET /api/admin/session` — confirma uma sessão administrativa ativa; sem sessão retorna `401`.
- `POST /api/admin/login` e `POST /api/admin/logout` — iniciam e encerram a sessão com cookie `HttpOnly`, `Secure`, `SameSite=Strict`, proteção CSRF e limite de tentativas.
- `GET /api/admin/dashboard`, `/api/admin/contacts` e `/api/admin/conversations` — fornecem contagens, pedidos de orçamento e conversas somente para uma sessão autenticada.
- `POST /api/admin/contacts/{id}/responded` — marca um pedido como respondido; exige sessão e token CSRF.
- `GET /api/admin/conversations/{uuid}` — mostra mensagens de uma conversa somente para uma sessão autenticada.
- `GET /api/healthz` — verifica que a aplicação e o banco estão acessíveis.

Os limites padrão são 10 novas conversas por hora, 30 mensagens por minuto e 5 pedidos de orçamento por hora, por endereço IP. Os endereços não são guardados em claro: a tabela de limites armazena somente um HMAC. Ajuste os limites no código conforme o tráfego e o plano do provedor. Erros internos são registrados no log PHP sem gravar chaves, conteúdo do chat, dados de contato ou mensagens completas de erro de serviços externos.

## Privacidade e operação

As conversas, solicitações de orçamento e seus estados de resposta ficam no banco da hospedagem. Eventos de analytics guardam apenas nomes permitidos, caminhos sem query string e horário; não incluem endereços IP ou conteúdo de mensagens. A senha administrativa fica somente como hash em `config.php`, fora da pasta pública; a API falha de forma fechada se o hash não estiver configurado. O painel privado em `/painel-sulver` não aparece na navegação pública, e os endpoints administrativos recusam requisições sem sessão. O cookie de sessão é `HttpOnly`, `Secure`, `SameSite=Strict`, limitado a `/api/admin`, e expira após 30 minutos de inatividade. Defina um prazo de retenção apropriado e faça backups protegidos. O proprietário da hospedagem deve restringir o acesso ao banco e aos logs.
