import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SolutionDemo } from "./SolutionDemo";
import type { Solution } from "./solutions";

export function SolutionCard({ solution }: { solution: Solution }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-accent/40">
      <div className="relative aspect-[4/3] overflow-hidden border-b border-border">
        <img
          src={solution.image}
          alt={`Exemplo de ${solution.segment === "websites" ? "site" : "app"}: ${solution.title}`}
          width={1024}
          height={768}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
        <p className="text-[10px] font-semibold uppercase text-primary-glow">{solution.tag}</p>
        <h3 className="text-xl font-bold leading-snug">{solution.title}</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{solution.description}</p>
        <ul className="space-y-2">
          {solution.features.map((f) => (
            <li key={f} className="flex items-start gap-2 text-sm">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center text-accent">
                <Check className="h-3 w-3" />
              </span>
              {f}
            </li>
          ))}
        </ul>
        <div className="mt-auto grid grid-cols-[0.85fr_1.15fr] gap-2 pt-4">
          <SolutionDemo solution={solution} />
          <Button asChild variant="conversion" className="h-11 gap-1 px-2 text-xs">
            <Link to="/orcamento">
              Solicitar este {solution.segment === "websites" ? "site" : "App"}{" "}
              <ArrowUpRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
