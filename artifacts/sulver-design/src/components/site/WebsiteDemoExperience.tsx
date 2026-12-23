import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

const websiteStyles = [
  {
    id: "institutional",
    label: "Institucional",
    eyebrow: "UMA EMPRESA FEITA PARA VOCÊ",
    heading: "Sua marca merece uma presença à altura.",
    description: "Apresente sua história, seus serviços e o jeito único de atender seus clientes.",
    cta: "Conheça nossos serviços",
    brand: "Aurora Studio",
  },
  {
    id: "landing",
    label: "Landing Page",
    eyebrow: "MAIS RESULTADOS PARA SUA EMPRESA",
    heading: "Transforme visitas em novos clientes.",
    description: "Uma página objetiva para destacar sua oferta e facilitar o próximo passo.",
    cta: "Quero saber mais",
    brand: "Aurora Pro",
  },
  {
    id: "store",
    label: "Loja virtual",
    eyebrow: "NOVIDADES DA SEMANA",
    heading: "Produtos especiais, a um clique de você.",
    description: "Uma vitrine digital pronta para mostrar seus produtos e receber pedidos.",
    cta: "Explorar produtos",
    brand: "Aurora Shop",
  },
] as const;

const colorOptions = [
  { id: "lima", label: "Lima", value: "#A3E635" },
  { id: "azul", label: "Azul", value: "#38BDF8" },
  { id: "coral", label: "Coral", value: "#FB7185" },
] as const;

const sectionOptions = [
  { id: "services", label: "Serviços" },
  { id: "testimonials", label: "Depoimentos" },
  { id: "contact", label: "Contato" },
] as const;

export function WebsiteDemoExperience() {
  const [selectedStyle, setSelectedStyle] = useState(0);
  const [selectedColor, setSelectedColor] = useState(0);
  const [visibleSections, setVisibleSections] = useState<string[]>(
    sectionOptions.map((section) => section.id),
  );

  const style = websiteStyles[selectedStyle]!;
  const color = colorOptions[selectedColor]!;
  const hasSection = (id: string) => visibleSections.includes(id);

  function toggleSection(id: string) {
    setVisibleSections((sections) =>
      sections.includes(id) ? sections.filter((section) => section !== id) : [...sections, id],
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)]">
      <div className="space-y-5">
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Escolha o tipo de site</legend>
          <div className="grid gap-2">
            {websiteStyles.map((option, index) => (
              <Button
                key={option.id}
                type="button"
                variant={selectedStyle === index ? "conversion" : "outline"}
                aria-pressed={selectedStyle === index}
                data-testid={`website-style-${option.id}`}
                className="justify-start"
                onClick={() => setSelectedStyle(index)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Teste uma cor</legend>
          <div className="flex gap-3">
            {colorOptions.map((option, index) => (
              <button
                key={option.id}
                type="button"
                aria-label={`Selecionar cor ${option.label}`}
                aria-pressed={selectedColor === index}
                data-testid={`website-color-${option.id}`}
                className="size-9 rounded-full border-2 border-foreground/70 p-1 outline-offset-2 transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                style={{ backgroundColor: option.value }}
                onClick={() => setSelectedColor(index)}
              >
                {selectedColor === index && (
                  <Check aria-hidden="true" className="mx-auto size-4 text-slate-950" />
                )}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Mostrar seções na prévia</legend>
          <div className="flex flex-wrap gap-2">
            {sectionOptions.map((section) => {
              const selected = hasSection(section.id);
              return (
                <Button
                  key={section.id}
                  type="button"
                  variant={selected ? "secondary" : "outline"}
                  aria-pressed={selected}
                  data-testid={`website-section-${section.id}`}
                  className="h-9 px-3 text-xs"
                  onClick={() => toggleSection(section.id)}
                >
                  {section.label}
                </Button>
              );
            })}
          </div>
        </fieldset>

        <p className="text-xs leading-relaxed text-muted-foreground">
          As alterações aparecem na prévia. Conteúdo e marca são exemplos para demonstração.
        </p>
      </div>

      <div
        role="region"
        aria-label={`Prévia de ${style.label}`}
        data-testid="website-preview"
        data-style={style.id}
        data-color={color.id}
        className="min-w-0 overflow-hidden rounded-xl border border-border bg-background shadow-card"
      >
        <div className="flex items-center gap-1.5 border-b border-border bg-secondary/70 px-3 py-2">
          <span aria-hidden="true" className="size-2 rounded-full bg-destructive/80" />
          <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
          <span aria-hidden="true" className="size-2 rounded-full bg-primary-glow" />
          <p className="ml-2 min-w-0 flex-1 truncate rounded-md bg-background/80 px-3 py-1 text-[10px] text-muted-foreground">
            www.sua-marca.com.br
          </p>
        </div>

        <div className="max-h-[520px] overflow-y-auto bg-slate-50 p-4 text-slate-900 sm:p-5">
          <header className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <span className="truncate font-display text-sm font-bold sm:text-base">{style.brand}</span>
            <span className="hidden gap-3 text-[10px] text-slate-600 sm:flex">
              <span>Início</span>
              <span>Sobre</span>
              <span>Contato</span>
            </span>
          </header>

          <section className="py-6 sm:py-8">
            <p
              className="text-[9px] font-bold uppercase tracking-[0.18em]"
              style={{ color: color.value }}
            >
              {style.eyebrow}
            </p>
            <h3 className="mt-2 max-w-lg font-display text-xl font-bold leading-tight sm:text-2xl">
              {style.heading}
            </h3>
            <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-600">{style.description}</p>
            {style.id === "store" && (
              <div className="mt-4 grid grid-cols-3 gap-2" aria-label="Produtos de exemplo">
                {["Essencial", "Clássico", "Especial"].map((product, index) => (
                  <div
                    key={product}
                    className="rounded-lg border border-slate-200 bg-white p-2"
                  >
                    <div
                      aria-hidden="true"
                      className="mb-2 aspect-square rounded-md"
                      style={{ backgroundColor: `${color.value}33` }}
                    />
                    <p className="truncate text-[9px] font-semibold">{product}</p>
                    <p className="mt-1 text-[8px] text-slate-500">R$ {(39 + index * 20).toFixed(2)}</p>
                  </div>
                ))}
              </div>
            )}
            <Button
              asChild
              variant="conversion"
              data-testid="website-demo-quote"
              className="mt-4 h-9 px-3 text-[10px]"
              style={{ backgroundColor: color.value, color: "#10200A" }}
            >
              <Link to="/orcamento">
                Pedir orçamento <ArrowRight aria-hidden="true" className="size-3" />
              </Link>
            </Button>
          </section>

          {hasSection("services") && (
            <section
              aria-label="Seção de serviços na prévia"
              data-testid="website-preview-services"
              className="border-t border-slate-200 py-4"
            >
              <p className="text-[10px] font-bold">O que podemos fazer por você</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {["Estratégia", "Design", "Presença digital"].map((service) => (
                  <div
                    key={service}
                    className="rounded-md border border-slate-200 bg-white px-2 py-3 text-center text-[9px] font-medium"
                  >
                    {service}
                  </div>
                ))}
              </div>
            </section>
          )}

          {hasSection("testimonials") && (
            <section
              aria-label="Seção de depoimentos na prévia"
              data-testid="website-preview-testimonials"
              className="border-t border-slate-200 py-4"
            >
              <p className="text-[10px] font-bold">Quem confia, recomenda</p>
              <p className="mt-2 rounded-md bg-white p-3 text-[9px] leading-relaxed text-slate-600">
                “Um site que deixou a nossa marca muito mais presente e profissional.”
              </p>
            </section>
          )}

          {hasSection("contact") && (
            <section
              aria-label="Seção de contato na prévia"
              data-testid="website-preview-contact"
              className="border-t border-slate-200 py-4"
            >
              <p className="text-[10px] font-bold">Vamos conversar?</p>
              <p className="mt-1 text-[9px] text-slate-600">Conte sua ideia e receba uma proposta.</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
