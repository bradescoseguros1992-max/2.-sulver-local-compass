// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { onRequest } from "../../../../cloudflare/api";
import type { KVNamespaceLike, SulverCloudflareEnv } from "../../../../cloudflare/types";

class MemoryKV implements KVNamespaceLike {
  readonly values = new Map<string, string>();

  async get<T = unknown>(key: string, _options: { type: "json" }): Promise<T | null> {
    const value = this.values.get(key);
    return value === undefined ? null : (JSON.parse(value) as T);
  }

  async put(key: string, value: string): Promise<void> {
    this.values.set(key, value);
  }

  async delete(key: string): Promise<void> {
    this.values.delete(key);
  }

  async list(options: { prefix: string; limit?: number; cursor?: string }): Promise<{
    keys: Array<{ name: string }>;
    list_complete: boolean;
    cursor?: string;
  }> {
    const matching = [...this.values.keys()].filter((key) => key.startsWith(options.prefix)).sort();
    const start = options.cursor ? Number(options.cursor) : 0;
    const end = Math.min(start + (options.limit ?? 1000), matching.length);
    const keys = matching.slice(start, end).map((name) => ({ name }));
    if (end >= matching.length) return { keys, list_complete: true };
    return { keys, list_complete: false, cursor: String(end) };
  }
}

const ADMIN_PASSWORD = "test-admin-password-long-enough";
const ORIGIN = "https://sulver.test";

function makeEnv(kv = new MemoryKV(), extra: Partial<SulverCloudflareEnv> = {}) {
  return {
    env: {
      ADMIN_PASSWORD,
      SULVER_KV: kv,
      ...extra,
    },
    kv,
  };
}

function request(path: string, options: RequestInit = {}, env: SulverCloudflareEnv) {
  return onRequest({
    request: new Request(`${ORIGIN}${path}`, options),
    env,
  });
}

function postJson(body: unknown, headers: HeadersInit = {}) {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  };
}

async function login(env: SulverCloudflareEnv) {
  const response = await request(
    "/api/admin/login",
    postJson({ password: ADMIN_PASSWORD }, { Origin: ORIGIN }),
    env,
  );
  const payload = (await response.json()) as { csrfToken: string };
  const cookie = response.headers.get("Set-Cookie")?.split(";")[0] ?? "";
  return { response, cookie, csrfToken: payload.csrfToken };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Cloudflare Pages API", () => {
  it("stores quotes, chats, and private admin reporting in KV", async () => {
    const { env, kv } = makeEnv();
    const unauthorized = await request("/api/admin/contacts", {}, env);
    expect(unauthorized.status).toBe(401);

    const quoteResponse = await request(
      "/api/quote-requests",
      postJson({
        name: "Pessoa de Teste",
        phone: "(11) 91234-5678",
        email: "lead@example.test",
        businessType: "Restaurante",
        message: "Quero um cardápio digital",
      }),
      env,
    );
    expect(quoteResponse.status).toBe(201);

    await request(
      "/api/analytics/events",
      postJson({ eventName: "page_view", pagePath: "/orcamento" }),
      env,
    );
    await request(
      "/api/analytics/events",
      postJson({ eventName: "chat_opened", pagePath: "/" }),
      env,
    );

    const chatStart = await request("/api/chat/conversations", postJson({}), env);
    expect(chatStart.status).toBe(201);
    const { conversationId } = (await chatStart.json()) as {
      conversationId: string;
    };

    const { response: loginResponse, cookie, csrfToken } = await login(env);
    expect(loginResponse.status).toBe(200);
    expect(cookie).toContain("sulver_admin=");
    expect(loginResponse.headers.get("Set-Cookie")).toContain("HttpOnly");

    const session = await request("/api/admin/session", { headers: { Cookie: cookie } }, env);
    expect(session.status).toBe(200);

    const dashboard = await request("/api/admin/dashboard", { headers: { Cookie: cookie } }, env);
    expect(dashboard.status).toBe(200);
    expect(await dashboard.json()).toEqual({
      visits30d: 1,
      interactions30d: 1,
      conversations: 1,
      quoteRequests: 1,
      openContacts: 1,
    });

    const contacts = await request("/api/admin/contacts", { headers: { Cookie: cookie } }, env);
    const contactPayload = (await contacts.json()) as {
      contacts: Array<{ id: string; respondedAt: string | null }>;
    };
    expect(contactPayload.contacts).toHaveLength(1);
    expect(contactPayload.contacts[0]?.respondedAt).toBeNull();

    const responded = await request(
      `/api/admin/contacts/${contactPayload.contacts[0]?.id}/responded`,
      postJson({}, { Cookie: cookie, Origin: ORIGIN, "X-CSRF-Token": csrfToken }),
      env,
    );
    expect(responded.status).toBe(200);

    const summaries = await request(
      "/api/admin/conversations",
      { headers: { Cookie: cookie } },
      env,
    );
    expect(summaries.status).toBe(200);
    expect((await summaries.json()).conversations).toHaveLength(1);

    const details = await request(
      `/api/admin/conversations/${conversationId}`,
      { headers: { Cookie: cookie } },
      env,
    );
    expect(details.status).toBe(200);
    expect((await details.json()).conversation.messages).toHaveLength(1);

    const updatedDashboard = await request(
      "/api/admin/dashboard",
      { headers: { Cookie: cookie } },
      env,
    );
    expect((await updatedDashboard.json()).openContacts).toBe(0);

    const statsValue = [...kv.values.entries()].find(([key]) => key.startsWith("stats:"))?.[1];
    expect(statsValue).toBeTruthy();
    expect(statsValue).not.toContain("Pessoa de Teste");
    expect(statsValue).not.toContain("lead@example.test");

    const logout = await request(
      "/api/admin/logout",
      postJson({}, { Cookie: cookie, Origin: ORIGIN, "X-CSRF-Token": csrfToken }),
      env,
    );
    expect(logout.status).toBe(200);
    expect(logout.headers.get("Set-Cookie")).toContain("Max-Age=0");
    const expiredSession = await request("/api/admin/session", {}, env);
    expect(expiredSession.status).toBe(401);
  });

  it("keeps Ana within scope when Gemini has no key and saves the transcript", async () => {
    const { env } = makeEnv();
    const start = await request("/api/chat/conversations", postJson({}), env);
    const { conversationId } = (await start.json()) as { conversationId: string };

    const message = await request(
      "/api/chat/messages",
      postJson({ conversationId, message: "Quem ganhou a eleição?" }),
      env,
    );
    expect(message.status).toBe(200);
    expect((await message.json()).reply).toContain("Sulver Design");

    const { cookie } = await login(env);
    const details = await request(
      `/api/admin/conversations/${conversationId}`,
      { headers: { Cookie: cookie } },
      env,
    );
    const { conversation } = (await details.json()) as {
      conversation: { messages: Array<{ role: string; content: string }> };
    };
    expect(conversation.messages.map((item) => item.role)).toEqual([
      "assistant",
      "user",
      "assistant",
    ]);
    expect(conversation.messages[1]?.content).toBe("Quem ganhou a eleição?");
    expect(conversation.messages[2]?.content).toContain("orçamento");
  });

  it("calls the requested Gemini model with the strict Ana instructions", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: "Posso ajudar com seu app." }] } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { env } = makeEnv(new MemoryKV(), { GEMINI_API_KEY: "test-gemini-key" });
    const start = await request("/api/chat/conversations", postJson({}), env);
    const { conversationId } = (await start.json()) as { conversationId: string };

    const message = await request(
      "/api/chat/messages",
      postJson({ conversationId, message: "Preciso de um website" }),
      env,
    );

    expect(message.status).toBe(200);
    expect((await message.json()).reply).toBe("Posso ajudar com seu app.");
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("gemini-3.5-flash-lite:generateContent");
    expect(url).not.toContain("test-gemini-key");
    expect(new Headers(init.headers).get("x-goog-api-key")).toBe("test-gemini-key");
    const payload = JSON.parse(String(init.body)) as {
      system_instruction: { parts: Array<{ text: string }> };
    };
    expect(payload.system_instruction.parts[0]?.text).toContain(
      "Seu único assunto permitido é a Sulver Design",
    );
  });

  it("fails closed when the admin password or KV binding is missing", async () => {
    const noPassword = await request("/api/admin/session", {}, {});
    expect(noPassword.status).toBe(503);

    const noKv = await request(
      "/api/quote-requests",
      postJson({
        name: "Pessoa de Teste",
        phone: "11912345678",
        email: "lead@example.test",
      }),
      { ADMIN_PASSWORD },
    );
    expect(noKv.status).toBe(503);
  });
});
