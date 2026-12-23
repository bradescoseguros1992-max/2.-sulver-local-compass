import { createServerFn } from "@tanstack/react-start";
import { quoteSchema } from "./quote.schema";

export const submitQuote = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => quoteSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("quote_requests").insert({
      name: data.name,
      phone: data.phone,
      email: data.email,
      business_type: data.businessType || null,
      message: data.message || null,
    });
    if (error) {
      console.error("quote insert failed", error);
      throw new Error("Não foi possível enviar agora. Tente novamente.");
    }
    return { ok: true as const };
  });
