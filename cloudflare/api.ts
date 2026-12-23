import {
  adminPasswordReady,
  createAdminSession,
  csrfMatches,
  expiredAdminSessionCookie,
  passwordMatches,
  readAdminSession,
  adminSessionCookie,
  type AdminSession,
} from "./auth";
import { generateAnaReply, safeAnaFallback } from "./gemini";
import {
  countKeys,
  getChatEntry,
  getQuote,
  getRecentChats,
  getRecentQuotes,
  getRecentStats,
  putChat,
  putQuote,
  recordSiteEvent,
  saveQuote,
  type ChatMessageRecord,
  type ChatRecord,
  type QuoteRecord,
} from "./storage";
import type {
  KVNamespaceLike,
  PagesFunction,
  PagesFunctionContext,
  SulverCloudflareEnv,
} from "./types";

const greeting =
  "Olá! Eu sou a Ana, da Sulver Design. 😊 Como posso ajudar o seu negócio hoje?";
const jsonHeaders = {
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};
const allowedEvents = new Set([
  "page_view",
  "chat_opened",
  "chat_message_sent",
  "quote_request_submitted",
]);
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

function json(
  value: unknown,
  status = 200,
  extraHeaders?: HeadersInit,
): Response {
  const headers = new Headers(jsonHeaders);
  new Headers(extraHeaders).forEach((value, key) => headers.set(key, value));
  return new Response(JSON.stringify(value), { status, headers });
}

function error(
  status: number,
  message: string,
  headers?: HeadersInit,
): Response {
  return json({ error: message }, status, headers);
}

function objectBody(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

async function readJsonBody(
  request: Request,
  maxBytes = 12_000,
): Promise<Record<string, unknown> | null> {
  const declaredLength = Number(request.headers.get("Content-Length") ?? "0");
  if (declaredLength > maxBytes) return null;
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) return null;
  try {
    return objectBody(JSON.parse(text));
  } catch {
    return null;
  }
}

function stringField(
  body: Record<string, unknown>,
  name: string,
): string | null {
  const value = body[name];
  return typeof value === "string" ? value.trim() : null;
}

function safePagePath(value: string): boolean {
  return (
    value.startsWith("/") &&
    value.length <= 255 &&
    !value.includes("?") &&
    !value.includes("#")
  );
}

function requireKv(env: SulverCloudflareEnv): KVNamespaceLike | null {
  return env.SULVER_KV ?? null;
}

function adminConfigError(env: SulverCloudflareEnv): Response | null {
  if (adminPasswordReady(env)) return null;
  return error(
    503,
    "A senha administrativa precisa ser configurada no Cloudflare com pelo menos 14 caracteres.",
  );
}

async function requireAdmin(
  request: Request,
  env: SulverCloudflareEnv,
): Promise<AdminSession | Response> {
  const configError = adminConfigError(env);
  if (configError) return configError;
  const session = await readAdminSession(request, env.ADMIN_PASSWORD ?? "");
  return session ?? error(401, "Autenticação necessária.");
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  return !origin || origin === new URL(request.url).origin;
}

function isResponse(value: AdminSession | Response): value is Response {
  return value instanceof Response;
}

function parseQuote(body: Record<string, unknown>): QuoteRecord | null {
  const name = stringField(body, "name");
  const phone = stringField(body, "phone");
  const email = stringField(body, "email");
  const businessTypeValue = body["businessType"];
  const messageValue = body["message"];
  if (
    (businessTypeValue !== undefined &&
      typeof businessTypeValue !== "string") ||
    (messageValue !== undefined && typeof messageValue !== "string")
  ) {
    return null;
  }
  const businessType =
    typeof businessTypeValue === "string" ? businessTypeValue.trim() : "";
  const message = typeof messageValue === "string" ? messageValue.trim() : "";
  if (name === null || phone === null || email === null) return null;

  const phoneDigits = phone.replace(/\D/gu, "");
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email);
  if (
    Array.from(name).length < 2 ||
    Array.from(name).length > 100 ||
    phone.length > 30 ||
    phoneDigits.length < 10 ||
    phoneDigits.length > 13 ||
    email.length > 255 ||
    !validEmail ||
    Array.from(businessType).length > 60 ||
    Array.from(message).length > 1000
  ) {
    return null;
  }

  return {
    id: crypto.randomUUID(),
    name,
    phone,
    email,
    businessType: businessType || null,
    message: message || null,
    createdAt: new Date().toISOString(),
    respondedAt: null,
  };
}

async function startConversation(
  request: Request,
  env: SulverCloudflareEnv,
): Promise<Response> {
  const kv = requireKv(env);
  if (!kv) return error(503, "O armazenamento SULVER_KV não está configurado.");
  const body = await readJsonBody(request);
  if (!body) return error(400, "Não foi possível iniciar a conversa.");

  const now = new Date().toISOString();
  const chat: ChatRecord = {
    id: crypto.randomUUID(),
    createdAt: now,
    lastMessageAt: now,
    messages: [{ id: 1, role: "assistant", content: greeting, createdAt: now }],
  };
  await putChat(kv, chat);
  return json({ conversationId: chat.id, greeting }, 201);
}

async function sendChatMessage(
  request: Request,
  env: SulverCloudflareEnv,
): Promise<Response> {
  const kv = requireKv(env);
  if (!kv) return error(503, "O armazenamento SULVER_KV não está configurado.");
  const body = await readJsonBody(request, 4000);
  const conversationId = body && stringField(body, "conversationId");
  const message = body && stringField(body, "message");
  if (
    !conversationId ||
    !uuidPattern.test(conversationId) ||
    !message ||
    Array.from(message).length > 500
  ) {
    return error(400, "Confira a conversa e a mensagem.");
  }

  const entry = await getChatEntry(kv, conversationId);
  if (!entry) return error(404, "Conversa não encontrada.");
  if (entry.chat.messages.filter((item) => item.role === "user").length >= 40) {
    return error(429, "Esta conversa atingiu o limite de mensagens.");
  }

  const userMessage: ChatMessageRecord = {
    id: entry.chat.messages.length + 1,
    role: "user",
    content: message,
    createdAt: new Date().toISOString(),
  };
  const history = [...entry.chat.messages, userMessage].slice(-100);
  const updatedChat = {
    ...entry.chat,
    lastMessageAt: userMessage.createdAt,
    messages: history,
  };
  await putChat(kv, updatedChat, entry.key);

  let reply: string;
  try {
    reply = await generateAnaReply(history, env.GEMINI_API_KEY);
  } catch {
    return error(
      503,
      "A Ana está indisponível agora. Tente novamente em instantes.",
    );
  }

  const assistantMessage: ChatMessageRecord = {
    id: history.length + 1,
    role: "assistant",
    content: reply,
    createdAt: new Date().toISOString(),
  };
  updatedChat.lastMessageAt = assistantMessage.createdAt;
  updatedChat.messages = [...history, assistantMessage].slice(-100);
  await putChat(kv, updatedChat, entry.key);
  return json({ reply });
}

async function saveQuoteRequest(
  request: Request,
  env: SulverCloudflareEnv,
): Promise<Response> {
  const kv = requireKv(env);
  if (!kv) return error(503, "O armazenamento SULVER_KV não está configurado.");
  const body = await readJsonBody(request);
  if (!body) return error(400, "Confira os dados do formulário.");
  const quote = parseQuote(body);
  if (!quote) return error(400, "Confira os dados do formulário.");
  await putQuote(kv, quote);
  return json({ ok: true }, 201);
}

async function recordAnalytics(
  request: Request,
  env: SulverCloudflareEnv,
): Promise<Response> {
  const kv = requireKv(env);
  if (!kv) return error(503, "O armazenamento SULVER_KV não está configurado.");
  const body = await readJsonBody(request, 2000);
  const eventName = body && stringField(body, "eventName");
  const pagePath = body && stringField(body, "pagePath");
  if (
    !eventName ||
    !allowedEvents.has(eventName) ||
    !pagePath ||
    !safePagePath(pagePath)
  ) {
    return error(400, "Confira o evento enviado.");
  }

  await recordSiteEvent(kv, eventName);
  return json({ ok: true }, 202);
}

async function getSession(
  request: Request,
  env: SulverCloudflareEnv,
): Promise<Response> {
  const configError = adminConfigError(env);
  if (configError) return configError;
  const session = await readAdminSession(request, env.ADMIN_PASSWORD ?? "");
  if (!session) return error(401, "Autenticação necessária.");
  return json({ authenticated: true, csrfToken: session.csrfToken });
}

async function login(
  request: Request,
  env: SulverCloudflareEnv,
): Promise<Response> {
  const configError = adminConfigError(env);
  if (configError) return configError;
  if (!sameOrigin(request))
    return error(403, "A solicitação não pôde ser validada.");
  const body = await readJsonBody(request, 2000);
  const passwordValue = body?.["password"];
  const password = typeof passwordValue === "string" ? passwordValue : null;
  if (password === null || password.length > 512) {
    return error(400, "Informe uma senha válida.");
  }
  if (!(await passwordMatches(password, env.ADMIN_PASSWORD ?? ""))) {
    return error(401, "Senha incorreta. Confira e tente novamente.");
  }

  const { session, token } = await createAdminSession(env.ADMIN_PASSWORD ?? "");
  return json({ authenticated: true, csrfToken: session.csrfToken }, 200, {
    "Set-Cookie": adminSessionCookie(request, token),
  });
}

async function logout(
  request: Request,
  env: SulverCloudflareEnv,
): Promise<Response> {
  if (!sameOrigin(request))
    return error(403, "A solicitação não pôde ser validada.");
  const session = await requireAdmin(request, env);
  if (isResponse(session)) return session;
  if (!csrfMatches(request, session)) {
    return error(
      403,
      "A solicitação expirou. Atualize a página e tente novamente.",
    );
  }
  return json({ ok: true }, 200, {
    "Set-Cookie": expiredAdminSessionCookie(request),
  });
}

async function adminDashboard(
  request: Request,
  env: SulverCloudflareEnv,
): Promise<Response> {
  const session = await requireAdmin(request, env);
  if (isResponse(session)) return session;
  const kv = requireKv(env);
  if (!kv) return error(503, "O armazenamento SULVER_KV não está configurado.");

  const [stats, quoteRequests, conversations, openContacts] = await Promise.all(
    [
      getRecentStats(kv),
      countKeys(kv, "quotes:"),
      countKeys(kv, "chats:"),
      countKeys(kv, "open-quotes:"),
    ],
  );
  return json({
    visits30d: stats.visits,
    interactions30d: stats.interactions,
    conversations,
    quoteRequests,
    openContacts,
  });
}

async function adminContacts(
  request: Request,
  env: SulverCloudflareEnv,
): Promise<Response> {
  const session = await requireAdmin(request, env);
  if (isResponse(session)) return session;
  const kv = requireKv(env);
  if (!kv) return error(503, "O armazenamento SULVER_KV não está configurado.");
  return json({ contacts: await getRecentQuotes(kv, 100) });
}

async function markContactResponded(
  request: Request,
  env: SulverCloudflareEnv,
  id: string,
): Promise<Response> {
  if (!uuidPattern.test(id)) return error(404, "Pedido não encontrado.");
  if (!sameOrigin(request))
    return error(403, "A solicitação não pôde ser validada.");
  const session = await requireAdmin(request, env);
  if (isResponse(session)) return session;
  if (!csrfMatches(request, session)) {
    return error(
      403,
      "A solicitação expirou. Atualize a página e tente novamente.",
    );
  }
  const kv = requireKv(env);
  if (!kv) return error(503, "O armazenamento SULVER_KV não está configurado.");
  const quote = await getQuote(kv, id);
  if (!quote) return error(404, "Pedido não encontrado.");
  quote.respondedAt ??= new Date().toISOString();
  await saveQuote(kv, quote);
  return json({ contact: quote });
}

async function adminConversations(
  request: Request,
  env: SulverCloudflareEnv,
): Promise<Response> {
  const session = await requireAdmin(request, env);
  if (isResponse(session)) return session;
  const kv = requireKv(env);
  if (!kv) return error(503, "O armazenamento SULVER_KV não está configurado.");
  const chats = await getRecentChats(kv, 100);
  return json({
    conversations: chats.map((chat) => {
      const lastMessage = chat.messages.at(-1);
      return {
        id: chat.id,
        createdAt: chat.createdAt,
        lastMessageAt: chat.lastMessageAt,
        lastMessage: lastMessage?.content ?? "",
        messageCount: chat.messages.length,
      };
    }),
  });
}

async function adminConversation(
  request: Request,
  env: SulverCloudflareEnv,
  id: string,
): Promise<Response> {
  if (!uuidPattern.test(id)) return error(404, "Conversa não encontrada.");
  const session = await requireAdmin(request, env);
  if (isResponse(session)) return session;
  const kv = requireKv(env);
  if (!kv) return error(503, "O armazenamento SULVER_KV não está configurado.");
  const entry = await getChatEntry(kv, id);
  if (!entry) return error(404, "Conversa não encontrada.");
  return json({ conversation: entry.chat });
}

async function dispatch(context: PagesFunctionContext): Promise<Response> {
  const { request, env } = context;
  const url = new URL(request.url);
  const path =
    url.pathname === "/api" || url.pathname === "/api/"
      ? ""
      : url.pathname.startsWith("/api/")
        ? url.pathname.slice("/api/".length).replace(/\/+$/u, "")
        : null;
  if (path === null) return error(404, "Rota não encontrada.");
  const method = request.method.toUpperCase();
  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: { ...jsonHeaders, Allow: "GET, POST, OPTIONS" },
    });
  }
  if (path === "" && method === "GET") {
    return json({ status: "ok", service: "Sulver Design API" });
  }
  if (path === "healthz" && method === "GET") {
    return json({ status: "ok" });
  }
  if (path === "chat/conversations" && method === "POST") {
    return startConversation(request, env);
  }
  if (path === "chat/messages" && method === "POST") {
    return sendChatMessage(request, env);
  }
  if (path === "quote-requests" && method === "POST") {
    return saveQuoteRequest(request, env);
  }
  if (path === "analytics/events" && method === "POST") {
    return recordAnalytics(request, env);
  }
  if (path === "admin/session" && method === "GET") {
    return getSession(request, env);
  }
  if (path === "admin/login" && method === "POST") {
    return login(request, env);
  }
  if (path === "admin/logout" && method === "POST") {
    return logout(request, env);
  }
  if (path === "admin/dashboard" && method === "GET") {
    return adminDashboard(request, env);
  }
  if (path === "admin/contacts" && method === "GET") {
    return adminContacts(request, env);
  }

  const respondedMatch = path.match(/^admin\/contacts\/([^/]+)\/responded$/u);
  if (respondedMatch && method === "POST") {
    let id = respondedMatch[1] ?? "";
    try {
      id = decodeURIComponent(id);
    } catch {
      return error(404, "Pedido não encontrado.");
    }
    return markContactResponded(request, env, id);
  }

  if (path === "admin/conversations" && method === "GET") {
    return adminConversations(request, env);
  }
  const conversationMatch = path.match(/^admin\/conversations\/([^/]+)$/u);
  if (conversationMatch && method === "GET") {
    let id = conversationMatch[1] ?? "";
    try {
      id = decodeURIComponent(id);
    } catch {
      return error(404, "Conversa não encontrada.");
    }
    return adminConversation(request, env, id);
  }

  return error(404, "Rota não encontrada.", { Allow: "GET, POST, OPTIONS" });
}

export const onRequest: PagesFunction = async (context) => {
  try {
    return await dispatch(context);
  } catch (caught) {
    console.error(
      "Cloudflare API request failed",
      caught instanceof Error ? caught.name : "unknown error",
    );
    return error(500, "Não foi possível concluir a solicitação.");
  }
};

export { safeAnaFallback };
