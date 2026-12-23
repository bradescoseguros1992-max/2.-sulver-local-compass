import { createFileRoute } from "@tanstack/react-router";
import { Clock, MessageSquare, ShieldCheck } from "lucide-react";
import { QuoteForm } from "@/components/site/QuoteForm";
import { Reveal } from "@/components/site/Reveal";

export const Route = createFileRoute("/orcamento")({
  head: () => ({
    meta: [
      { title: "Solicitar Orçamento — Sulver Design" },
      {
        name: "description",
        content:
          "Peça um orçamento gratuito para o aplicativo do seu negócio: delivery, salão, oficina ou borracharia.",
      },
      { property: "og:title", content: "Solicitar Orçamento — Sulver Design" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:description",
        content: "Orçamento sem compromisso para o app do seu negócio local.",
      },
    ],
  }),
  component: Orcamento,
});

const perks = [
  { icon: Clock, title: "Rápido", text: "Leva menos de 1 minuto para preencher." },
  {
    icon: MessageSquare,
    title: "Atendimento humano",
    text: "Falamos com você pelo canal que preferir.",
  },
  { icon: ShieldCheck, title: "Sem compromisso", text: "Você só fecha se fizer sentido." },
];

function Orcamento() {
  return (
    <section className="px-4 pb-20 pt-32 sm:pt-40">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <Reveal>
            <p className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-accent">
              Orçamento
            </p>
            <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">
              Vamos tirar o seu app <span className="text-gradient">do papel?</span>
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">
              Preencha os dados e receba uma proposta personalizada para o seu negócio.
            </p>
          </Reveal>
          <div className="mt-10 space-y-4">
            {perks.map((p, i) => (
              <Reveal key={p.title} delay={100 + i * 100}>
                <div className="glass flex items-start gap-4 rounded-2xl p-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-primary text-primary-foreground">
                    <p.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-display font-semibold">{p.title}</h2>
                    <p className="text-sm text-muted-foreground">{p.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
        <Reveal delay={150}>
          <QuoteForm />
        </Reveal>
      </div>
    </section>
  );
}
