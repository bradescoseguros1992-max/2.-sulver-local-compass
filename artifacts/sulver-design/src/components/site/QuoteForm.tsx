import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatPhoneBR, quoteSchema } from "@/lib/quote.schema";
import { trackSiteEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

const businessTypes = [
  "Delivery / Restaurante",
  "Salão / Barbearia",
  "Oficina / Borracharia",
  "Outro",
];

type Errors = Partial<Record<"name" | "phone" | "email" | "message", string>>;

const fieldClass =
  "h-12 rounded-xl border-glass-border bg-glass text-base placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-primary-glow";

export function QuoteForm() {
  const [values, setValues] = useState({
    name: "",
    phone: "",
    email: "",
    businessType: "",
    message: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [serverError, setServerError] = useState("");

  const set = (k: keyof typeof values, v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k as keyof Errors]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = quoteSchema.safeParse(values);
    if (!parsed.success) {
      const next: Errors = {};
      parsed.error.issues.forEach((i) => {
        const key = i.path[0] as keyof Errors;
        if (!next[key]) next[key] = i.message;
      });
      setErrors(next);
      return;
    }
    setStatus("sending");
    setServerError("");
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/quote-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!response.ok) {
        throw new Error("Quote request was rejected");
      }
      trackSiteEvent("quote_request_submitted");
      setStatus("done");
    } catch {
      setStatus("error");
      setServerError("Não conseguimos enviar agora. Tente novamente em instantes.");
    }
  }

  if (status === "done") {
    return (
      <div className="glass-strong flex flex-col items-center rounded-3xl px-6 py-14 text-center animate-in fade-in zoom-in-95">
        <div className="relative mb-6">
          <span className="absolute inset-0 rounded-full bg-accent/40 animate-pulse-ring" />
          <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <CheckCircle2 className="h-10 w-10" />
          </span>
        </div>
        <h3 className="text-2xl font-bold sm:text-3xl">
          Recebemos seu pedido, {values.name.split(" ")[0]}! 🎉
        </h3>
        <p className="mt-3 max-w-md text-muted-foreground">
          Obrigado pelo interesse! Logo entraremos em contato pelo telefone ou e-mail informado.
        </p>
        <Button
          variant="glass"
          size="lg"
          className="mt-8"
          onClick={() => {
            setValues({ name: "", phone: "", email: "", businessType: "", message: "" });
            setStatus("idle");
          }}
        >
          Enviar outro pedido
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="glass-strong space-y-5 rounded-3xl p-6 sm:p-8">
      <div className="space-y-2">
        <Label htmlFor="name">Nome *</Label>
        <Input
          id="name"
          autoComplete="name"
          placeholder="Seu nome completo"
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          aria-invalid={!!errors.name}
          className={fieldClass}
          maxLength={100}
        />
        {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="phone">Telefone / WhatsApp *</Label>
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(11) 91234-5678"
            value={values.phone}
            onChange={(e) => set("phone", formatPhoneBR(e.target.value))}
            aria-invalid={!!errors.phone}
            className={fieldClass}
          />
          {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">E-mail *</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="voce@empresa.com"
            value={values.email}
            onChange={(e) => set("email", e.target.value)}
            aria-invalid={!!errors.email}
            className={fieldClass}
            maxLength={255}
          />
          {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Tipo de negócio</legend>
        <div className="flex flex-wrap gap-2 pt-1">
          {businessTypes.map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => set("businessType", values.businessType === t ? "" : t)}
              className={cn(
                "rounded-full border px-4 py-2 text-sm transition-all",
                values.businessType === t
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-glass-border bg-glass text-muted-foreground hover:text-foreground",
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="message">Conte um pouco sobre o projeto (opcional)</Label>
        <Textarea
          id="message"
          rows={4}
          placeholder="Ex.: quero um cardápio digital com pedidos pelo WhatsApp..."
          value={values.message}
          onChange={(e) => set("message", e.target.value)}
          className="rounded-xl border-glass-border bg-glass text-base placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-primary-glow"
          maxLength={1000}
        />
        {errors.message && <p className="text-sm text-destructive">{errors.message}</p>}
      </div>

      {serverError && <p className="text-sm text-destructive">{serverError}</p>}

      <Button
        type="submit"
        variant="hero"
        size="xl"
        className="w-full"
        disabled={status === "sending"}
      >
        {status === "sending" ? (
          <>
            <Loader2 className="animate-spin" /> Enviando...
          </>
        ) : (
          <>
            Solicitar Orçamento <Send />
          </>
        )}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Resposta sem compromisso. Seus dados ficam só com a gente.
      </p>
    </form>
  );
}
