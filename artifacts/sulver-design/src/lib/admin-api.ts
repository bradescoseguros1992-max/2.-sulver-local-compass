import { usesPasswordOnlyAdminLogin } from "@/lib/api-mode";

export type AdminSession = {
  authenticated: true;
  csrfToken: string;
};

export type DashboardSummary = {
  visits30d: number;
  interactions30d: number;
  conversations: number;
  quoteRequests: number;
  openContacts: number;
};

export type AdminContact = {
  id: string | number;
  name: string;
  phone: string;
  email: string;
  businessType: string | null;
  message: string | null;
  createdAt: string;
  respondedAt: string | null;
};

export type AdminConversationSummary = {
  id: string;
  createdAt: string;
  lastMessageAt: string;
  lastMessage: string;
  messageCount: number;
};

export type AdminMessage = {
  id: number;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

export type AdminConversation = {
  id: string;
  createdAt: string;
  messages: AdminMessage[];
};

const apiUrl = (path: string) => {
  const base = import.meta.env.BASE_URL || "/";
  return `${base.replace(/\/?$/, "/")}api/admin/${path.replace(/^\//, "")}`;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    credentials: "same-origin",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let serverMessage = "";
    try {
      const payload = (await response.json()) as { error?: unknown };
      if (typeof payload.error === "string") serverMessage = payload.error;
    } catch {
      // Some hosting errors return an HTML or empty body instead of JSON.
    }
    const message =
      serverMessage ||
      (response.status === 401
        ? "Sua sessão expirou. Entre novamente para continuar."
        : `Não foi possível concluir a solicitação (${response.status}).`);
    throw Object.assign(new Error(message), { status: response.status });
  }

  return response.json() as Promise<T>;
}

export const getAdminSession = () => request<AdminSession>("session");

export const loginAdmin = (email: string, password: string) =>
  request<AdminSession>("login", {
    method: "POST",
    body: JSON.stringify(usesPasswordOnlyAdminLogin ? { password } : { email, password }),
  });

export const logoutAdmin = (csrfToken: string) =>
  request<{ ok: true }>("logout", {
    method: "POST",
    headers: { "X-CSRF-Token": csrfToken },
  });

export const getDashboardSummary = () => request<DashboardSummary>("dashboard");

export const getAdminContacts = () => request<{ contacts: AdminContact[] }>("contacts");

export const markContactResponded = (id: string | number, csrfToken: string) =>
  request<{ contact: AdminContact }>(`contacts/${encodeURIComponent(String(id))}/responded`, {
    method: "POST",
    body: JSON.stringify({}),
    headers: { "X-CSRF-Token": csrfToken },
  });

export const getAdminConversations = () =>
  request<{ conversations: AdminConversationSummary[] }>("conversations");

export const getAdminConversation = (id: string) =>
  request<{ conversation: AdminConversation }>(`conversations/${encodeURIComponent(id)}`);
