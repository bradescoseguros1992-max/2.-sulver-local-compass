import { createClient } from "@supabase/supabase-js";
import { Router, type IRouter } from "express";
import { SubmitQuoteRequestBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/quote-requests", async (req, res) => {
  const parsed = SubmitQuoteRequestBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Confira os dados do formulário." });
  }

  const supabaseUrl = process.env["SUPABASE_URL"];
  const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!supabaseUrl || !serviceRoleKey) {
    req.log.error("Supabase server configuration is missing");
    return res.status(500).json({ error: "Não foi possível enviar o pedido agora." });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const cleanName = parsed.data.name.trim();
  const cleanPhone = parsed.data.phone.trim();
  const cleanEmail = parsed.data.email.trim();
  const phoneDigits = cleanPhone.replace(/\D/g, "");
  const normalized = SubmitQuoteRequestBody.safeParse({
    ...parsed.data,
    name: cleanName,
    phone: cleanPhone,
    email: cleanEmail,
  });
  if (
    !normalized.success ||
    cleanName.length < 2 ||
    phoneDigits.length < 10 ||
    phoneDigits.length > 13
  ) {
    return res.status(400).json({ error: "Confira os dados do formulário." });
  }

  const { name, phone, email, businessType, message } = normalized.data;
  const { error } = await supabase.from("quote_requests").insert({
    name: cleanName,
    phone: cleanPhone,
    email: cleanEmail,
    business_type: businessType?.trim() || null,
    message: message?.trim() || null,
  });

  if (error) {
    req.log.error({ err: error }, "Failed to store quote request");
    return res.status(500).json({ error: "Não foi possível enviar o pedido agora." });
  }

  return res.status(201).json({ ok: true });
});

export default router;
