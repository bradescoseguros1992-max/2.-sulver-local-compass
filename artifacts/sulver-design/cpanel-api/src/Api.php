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
        if (str_starts_with($route, '/admin/')) {
            AdminAuth::start();
        }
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
        if ($route === '/analytics/events' && $method === 'POST') {
            $this->createAnalyticsEvent();
        }
        if ($route === '/admin/session' && $method === 'GET') {
            $this->getAdminSession();
        }
        if ($route === '/admin/login' && $method === 'POST') {
            $this->adminLogin();
        }
        if ($route === '/admin/logout' && $method === 'POST') {
            $this->adminLogout();
        }
        if ($route === '/admin/dashboard' && $method === 'GET') {
            $this->adminDashboard();
        }
        if ($route === '/admin/contacts' && $method === 'GET') {
            $this->adminContacts();
        }
        if (preg_match('#^/admin/contacts/([1-9][0-9]*)/responded$#', $route, $matches) && $method === 'POST') {
            $this->markContactResponded((int) $matches[1]);
        }
        if ($route === '/admin/conversations' && $method === 'GET') {
            $this->adminConversations();
        }
        if (preg_match('#^/admin/conversations/([0-9a-f-]{36})$#i', $route, $matches) && $method === 'GET') {
            $this->adminConversation(strtolower($matches[1]));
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

    private function createAnalyticsEvent(): never
    {
        $data = Http::jsonBody(2000);
        Http::requireKeys($data, ['eventName', 'pagePath']);
        $eventName = is_string($data['eventName'] ?? null) ? trim($data['eventName']) : '';
        $pagePath = is_string($data['pagePath'] ?? null) ? trim($data['pagePath']) : '';
        $eventNames = [
            'page_view',
            'chat_opened',
            'chat_message_sent',
            'quote_request_submitted',
        ];
        if (
            !in_array($eventName, $eventNames, true) ||
            $pagePath === '' ||
            strlen($pagePath) > 255 ||
            !str_starts_with($pagePath, '/') ||
            str_contains($pagePath, '?') ||
            str_contains($pagePath, '#')
        ) {
            Http::respond(400, ['error' => 'Confira o evento enviado.']);
        }

        $this->enforceLimit('analytics_event', 120, 60);
        $statement = $this->pdo->prepare(
            'INSERT INTO site_events (event_name, page_path) VALUES (:event_name, :page_path)'
        );
        $statement->execute(['event_name' => $eventName, 'page_path' => $pagePath]);
        Http::respond(202, ['ok' => true]);
    }

    private function getAdminSession(): never
    {
        if (!AdminAuth::isConfigured($this->config)) {
            Http::respond(503, ['error' => 'A senha administrativa ainda não foi configurada.']);
        }
        AdminAuth::requireAuthenticated();
        Http::respond(200, ['authenticated' => true, 'csrfToken' => AdminAuth::csrfToken()]);
    }

    private function adminLogin(): never
    {
        Http::requireSameOrigin();
        if (!AdminAuth::isConfigured($this->config)) {
            Http::respond(503, ['error' => 'A senha administrativa ainda não foi configurada.']);
        }
        $this->enforceLimit('admin_login', 5, 900);
        $data = Http::jsonBody(2000);
        Http::requireKeys($data, ['password']);
        $password = is_string($data['password'] ?? null) ? $data['password'] : '';
        if (
            strlen($password) < 12 ||
            strlen($password) > 72 ||
            !password_verify($password, (string) $this->config['admin_password_hash'])
        ) {
            Http::respond(401, ['error' => 'Senha inválida.']);
        }

        $csrfToken = AdminAuth::login();
        Http::respond(200, ['authenticated' => true, 'csrfToken' => $csrfToken]);
    }

    private function adminLogout(): never
    {
        Http::requireSameOrigin();
        AdminAuth::requireAuthenticated();
        AdminAuth::requireCsrf();
        AdminAuth::logout();
        Http::respond(200, ['ok' => true]);
    }

    private function adminDashboard(): never
    {
        AdminAuth::requireAuthenticated();
        $events = $this->pdo->query(
            "SELECT
                COALESCE(SUM(event_name = 'page_view'), 0) AS visits30d,
                COALESCE(SUM(event_name <> 'page_view'), 0) AS interactions30d
             FROM site_events
             WHERE created_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 30 DAY)"
        )->fetch();
        $counts = $this->pdo->query(
            'SELECT
                (SELECT COUNT(*) FROM chat_conversations) AS conversations,
                (SELECT COUNT(*) FROM quote_requests) AS quoteRequests,
                (SELECT COUNT(*) FROM quote_requests q
                 LEFT JOIN admin_contact_status s ON s.quote_request_id = q.id
                 WHERE s.quote_request_id IS NULL) AS openContacts'
        )->fetch();
        Http::respond(200, [
            'visits30d' => (int) ($events['visits30d'] ?? 0),
            'interactions30d' => (int) ($events['interactions30d'] ?? 0),
            'conversations' => (int) ($counts['conversations'] ?? 0),
            'quoteRequests' => (int) ($counts['quoteRequests'] ?? 0),
            'openContacts' => (int) ($counts['openContacts'] ?? 0),
        ]);
    }

    private function adminContacts(): never
    {
        AdminAuth::requireAuthenticated();
        $statement = $this->pdo->query(
            "SELECT
                q.id,
                q.name,
                q.phone,
                q.email,
                q.business_type AS businessType,
                q.message,
                DATE_FORMAT(q.created_at, '%Y-%m-%dT%H:%i:%sZ') AS createdAt,
                DATE_FORMAT(s.responded_at, '%Y-%m-%dT%H:%i:%sZ') AS respondedAt
             FROM quote_requests q
             LEFT JOIN admin_contact_status s ON s.quote_request_id = q.id
             ORDER BY q.created_at DESC, q.id DESC
             LIMIT 100"
        );
        $contacts = $statement->fetchAll();
        foreach ($contacts as &$contact) {
            $contact['id'] = (int) $contact['id'];
        }
        unset($contact);
        Http::respond(200, ['contacts' => $contacts]);
    }

    private function markContactResponded(int $contactId): never
    {
        AdminAuth::requireAuthenticated();
        Http::requireSameOrigin();
        AdminAuth::requireCsrf();
        Http::requireKeys(Http::jsonBody(1000), []);

        $exists = $this->pdo->prepare('SELECT id FROM quote_requests WHERE id = :id');
        $exists->execute(['id' => $contactId]);
        if (!$exists->fetch()) {
            Http::respond(404, ['error' => 'Pedido não encontrado.']);
        }

        $statement = $this->pdo->prepare(
            'INSERT INTO admin_contact_status (quote_request_id, responded_at)
             VALUES (:id, UTC_TIMESTAMP())
             ON DUPLICATE KEY UPDATE responded_at = COALESCE(responded_at, UTC_TIMESTAMP())'
        );
        $statement->execute(['id' => $contactId]);

        $contact = $this->getContact($contactId);
        Http::respond(200, ['contact' => $contact]);
    }

    private function adminConversations(): never
    {
        AdminAuth::requireAuthenticated();
        $statement = $this->pdo->query(
            "SELECT
                c.id,
                DATE_FORMAT(c.created_at, '%Y-%m-%dT%H:%i:%sZ') AS createdAt,
                COALESCE(
                    DATE_FORMAT(MAX(m.created_at), '%Y-%m-%dT%H:%i:%sZ'),
                    DATE_FORMAT(c.created_at, '%Y-%m-%dT%H:%i:%sZ')
                ) AS lastMessageAt,
                COALESCE(
                    (SELECT recent.content FROM chat_messages recent
                     WHERE recent.conversation_id = c.id ORDER BY recent.id DESC LIMIT 1),
                    ''
                ) AS lastMessage,
                COUNT(m.id) AS messageCount
             FROM chat_conversations c
             LEFT JOIN chat_messages m ON m.conversation_id = c.id
             GROUP BY c.id, c.created_at
             ORDER BY c.created_at DESC
             LIMIT 100"
        );
        $conversations = $statement->fetchAll();
        foreach ($conversations as &$conversation) {
            $conversation['messageCount'] = (int) $conversation['messageCount'];
        }
        unset($conversation);
        Http::respond(200, ['conversations' => $conversations]);
    }

    private function adminConversation(string $conversationId): never
    {
        AdminAuth::requireAuthenticated();
        if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $conversationId)) {
            Http::respond(404, ['error' => 'Conversa não encontrada.']);
        }

        $conversationQuery = $this->pdo->prepare(
            "SELECT id, DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%sZ') AS createdAt
             FROM chat_conversations WHERE id = :id"
        );
        $conversationQuery->execute(['id' => $conversationId]);
        $conversation = $conversationQuery->fetch();
        if (!$conversation) {
            Http::respond(404, ['error' => 'Conversa não encontrada.']);
        }

        $messagesQuery = $this->pdo->prepare(
            "SELECT
                id,
                role,
                content,
                DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%sZ') AS createdAt
             FROM chat_messages
             WHERE conversation_id = :id
             ORDER BY id ASC
             LIMIT 500"
        );
        $messagesQuery->execute(['id' => $conversationId]);
        $messages = $messagesQuery->fetchAll();
        foreach ($messages as &$message) {
            $message['id'] = (int) $message['id'];
        }
        unset($message);
        $conversation['messages'] = $messages;
        Http::respond(200, ['conversation' => $conversation]);
    }

    private function getContact(int $contactId): array
    {
        $statement = $this->pdo->prepare(
            "SELECT
                q.id,
                q.name,
                q.phone,
                q.email,
                q.business_type AS businessType,
                q.message,
                DATE_FORMAT(q.created_at, '%Y-%m-%dT%H:%i:%sZ') AS createdAt,
                DATE_FORMAT(s.responded_at, '%Y-%m-%dT%H:%i:%sZ') AS respondedAt
             FROM quote_requests q
             LEFT JOIN admin_contact_status s ON s.quote_request_id = q.id
             WHERE q.id = :id"
        );
        $statement->execute(['id' => $contactId]);
        $contact = $statement->fetch();
        if (!$contact) {
            throw new \RuntimeException('Contact disappeared after being marked as responded');
        }
        $contact['id'] = (int) $contact['id'];
        return $contact;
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
