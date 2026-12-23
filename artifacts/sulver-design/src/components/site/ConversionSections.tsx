import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, CircleDollarSign, Link2, Palette, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { offer } from "@/lib/offer";
import { Reveal } from "./Reveal";

const steps = [
  {
    icon: Smartphone,
    title: "Escolha seu modelo",
    text: "Cardápio, agenda ou ordens de serviço. O app certo para a sua rotina.",
  },
  {
    icon: Palette,
    title: `Personalizado em até ${offer.personalizationHours}h`,
    text: "Seu modelo com a sua marca, cores e informações, após o envio dos materiais.",
  },
  {
    icon: Link2,
    title: "Divulgue e venda mais",
    text: "Compartilhe seu link no WhatsApp, Instagram ou em um QR Code.",
  },
];

const faqs = [
  {
    question: "Preciso pagar mensalidade?",
    answer:
      "As condições de pagamento, manutenção e suporte são detalhadas na proposta, conforme o modelo e as funcionalidades escolhidas. Solicite seu orçamento para conhecer todos os valores antes de contratar.",
  },
  {
    question: "Funciona em Android e iPhone?",
    answer:
      "Sim. O web app funciona pelo navegador em celulares Android e iPhone, além de tablets e computadores.",
  },
  {
    question: "Como o cliente acessa sem baixar nada?",
    answer:
      "Basta abrir o link do seu negócio ou escanear o QR Code. O app abre direto no navegador, sem precisar instalar pela loja de aplicativos.",
  },
  {
    question: "Vocês cobram comissão por pedido?",
    answer: `Não. A Sulver Design cobra ${offer.commissionPercent}% de comissão por pedido. Taxas de meios de pagamento ou outros serviços contratados separadamente não estão incluídas.`,
  },
  {
    question: "Em quanto tempo meu app fica pronto?",
    answer: `A personalização dos modelos é feita em até ${offer.personalizationHours} horas após o recebimento dos materiais e das informações necessárias. Projetos sob medida têm prazo definido na proposta.`,
  },
];

export function ConversionSections() {
  return (
    <>
      <section className="border-y border-border bg-secondary/25 px-5 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal className="text-center">
            <p className="section-label">MAIS CONTROLE. MAIS MARGEM.</p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Por que ter seu próprio App?</h2>
            <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
              O relacionamento é seu. O próximo pedido também pode ser.
            </p>
          </Reveal>
          <div className="mt-12 grid md:grid-cols-2">
            <div className="border-b border-border p-6 sm:p-9 md:border-b-0 md:border-r">
              <p className="text-xs font-semibold text-muted-foreground">O CAMINHO DE SEMPRE</p>
              <h3 className="mt-3 text-xl font-semibold">Aplicativos de Marketplace</h3>
              <ul className="mt-6 space-y-4">
                {[
                  "Taxas que reduzem sua margem",
                  "Seu negócio ao lado da concorrência",
                  "Relacionamento limitado com o cliente",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-muted-foreground">
                    <X className="size-5 shrink-0 text-destructive/80" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-accent/5 p-6 sm:p-9">
              <p className="text-xs font-semibold text-accent">O SEU NEGÓCIO EM PRIMEIRO LUGAR</p>
              <h3 className="mt-3 text-xl font-semibold">App Próprio Sulver Design</h3>
              <ul className="mt-6 space-y-4">
                {[
                  `${offer.commissionPercent}% de comissão por pedido`,
                  "Sua marca, sem concorrentes na tela",
                  "Contato direto e fidelização do cliente",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm">
                    <Check className="size-5 shrink-0 text-accent" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
      <section className="px-5 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <Reveal className="text-center">
            <p className="section-label">DO SEU JEITO, SEM COMPLICAÇÃO</p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Como funciona em 3 passos</h2>
          </Reveal>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {steps.map((step, i) => (
              <Reveal key={step.title} delay={i * 100}>
                <div className="border-t border-primary/40 pt-6">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-primary-glow">
                      0{i + 1}
                    </span>
                    <step.icon className="size-6 text-accent" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold">{step.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="border-t border-border px-5 py-20 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <p className="section-label">TUDO ÀS CLARAS</p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Perguntas frequentes</h2>
            <p className="mt-4 max-w-sm text-muted-foreground">
              Uma boa decisão começa sem dúvidas.
            </p>
            <Button asChild variant="link" className="mt-5 h-auto px-0 text-accent">
              <Link to="/orcamento">
                Fale sobre seu projeto <ArrowRight />
              </Link>
            </Button>
          </Reveal>
          <Accordion type="single" collapsible>
            {faqs.map((faq, i) => (
              <AccordionItem value={`faq-${i}`} key={faq.question}>
                <AccordionTrigger className="gap-5 py-5 text-base font-semibold hover:no-underline">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="max-w-xl leading-relaxed text-muted-foreground">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
      <section className="border-y border-accent/20 bg-accent/5 px-5 py-16">
        <Reveal className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm text-accent">
              <CircleDollarSign className="size-4" />
              Seu negócio. Sua marca. Seus clientes.
            </div>
            <h2 className="text-3xl font-bold sm:text-4xl">Seu próximo passo é digital.</h2>
            <p className="mt-3 text-muted-foreground">
              Conte sua ideia e receba um orçamento sem compromisso.
            </p>
          </div>
          <Button asChild variant="hero" size="xl" className="shrink-0 rounded-lg">
            <Link to="/orcamento">
              Solicitar Orçamento <ArrowRight />
            </Link>
          </Button>
        </Reveal>
      </section>
    </>
  );
}
