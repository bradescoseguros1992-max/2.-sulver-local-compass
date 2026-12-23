const apiMode = import.meta.env["VITE_SULVER_API_MODE"] ?? "replit";

export const usesRemoteServiceApi = apiMode === "php" || apiMode === "cloudflare";
export const usesPasswordOnlyAdminLogin = apiMode === "php" || apiMode === "cloudflare";
export const supportsRespondedContactAction = apiMode === "php" || apiMode === "cloudflare";
