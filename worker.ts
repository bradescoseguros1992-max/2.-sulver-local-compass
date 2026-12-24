import { onRequest } from "./cloudflare/api";

export default {
  async fetch(request: Request, env: any, ctx: any): Promise<Response> {
    const url = new URL(request.url);

    // Qualquer rota /api vai para a API da Ana (Gemini) e do /painel-sulver
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return await onRequest({
        request,
        env,
        params: {},
        waitUntil: ctx.waitUntil.bind(ctx),
        passThroughOnException: ctx.passThroughOnException.bind(ctx),
        next: () => env.ASSETS.fetch(request),
        data: {},
      } as any);
    }

    // Todas as demais rotas servem o site React (SPA)
    return env.ASSETS.fetch(request);
  },
};
