export interface KVNamespaceLike {
  get<T = unknown>(key: string, options: { type: "json" }): Promise<T | null>;
  put(
    key: string,
    value: string,
    options?: { expirationTtl?: number },
  ): Promise<void>;
  delete(key: string): Promise<void>;
  list(options: { prefix: string; limit?: number; cursor?: string }): Promise<{
    keys: Array<{ name: string }>;
    list_complete: boolean;
    cursor?: string;
  }>;
}

export interface SulverCloudflareEnv {
  ADMIN_PASSWORD?: string;
  GEMINI_API_KEY?: string;
  SULVER_KV?: KVNamespaceLike;
}

export interface PagesFunctionContext {
  request: Request;
  env: SulverCloudflareEnv;
}

export type PagesFunction = (
  context: PagesFunctionContext,
) => Response | Promise<Response>;
