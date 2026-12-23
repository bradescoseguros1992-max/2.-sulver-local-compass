import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAdminSession, loginAdmin, markContactResponded } from "@/lib/admin-api";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("admin API client", () => {
  it("uses same-origin requests for session checks and email/password login", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ authenticated: true, csrfToken: "csrf-value" }),
    });

    await getAdminSession();
    await loginAdmin("admin@example.test", "a-long-private-password");

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/admin/session",
      expect.objectContaining({ credentials: "same-origin" }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/admin/login",
      expect.objectContaining({
        method: "POST",
        credentials: "same-origin",
        body: JSON.stringify({
          email: "admin@example.test",
          password: "a-long-private-password",
        }),
      }),
    );
  });

  it("uses password-only login and enables persisted actions in Cloudflare mode", async () => {
    vi.stubEnv("VITE_SULVER_API_MODE", "cloudflare");
    vi.resetModules();
    const [{ loginAdmin: cloudflareLogin }, cloudflareMode] = await Promise.all([
      import("@/lib/admin-api"),
      import("@/lib/api-mode"),
    ]);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ authenticated: true, csrfToken: "csrf-value" }),
    });

    await cloudflareLogin("ignored@example.test", "a-long-private-password");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/login",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ password: "a-long-private-password" }),
      }),
    );
    expect(cloudflareMode.usesRemoteServiceApi).toBe(true);
    expect(cloudflareMode.supportsRespondedContactAction).toBe(true);
  });

  it("sends the CSRF token and consumes the nested contact response", async () => {
    const contact = {
      id: 17,
      name: "Contato de teste",
      phone: "47999990000",
      email: "contato@example.com",
      businessType: null,
      message: null,
      createdAt: "2026-12-23T00:00:00Z",
      respondedAt: "2026-12-23T00:01:00Z",
    };
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ contact }) });

    const result = await markContactResponded(17, "csrf-value");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/contacts/17/responded",
      expect.objectContaining({
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": "csrf-value",
        },
      }),
    );
    expect(result.contact).toEqual(contact);
  });

  it("shows the server reason when the private admin setup is missing", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ error: "A senha administrativa ainda não foi configurada." }),
    });

    await expect(getAdminSession()).rejects.toThrow(
      "A senha administrativa ainda não foi configurada.",
    );
  });
});
