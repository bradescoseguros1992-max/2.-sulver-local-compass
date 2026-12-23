import type { SulverCloudflareEnv } from "./types";

const COOKIE_NAME = "sulver_admin";
const SESSION_TTL_SECONDS = 30 * 60;
const encoder = new TextEncoder();

export type AdminSession = {
  csrfToken: string;
  expiresAt: number;
};

export function adminPasswordReady(env: SulverCloudflareEnv): boolean {
  const password = env.ADMIN_PASSWORD ?? "";
  return Array.from(password).length >= 14;
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/u, "");
}

function decodeBase64Url(value: string): Uint8Array | null {
  try {
    const base64 = value.replaceAll("-", "+").replaceAll("_", "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    return Uint8Array.from(atob(padded), (character) =>
      character.charCodeAt(0),
    );
  } catch {
    return null;
  }
}

async function hmacKey(password: string): Promise<CryptoKey> {
  const material = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(`sulver-admin-session:${password}`),
  );
  return crypto.subtle.importKey(
    "raw",
    material,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

async function sign(payload: string, password: string): Promise<Uint8Array> {
  const signature = await crypto.subtle.sign(
    "HMAC",
    await hmacKey(password),
    encoder.encode(payload),
  );
  return new Uint8Array(signature);
}

function bytesEqual(left: Uint8Array, right: Uint8Array): boolean {
  let difference = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    difference |= (left[index] ?? 0) ^ (right[index] ?? 0);
  }
  return difference === 0;
}

export async function passwordMatches(
  candidate: string,
  configured: string,
): Promise<boolean> {
  const [left, right] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(candidate)),
    crypto.subtle.digest("SHA-256", encoder.encode(configured)),
  ]);
  return bytesEqual(new Uint8Array(left), new Uint8Array(right));
}

export async function createAdminSession(
  password: string,
): Promise<{ session: AdminSession; token: string }> {
  const session = {
    csrfToken: crypto.randomUUID(),
    expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000,
  };
  const payload = encodeBase64Url(encoder.encode(JSON.stringify(session)));
  const token = `${payload}.${encodeBase64Url(await sign(payload, password))}`;
  return { session, token };
}

function getCookie(request: Request): string | null {
  const header = request.headers.get("Cookie") ?? "";
  for (const item of header.split(";")) {
    const [name, ...parts] = item.trim().split("=");
    if (name === COOKIE_NAME) return parts.join("=") || null;
  }
  return null;
}

export async function readAdminSession(
  request: Request,
  password: string,
): Promise<AdminSession | null> {
  const token = getCookie(request);
  if (!token) return null;
  const separator = token.lastIndexOf(".");
  if (separator < 1) return null;

  const payload = token.slice(0, separator);
  const suppliedSignature = decodeBase64Url(token.slice(separator + 1));
  if (!suppliedSignature) return null;

  const expectedSignature = await sign(payload, password);
  if (!bytesEqual(suppliedSignature, expectedSignature)) return null;

  const payloadBytes = decodeBase64Url(payload);
  if (!payloadBytes) return null;
  try {
    const session = JSON.parse(
      new TextDecoder().decode(payloadBytes),
    ) as AdminSession;
    if (
      typeof session.csrfToken !== "string" ||
      typeof session.expiresAt !== "number" ||
      session.expiresAt <= Date.now()
    ) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function adminSessionCookie(request: Request, token: string): string {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE_NAME}=${token}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
}

export function expiredAdminSessionCookie(request: Request): string {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE_NAME}=; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=0${secure}`;
}

export function csrfMatches(request: Request, session: AdminSession): boolean {
  const provided = request.headers.get("X-CSRF-Token") ?? "";
  return (
    provided.length > 0 &&
    bytesEqual(encoder.encode(provided), encoder.encode(session.csrfToken))
  );
}
