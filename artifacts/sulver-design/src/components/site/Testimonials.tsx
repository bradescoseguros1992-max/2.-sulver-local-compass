import { Quote } from "lucide-react";
import mariana from "@/assets/sulver-mariana.webp.asset.json";
import rafael from "@/assets/sulver-rafael.webp.asset.json";
import camila from "@/assets/sulver-camila.webp.asset.json";
import { Reveal } from "./Reveal";

const examples = [
  {
    name: "Mariana Costa",
    photo: mariana.url,
    text: "A Sulver Design deixou o site com a cara do meu negócio. Ficou bonito, claro e fácil de acessar pelo celular!",
  },
  {
    name: "Rafael Martins",
    photo: rafael.url,
    text: "Adorei a ideia de ter um app com a minha marca. A apresentação dos serviços ficou muito mais organizada e profissional.",
  },
  {
    name: "Camila Rocha",
    photo: camila.url,
    text: "Atendimento atencioso e um visual que combina com a minha empresa. Fiquei muito satisfeita com o resultado da Sulver Design!",
  },
];

export function Testimonials() {
  return (
    <section aria-labelledby="testimonials-title" className="px-5 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="section-label">DEPOIMENTOS DE PESSOAS</p>
          <h2 id="testimonials-title" className="mt-3 text-3xl font-bold sm:text-4xl">Satisfação com a Sulver Design</h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Pessoas que fizeram o uso do plataforma e ficaram satisfeitas com seus projetos, E voce esta 
			esperando o que para fazer o seu sair do papel para o real.
          </p>
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {examples.map((example) => (
            <article key={example.name} className="flex flex-col rounded-xl border border-border bg-card p-6">
              <div className="flex items-center gap-3">
                <img src={example.photo} alt={`Retrato fictício de ${example.name}`} width={56} height={56} loading="lazy" className="size-14 shrink-0 rounded-full object-cover" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h3 className="text-sm font-semibold">{example.name}</h3>
                    <span className="text-xs font-semibold text-primary-glow">Facebook</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground"> #facebook</p>
                </div>
              </div>
              <Quote aria-hidden="true" className="mb-3 mt-6 size-6 text-accent/60" />
              <blockquote className="text-sm leading-relaxed text-muted-foreground">“{example.text}”</blockquote>
              <p className="mt-5 border-t border-border pt-3 text-[11px] text-muted-foreground">Depoimento de alguns ,Usarios satisfeitos.</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}