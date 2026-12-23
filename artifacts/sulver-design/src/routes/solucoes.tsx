import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
import { solutions } from "@/components/site/solutions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/solucoes")({
  head: () => ({
    meta: [
      { title: "Soluções e Aplicativos — Sulver Design" },
      {
        name: "description",
        content:
          "Conheça nossos apps: Cardápio Digital, Agendamento para Salões e Ordens de Serviço para Oficinas e Borracharias.",
      },
      { property: "og:title", content: "Soluções e Aplicativos — Sulver Design" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:description",
        content: "Apps prontos e personalizáveis para delivery, salões, oficinas e borracharias.",
      },
    ],
  }),
  component: Solucoes,
});

function Solucoes() {
  return (
    <section className="px-4 pb-20 pt-32 sm:pt-40">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="font-display text-sm font-semibold uppercase tracking-[0.25em] text-accent">
            Soluções / Aplicativos
          </p>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-6xl">
            Tecnologia que <span className="text-gradient">trabalha por você</span>
          </h1>
          <p className="mt-5 text-lg text-muted-foreground">
            Cada app é personalizado com a sua marca, funciona em qualquer celular e não precisa ser
            baixado na loja.
          </p>
        </Reveal>

        <div className="mt-20 space-y-24">
          {solutions.map((s, i) => (
            <div key={s.slug} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <Reveal className={cn(i % 2 === 1 && "lg:order-2")}>
                <div className="relative">
                  <div className="absolute -inset-6 rounded-[2.5rem] bg-primary/20 blur-3xl" />
                  <img
                    src={s.image}
                    alt={`Tela do app ${s.title}`}
                    width={1024}
                    height={768}
                    loading="lazy"
                    className="glass relative w-full rounded-[2rem] object-cover shadow-card"
                  />
                </div>
              </Reveal>
              <Reveal delay={150}>
                <span className="glass inline-block rounded-full px-3 py-1 text-xs font-medium text-muted-foreground">
                  {s.tag}
                </span>
                <h2 className="mt-4 text-3xl font-bold sm:text-4xl">{s.title}</h2>
                <p className="mt-4 text-lg text-muted-foreground">{s.description}</p>
                <ul className="mt-6 space-y-3">
                  {s.features.map((f) => (
                    <li key={f} className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-foreground">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
                <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-primary-glow" />
                  Ideal para: {s.audience}
                </p>
                <Button asChild variant="hero" size="lg" className="mt-8 h-12 px-6">
                  <Link to="/orcamento">
                    Pedir orçamento <ArrowRight />
                  </Link>
                </Button>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
