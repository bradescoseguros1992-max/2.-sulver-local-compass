<?php
declare(strict_types=1);

namespace Sulver;

use PDO;

final class Api
{
    private const GREETING = 'Olá! Eu sou a Ana, da Sulver Design. 😊 Como posso ajudar o seu negócio hoje?';

    public function __construct(private PDO $pdo, private array $config)
    {
    }

    public function dispatch(): never
    {
        $route = Http::route();
        $method = Http::method();
        if ($route === '/healthz' && $method === 'GET') {
            Http::respond(200, ['status' => 'ok']);
        }
        if ($route === '/chat/conversations' && $method === 'POST') {
            $this->startConversation();
        }
        if ($route === '/chat/messages' && $method === 'POST') {
            $this->sendMessage();
        }
        if ($route === '/quote-requests' && $method === 'POST') {
            $this->createQuoteRequest();
        }
        if (in_array($method, ['GET', 'POST', 'OPTIONS'], true)) {
            Http::respond(404, ['error' => 'Rota não encontrada.']);
        }
        Http::respond(405, ['error' => 'Método não permitido.'], ['Allow' => 'GET, POST, OPTIONS']);
    }

    private function startConversation(): never
    {
        Http::requireKeys(Http::jsonBody(), []);
        $this->enforceLimit('chat_start', 10, 3600);
        $conversationId = self::uuid();
        $statement = $this->pdo->prepare('INSERT INTO chat_conversations (id) VALUES (:id)');
        $statement->execute(['id' => $conversationId]);
        $this->storeMessage($conversationId, 'assistant', self::GREETING);
        Http::respond(201, ['conversationId' => $conversationId, 'greeting' => self::GREETING]);
    }

    private function sendMessage(): never
    {
        $data = Http::jsonBody();
        Http::requireKeys($data, ['conversationId', 'message']);
        $conversationId = is_string($data['conversationId'] ?? null) ? trim($data['conversationId']) : '';
        $message = is_string($data['message'] ?? null) ? trim($data['message']) : '';
        if (!preg_match('/^[0-9a-f-]{36}$/i', $conversationId) || $message === '' || mb_strlen($message, 'UTF-8') > 500) {
            Http::respond(400, ['error' => 'Confira a conversa e a mensagem.']);
        }

        $this->enforceLimit('chat_message', 30, 60);
        $conversation = $this->pdo->prepare('SELECT id FROM chat_conversations WHERE id = :id');
        $conversation->execute(['id' => $conversationId]);
        if (!$conversation->fetch()) {
            Http::respond(404, ['error' => 'Conversa não encontrada.']);
        }
        $this->storeMessage($conversationId, 'user', $message);

        $query = $this->pdo->prepare(
            'SELECT role, content FROM (
               SELECT id, role, content, created_at FROM chat_messages
               WHERE conversation_id = :conversation_id
               ORDER BY id DESC LIMIT 21
             ) recent ORDER BY id ASC'
        );
        $query->execute(['conversation_id' => $conversationId]);
        $history = $query->fetchAll();
        try {
            $reply = GeminiClient::reply($this->config, $history);
            $this->storeMessage($conversationId, 'assistant', $reply);
        } catch (\Throwable $error) {
            error_log('[sulver-api] Gemini request failed: ' . get_class($error));
            Http::respond(503, ['error' => 'O atendimento está indisponível agora. Tente novamente em instantes.']);
        }
        Http::respond(200, ['reply' => $reply]);
    }

    private function createQuoteRequest(): never
    {
        $data = Http::jsonBody();
        Http::requireKeys($data, ['name', 'phone', 'email', 'businessType', 'message']);
        foreach (['name', 'phone', 'email'] as $field) {
            if (!isset($data[$field]) || !is_string($data[$field])) {
                Http::respond(400, ['error' => 'Confira os dados do formulário.']);
            }
        }
        foreach (['businessType', 'message'] as $field) {
            if (isset($data[$field]) && !is_string($data[$field])) {
                Http::respond(400, ['error' => 'Confira os dados do formulário.']);
            }
        }
        $name = is_string($data['name'] ?? null) ? trim($data['name']) : '';
        $phone = is_string($data['phone'] ?? null) ? trim($data['phone']) : '';
        $email = is_string($data['email'] ?? null) ? trim($data['email']) : '';
        $businessType = is_string($data['businessType'] ?? null) ? trim($data['businessType']) : '';
        $message = is_string($data['message'] ?? null) ? trim($data['message']) : '';
        $phoneDigits = preg_replace('/\D+/', '', $phone) ?? '';

        if (
            mb_strlen($name, 'UTF-8') < 2 || mb_strlen($name, 'UTF-8') > 100 ||
            strlen($phone) > 30 || strlen($phoneDigits) < 10 || strlen($phoneDigits) > 13 ||
            strlen($email) > 255 || !filter_var($email, FILTER_VALIDATE_EMAIL) ||
            mb_strlen($businessType, 'UTF-8') > 60 ||
            mb_strlen($message, 'UTF-8') > 1000
        ) {
            Http::respond(400, ['error' => 'Confira os dados do formulário.']);
        }

        $this->enforceLimit('quote_request', 5, 3600);
        $statement = $this->pdo->prepare(
            'INSERT INTO quote_requests (name, phone, email, business_type, message)
             VALUES (:name, :phone, :email, :business_type, :message)'
        );
        $statement->execute([
            'name' => $name,
            'phone' => $phone,
            'email' => $email,
            'business_type' => $businessType !== '' ? $businessType : null,
            'message' => $message !== '' ? $message : null,
        ]);
        Http::respond(201, ['ok' => true]);
    }

    private function storeMessage(string $conversationId, string $role, string $content): void
    {
        $statement = $this->pdo->prepare(
            'INSERT INTO chat_messages (conversation_id, role, content)
             VALUES (:conversation_id, :role, :content)'
        );
        $statement->execute([
            'conversation_id' => $conversationId,
            'role' => $role,
            'content' => $content,
        ]);
    }

    private function enforceLimit(string $scope, int $limit, int $windowSeconds): void
    {
        if (!RateLimiter::allow($this->pdo, $this->config, $scope, $limit, $windowSeconds)) {
            Http::respond(429, ['error' => 'Muitas solicitações. Tente novamente mais tarde.'], ['Retry-After' => (string) $windowSeconds]);
        }
    }

    private static function uuid(): string
    {
        $bytes = random_bytes(16);
        $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
        $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
        $hex = bin2hex($bytes);
        return substr($hex, 0, 8) . '-' . substr($hex, 8, 4) . '-' . substr($hex, 12, 4) .
            '-' . substr($hex, 16, 4) . '-' . substr($hex, 20);
    }
}
