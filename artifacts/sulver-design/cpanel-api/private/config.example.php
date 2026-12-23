<?php
declare(strict_types=1);

return [
    // Use os valores do MySQL/MariaDB criados no cPanel.
    'db_host' => 'localhost',
    'db_port' => 3306,
    'db_name' => 'NOME_DO_BANCO',
    'db_user' => 'USUARIO_DO_BANCO',
    'db_password' => 'SENHA_DO_BANCO',

    // Gere uma chave longa e aleatória para proteger os identificadores de limite.
    'app_key' => 'SUBSTITUA_POR_UMA_CHAVE_ALEATORIA_LONGA',

    // Crie sua chave no Google AI Studio; nunca coloque esta chave no frontend.
    'gemini_api_key' => 'SUA_CHAVE_GEMINI',
    'gemini_model' => 'gemini-3.5-flash-lite',
];
