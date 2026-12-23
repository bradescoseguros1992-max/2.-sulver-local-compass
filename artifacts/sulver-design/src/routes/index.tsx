import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Globe, MousePointer2, ShieldCheck, Smartphone, Clock3, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
import { SolutionsGallery } from "@/components/site/SolutionsGallery";
import { ConversionSections } from "@/components/site/ConversionSections";
import { Testimonials } from "@/components/site/Testimonials";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sulver Design — Sites e apps para seu negócio" },
      {
        name: "description",
        content:
          "Criamos sites e apps com a sua marca. Mais de 219 clientes atendidos. Conheça nossas soluções e solicite seu orçamento.",
      },
      { property: "og:title", content: "Sulver Design — Sites e apps para seu negócio" },
      {
        property: "og:description",
        content: "Sites e apps para negócios locais. Mais de 219 clientes atendidos pela Sulver Design.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const stats = [
  { icon: Smartphone, value: "100%", label: "feito para celular" },
  { icon: MousePointer2, value: "0", label: "downloads necessários" },
  { icon: Clock3, value: "24h", label: "pedidos e agendamentos" },
];

function Home() {
  return (
    <>
      <section className="relative px-5 pb-12 pt-28 sm:pb-16 sm:pt-36">
        <div className="mx-auto max-w-6xl text-center">
          <Reveal>
            <span className="hero-badge inline-flex items-center gap-2 rounded-full border border-primary-glow/30 bg-primary/5 px-3 py-2 text-[11px] font-medium text-muted-foreground sm:px-4 sm:text-xs">
              <span className="size-1.5 shrink-0 rounded-full bg-accent" />
              Sites e apps para negócios locais
            </span>
            <h1 className="mx-auto mt-6 max-w-4xl font-display text-4xl font-extrabold leading-[1.15] sm:text-5xl lg:text-6xl">
              Seu negócio local,
              <br className="hidden sm:block" />{" "}
              <span className="text-accent text-neon">na palma da mão</span>
              <br className="hidden sm:block" /> do cliente.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-lg">
              Criamos sites e apps com a sua marca para transformar sua presença online,
              pedidos, agendamentos e serviços em mais oportunidades de venda.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 min-[400px]:flex-row">
              <Button
                asChild
                variant="hero"
                size="xl"
                className="h-12 rounded-lg px-5 text-sm sm:h-14 sm:px-7 sm:text-base"
              >
                <Link to="/orcamento">
                  Solicitar Orçamento <ArrowRight />
                </Link>
              </Button>
              <Button
                asChild
                variant="glass"
                size="xl"
                className="h-12 rounded-lg px-5 text-sm sm:h-14 sm:px-7 sm:text-base"
              >
                <Link to="/solucoes">Ver soluções</Link>
              </Button>
            </div>
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5 text-accent" />
              Orçamento sem compromisso. Seu app, sua marca.
            </p>
          </Reveal>
          <div className="mx-auto mt-7 flex max-w-xl items-center justify-center gap-3 rounded-lg border border-accent/20 bg-accent/5 px-4 py-4">
            <Users className="size-6 shrink-0 text-accent" />
            <p className="text-sm sm:text-base">
              <strong className="text-accent">Mais de 219 clientes atendidos</strong>
              <span className="mt-1 block text-xs text-muted-foreground">pela Sulver Design</span>
            </p>
          </div>
          <Reveal
            delay={100}
            className="mx-auto mt-9 grid max-w-3xl grid-cols-3 gap-2 sm:mt-12 sm:gap-4"
          >
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-border bg-card px-2 py-4 sm:px-5 sm:py-5"
              >
                <stat.icon className="mx-auto mb-2 size-4 text-primary-glow" />
                <p className="font-display text-2xl font-bold sm:text-3xl">{stat.value}</p>
                <p className="mx-auto mt-1 max-w-32 text-[10px] leading-relaxed text-muted-foreground sm:text-xs">
                  {stat.label}
                </p>
              </div>
            ))}
          </Reveal>
          <div className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center justify-center gap-x-2 gap-y-1 border-y border-accent/15 py-3 text-[11px] text-muted-foreground sm:text-sm">
            <Check className="size-3.5 text-accent" />
            <span className="font-semibold text-accent">Sem comissões por pedido</span>
            <span aria-hidden>•</span>
            <span>Seu cliente compra direto de você</span>
          </div>
        </div>
      </section>
      <section className="px-5 pb-20 pt-8 sm:pb-24 sm:pt-10">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="section-label">SOLUÇÕES PARA QUEM EMPREENDE</p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
              Apps feitos para o seu
              <br className="hidden sm:block" /> tipo de negócio
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Escolha seu segmento. Experimente o modelo. Imagine com a sua marca.
            </p>
          </Reveal>
          <SolutionsGallery />
          <Reveal className="mt-10 rounded-xl border border-primary-glow/25 bg-card p-6 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-2xl">
                <Globe className="mb-4 size-8 text-primary-glow" />
                <p className="section-label">SUA EMPRESA NA INTERNET</p>
                <h3 className="mt-3 text-2xl font-bold">Também criamos sites para o seu negócio</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Apresente sua empresa, seus serviços e sua marca com um site profissional,
                  pensado para celulares e computadores. Uma presença digital que aproxima você dos seus clientes.
                </p>
              </div>
              <Button asChild variant="glass" className="shrink-0 rounded-lg">
                <Link to="/orcamento">Quero meu site <ArrowRight /></Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>
      <ConversionSections />
      <Testimonials />
    </>
  );
}
