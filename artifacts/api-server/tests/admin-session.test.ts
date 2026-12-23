import type { Request } from "express";
import express from "express";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import adminRouter from "../src/routes/admin";
import {
  createAdminSession,
  getAdminConfiguration,
  readAdminSession,
  safeStringEqual,
} from "../src/lib/admin-session";

const originalEnvironment = {
  email: process.env["SULVER_ADMIN_EMAIL"],
  password: process.env["SULVER_ADMIN_PASSWORD"],
  sessionSecret: process.env["SESSION_SECRET"],
};
const app = express();
let server: ReturnType<typeof app.listen>;
let baseUrl = "";

app.use(express.json());
app.use("/api", adminRouter);

beforeAll(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string")
        throw new Error("Test server did not start");
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

beforeEach(() => {
  process.env["SULVER_ADMIN_EMAIL"] = "admin@example.test";
  process.env["SULVER_ADMIN_PASSWORD"] = "a-strong-test-password";
  process.env["SESSION_SECRET"] = "test-session-secret";
});

afterEach(() => {
  if (originalEnvironment.email === undefined)
    delete process.env["SULVER_ADMIN_EMAIL"];
  else process.env["SULVER_ADMIN_EMAIL"] = originalEnvironment.email;
  if (originalEnvironment.password === undefined)
    delete process.env["SULVER_ADMIN_PASSWORD"];
  else process.env["SULVER_ADMIN_PASSWORD"] = originalEnvironment.password;
  if (originalEnvironment.sessionSecret === undefined)
    delete process.env["SESSION_SECRET"];
  else process.env["SESSION_SECRET"] = originalEnvironment.sessionSecret;
});

describe("admin sessions", () => {
  it("rejects a password shorter than the configured minimum", () => {
    process.env["SULVER_ADMIN_PASSWORD"] = "too-short";
    expect(getAdminConfiguration()).toBeNull();
  });

  it("accepts a valid signed session cookie", () => {
    const configuration = getAdminConfiguration();
    expect(configuration).not.toBeNull();
    if (!configuration) throw new Error("Test configuration was not created");

    const { session, token } = createAdminSession(
      configuration.email,
      configuration.sessionSecret,
    );
    const request = {
      headers: { cookie: `other=value; sulver_admin=${token}` },
    } as Request;

    expect(readAdminSession(request, configuration)).toEqual(session);
  });

  it("rejects a tampered session cookie and compares strings safely", () => {
    const configuration = getAdminConfiguration();
    expect(configuration).not.toBeNull();
    if (!configuration) throw new Error("Test configuration was not created");

    const { token } = createAdminSession(
      configuration.email,
      configuration.sessionSecret,
    );
    const tamperedToken = `${token.slice(0, -1)}${token.endsWith("a") ? "b" : "a"}`;
    const request = {
      headers: { cookie: `sulver_admin=${tamperedToken}` },
    } as Request;

    expect(readAdminSession(request, configuration)).toBeNull();
    expect(safeStringEqual("same", "same")).toBe(true);
    expect(safeStringEqual("same", "different")).toBe(false);
  });

  it("serves the login routes instead of returning 404", async () => {
    const sessionResponse = await fetch(`${baseUrl}/api/admin/session`);
    expect(sessionResponse.status).toBe(401);

    const loginResponse = await fetch(`${baseUrl}/api/admin/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "ADMIN@example.test",
        password: "a-strong-test-password",
      }),
    });
    expect(loginResponse.status).toBe(200);
    expect(loginResponse.headers.get("set-cookie")).toContain("HttpOnly");
    expect(loginResponse.headers.get("set-cookie")).toContain("Secure");

    const login = (await loginResponse.json()) as { csrfToken: string };
    const cookie = loginResponse.headers.get("set-cookie")?.split(";")[0];
    expect(cookie).toBeTruthy();

    const authenticatedSession = await fetch(`${baseUrl}/api/admin/session`, {
      headers: { cookie: cookie ?? "" },
    });
    expect(authenticatedSession.status).toBe(200);
    expect(await authenticatedSession.json()).toEqual({
      authenticated: true,
      csrfToken: login.csrfToken,
    });

    const deniedLogout = await fetch(`${baseUrl}/api/admin/logout`, {
      method: "POST",
      headers: { cookie: cookie ?? "", "content-type": "application/json" },
      body: "{}",
    });
    expect(deniedLogout.status).toBe(403);

    const logout = await fetch(`${baseUrl}/api/admin/logout`, {
      method: "POST",
      headers: {
        cookie: cookie ?? "",
        "content-type": "application/json",
        "x-csrf-token": login.csrfToken,
      },
      body: "{}",
    });
    expect(logout.status).toBe(200);
    expect(logout.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("returns a clear setup response when credentials are missing", async () => {
    process.env["SULVER_ADMIN_PASSWORD"] = "";
    const response = await fetch(`${baseUrl}/api/admin/session`);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: "A configuração do acesso administrativo não foi concluída.",
    });
  });

  it("explains the minimum password length without exposing the value", async () => {
    process.env["SULVER_ADMIN_PASSWORD"] = "too-short";
    const response = await fetch(`${baseUrl}/api/admin/session`);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: "A senha administrativa precisa ter pelo menos 14 caracteres.",
    });
  });
});
