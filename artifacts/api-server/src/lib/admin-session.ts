import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";

const COOKIE_NAME = "sulver_admin";
const COOKIE_PATH = "/api/admin";
const SESSION_TTL_SECONDS = 30 * 60;

export type AdminConfiguration = {
  email: string;
  password: string;
  sessionSecret: string;
};

export type AdminSession = {
  email: string;
  csrfToken: string;
  expiresAt: number;
};

export type AdminConfigurationIssue =
  | "missing-email"
  | "invalid-email"
  | "missing-password"
  | "short-password"
  | "missing-session-secret";

export function getAdminConfigurationStatus(): {
  configuration: AdminConfiguration | null;
  issue: AdminConfigurationIssue | null;
} {
  const email = process.env["SULVER_ADMIN_EMAIL"]?.trim().toLowerCase();
  const password = process.env["SULVER_ADMIN_PASSWORD"];
  const sessionSecret = process.env["SESSION_SECRET"];

  if (!email) return { configuration: null, issue: "missing-email" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { configuration: null, issue: "invalid-email" };
  if (!password) return { configuration: null, issue: "missing-password" };
  if (password.length < 14)
    return { configuration: null, issue: "short-password" };
  if (!sessionSecret)
    return { configuration: null, issue: "missing-session-secret" };

  return {
    configuration: { email, password, sessionSecret },
    issue: null,
  };
}

export function getAdminConfiguration(): AdminConfiguration | null {
  return getAdminConfigurationStatus().configuration;
}

export function safeStringEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) return false;
  return timingSafeEqual(leftBuffer, rightBuffer);
}

export function createAdminSessionToken(
  session: AdminSession,
  sessionSecret: string,
): string {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  const signature = createHmac("sha256", sessionSecret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${signature}`;
}

export function createAdminSession(
  email: string,
  sessionSecret: string,
): { session: AdminSession; token: string } {
  const session: AdminSession = {
    email,
    csrfToken: randomBytes(32).toString("base64url"),
    expiresAt: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  return { session, token: createAdminSessionToken(session, sessionSecret) };
}

export function readAdminSession(
  request: Request,
  configuration: AdminConfiguration,
): AdminSession | null {
  const rawCookie = request.headers.cookie;
  if (!rawCookie) return null;

  const token = rawCookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`))
    ?.slice(COOKIE_NAME.length + 1);
  if (!token) return null;

  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;

  const expectedSignature = createHmac("sha256", configuration.sessionSecret)
    .update(payload)
    .digest("base64url");
  if (!safeStringEqual(signature, expectedSignature)) return null;

  try {
    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as Partial<AdminSession>;
    if (
      typeof session.email !== "string" ||
      !safeStringEqual(session.email, configuration.email) ||
      typeof session.csrfToken !== "string" ||
      typeof session.expiresAt !== "number" ||
      session.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return session as AdminSession;
  } catch {
    return null;
  }
}

export function setAdminSessionCookie(response: Response, token: string): void {
  response.append(
    "Set-Cookie",
    `${COOKIE_NAME}=${token}; Path=${COOKIE_PATH}; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}`,
  );
}

export function clearAdminSessionCookie(response: Response): void {
  response.append(
    "Set-Cookie",
    `${COOKIE_NAME}=; Path=${COOKIE_PATH}; HttpOnly; Secure; SameSite=Strict; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`,
  );
}
