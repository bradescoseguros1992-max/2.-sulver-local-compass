import { createClient } from "@supabase/supabase-js";
import { Router, type IRouter, type Request, type Response } from "express";
import {
  AdminLoginBody,
  AdminLoginResponse,
  AdminLogoutResponse,
  GetAdminContactsResponse,
  GetAdminConversationParams,
  GetAdminConversationsResponse,
  GetAdminDashboardResponse,
  GetAdminSessionResponse,
} from "@workspace/api-zod";
import {
  clearAdminSessionCookie,
  createAdminSession,
  getAdminConfigurationStatus,
  readAdminSession,
  safeStringEqual,
  setAdminSessionCookie,
  type AdminConfiguration,
  type AdminSession,
} from "../lib/admin-session";

const router: IRouter = Router();

function sendError(response: Response, status: number, error: string): void {
  response.status(status).json({ error });
}

function requireConfiguration(response: Response): AdminConfiguration | null {
  const { configuration, issue } = getAdminConfigurationStatus();
  if (configuration) return configuration;

  const message =
    issue === "short-password"
      ? "A senha administrativa precisa ter pelo menos 14 caracteres."
      : "A configuração do acesso administrativo não foi concluída.";
  sendError(response, 503, message);
  return null;
}

function requireAdmin(
  request: Request,
  response: Response,
): AdminSession | null {
  const configuration = requireConfiguration(response);
  if (!configuration) return null;

  const session = readAdminSession(request, configuration);
  if (!session) {
    sendError(response, 401, "Autenticação necessária.");
    return null;
  }
  return session;
}

function getSupabaseAdmin() {
  const url = process.env["SUPABASE_URL"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !serviceRoleKey) return null;

  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function requireCsrf(
  request: Request,
  response: Response,
  session: AdminSession,
): boolean {
  const token = request.get("x-csrf-token") ?? "";
  if (!token || !safeStringEqual(token, session.csrfToken)) {
    sendError(
      response,
      403,
      "A solicitação expirou. Atualize a página e tente novamente.",
    );
    return false;
  }
  return true;
}

router.get("/admin/session", (request, response): void => {
  const configuration = requireConfiguration(response);
  if (!configuration) return;

  const session = readAdminSession(request, configuration);
  if (!session) {
    sendError(response, 401, "Autenticação necessária.");
    return;
  }
  response.json(
    GetAdminSessionResponse.parse({
      authenticated: true,
      csrfToken: session.csrfToken,
    }),
  );
});

router.post("/admin/login", (request, response): void => {
  const configuration = requireConfiguration(response);
  if (!configuration) return;

  const parsed = AdminLoginBody.safeParse(request.body);
  if (!parsed.success) {
    sendError(response, 400, "Informe o e-mail e uma senha válida.");
    return;
  }

  if (
    !safeStringEqual(
      parsed.data.email.trim().toLowerCase(),
      configuration.email,
    ) ||
    !safeStringEqual(parsed.data.password, configuration.password)
  ) {
    sendError(response, 401, "E-mail ou senha incorretos.");
    return;
  }

  const { session, token } = createAdminSession(
    configuration.email,
    configuration.sessionSecret,
  );
  setAdminSessionCookie(response, token);
  response.json(
    AdminLoginResponse.parse({
      authenticated: true,
      csrfToken: session.csrfToken,
    }),
  );
});

router.post("/admin/logout", (request, response): void => {
  const session = requireAdmin(request, response);
  if (!session || !requireCsrf(request, response, session)) return;
  clearAdminSessionCookie(response);
  response.json(AdminLogoutResponse.parse({ ok: true }));
});

router.get("/admin/dashboard", async (request, response): Promise<void> => {
  if (!requireAdmin(request, response)) return;
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    sendError(response, 503, "O banco do site ainda não está configurado.");
    return;
  }

  const { count, error } = await supabase
    .from("quote_requests")
    .select("id", { count: "exact", head: true });
  if (error) {
    request.log.error(
      { err: error },
      "Failed to load admin quote request count",
    );
    sendError(response, 500, "Não foi possível carregar os pedidos agora.");
    return;
  }

  const quoteRequests = count ?? 0;
  response.json(
    GetAdminDashboardResponse.parse({
      visits30d: 0,
      interactions30d: 0,
      conversations: 0,
      quoteRequests,
      openContacts: quoteRequests,
    }),
  );
});

router.get("/admin/contacts", async (request, response): Promise<void> => {
  if (!requireAdmin(request, response)) return;
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    sendError(response, 503, "O banco do site ainda não está configurado.");
    return;
  }

  const { data, error } = await supabase
    .from("quote_requests")
    .select("id, name, phone, email, business_type, message, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) {
    request.log.error({ err: error }, "Failed to load admin quote requests");
    sendError(response, 500, "Não foi possível carregar os contatos agora.");
    return;
  }

  response.json(
    GetAdminContactsResponse.parse({
      contacts: (data ?? []).map((contact) => ({
        id: contact.id,
        name: contact.name,
        phone: contact.phone,
        email: contact.email,
        businessType: contact.business_type,
        message: contact.message,
        createdAt: contact.created_at,
        respondedAt: null,
      })),
    }),
  );
});

router.get("/admin/conversations", (request, response): void => {
  if (!requireAdmin(request, response)) return;
  response.json(GetAdminConversationsResponse.parse({ conversations: [] }));
});

router.get("/admin/conversations/:id", (request, response): void => {
  if (!requireAdmin(request, response)) return;
  const parsed = GetAdminConversationParams.safeParse(request.params);
  if (!parsed.success) {
    sendError(response, 404, "Conversa não encontrada.");
    return;
  }
  sendError(response, 404, "Conversa não encontrada.");
});

export default router;
