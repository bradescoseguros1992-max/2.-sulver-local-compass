# Instalação da Sulver Design no cPanel

Este pacote contém um site estático e uma API PHP com MySQL/MariaDB. Depois de instalado, o cPanel não precisa de Node.js, pnpm, Replit ou Supabase.

## Requisitos

- Apache 2.4 com `mod_rewrite` e suporte a `.htaccess`.
- PHP 8.1 ou superior com `PDO`, `pdo_mysql`, `curl` e `mbstring`.
- MySQL 5.7+ ou MariaDB 10.3+.
- HTTPS ativo no domínio.
- Permissão para configurar `SetEnv` no `.htaccess` ou variáveis equivalentes no painel de hospedagem.

## Instalação

1. Se já houver um site em `public_html`, faça backup de seus arquivos e do banco antes de substituir qualquer coisa. Este pacote instala arquivos do site nesse diretório.
2. Envie e extraia o ZIP em uma pasta temporária fora de `public_html`, por exemplo `/home/SEU_USUARIO/sulverdesign-install/`.
3. No cPanel, crie um banco MySQL/MariaDB e um usuário. Conceda ao usuário acesso ao banco e importe `private/sulver-api/database/schema.sql` pelo phpMyAdmin.
4. Copie `private/sulver-api/` para `/home/SEU_USUARIO/sulver-api/`, fora de `public_html`. Mantenha o arquivo `.htaccess` da pasta privada.
5. Copie o conteúdo de `site/` para `public_html/`, incluindo o arquivo oculto `.htaccess`. No Gerenciador de Arquivos, habilite a exibição de arquivos ocultos.
6. Em `/home/SEU_USUARIO/sulver-api/`, copie `config.example.php` para `config.php` e preencha os dados do banco. Gere uma chave aleatória e um hash para a senha administrativa:

   ```sh
   php -r 'echo bin2hex(random_bytes(32)), PHP_EOL;'
   php -r '$p = readline("Senha administrativa: "); echo password_hash($p, PASSWORD_DEFAULT), PHP_EOL;'
   ```

   Cole os resultados nos campos `app_key` e `admin_password_hash` de `config.php`. Digite a senha apenas no prompt do terminal. Configure também `gemini_api_key`. Não coloque `config.php` dentro de `public_html`.
7. Edite as duas linhas `SetEnv` no `.htaccess` de `public_html/`: substitua `SEU_USUARIO` pelo nome de usuário da conta cPanel. Os caminhos devem apontar para `/home/SEU_USUARIO/sulver-api` e `/home/SEU_USUARIO/sulver-api/config.php`.
8. Se o provedor não permitir `SetEnv`, configure `SULVER_APP_PATH` e `SULVER_CONFIG_PATH` nas configurações do PHP ou solicite ao provedor que as disponibilize. A API não inicia se os arquivos privados não estiverem acessíveis.
9. No cPanel, confirme PHP 8.1+ e as extensões listadas em “Requisitos”.
10. Acesse `https://SEU_DOMINIO/api/healthz`. A resposta esperada é `{"status":"ok"}`. Depois, teste o formulário de orçamento, o chat e o painel em `/painel-sulver`.

As regras do `.htaccess` enviam `/api/...` ao `api.php`, mantêm arquivos PHP existentes executáveis e direcionam somente rotas do site sem arquivo para `index.html`. Se uma rota retornar 404 ao atualizar a página, confirme se `mod_rewrite` e o uso de `.htaccess` estão habilitados.

## Banco e dados existentes

O banco MySQL/MariaDB criado no cPanel é independente e começa vazio. Novos pedidos e conversas enviados pelo site instalado serão gravados nele. Este pacote não importa, apaga nem altera dados do Supabase usados pela versão Replit; a versão Replit continua com a configuração existente.

Para atualizar uma instalação que já usa esta API, faça backup do banco e importe apenas `private/sulver-api/database/migrations/001_admin_panel.sql` quando necessário. Não sobrescreva `config.php` com o arquivo de exemplo.

## Conteúdo do ZIP

- `site/`: build estático, assets, `.htaccess` e entrada PHP `api.php`.
- `private/`: diretório protegido para instalação fora de `public_html`.
- `private/sulver-api/src/`: código da API, destinado a ficar fora de `public_html`.
- `private/sulver-api/database/`: schema inicial e migração.
- `private/sulver-api/config.example.php`: modelo sem credenciais reais.

O ZIP não inclui `node_modules`, `.env`, chaves, senha administrativa nem `config.php`.
