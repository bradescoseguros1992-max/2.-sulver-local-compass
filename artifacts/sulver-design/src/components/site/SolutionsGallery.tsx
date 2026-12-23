import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SolutionCard } from "./SolutionCard";
import { solutions } from "./solutions";

const filters = [
  { id: "todos", label: "Todos" },
  { id: "alimentacao", label: "Alimentação" },
  { id: "beleza", label: "Beleza & Estética" },
  { id: "automotivo", label: "Automotivo & Serviços" },
  { id: "websites", label: "Websites" },
];

export function SolutionsGallery() {
  return (
    <Tabs defaultValue="todos" className="mt-9">
      <TabsList
        aria-label="Filtrar soluções por segmento"
        className="mb-7 grid h-auto w-full grid-cols-2 gap-1 rounded-lg border border-border bg-secondary/40 p-1.5 sm:mx-auto sm:flex sm:w-fit"
      >
        <>
          {filters.map((filter) => (
            <TabsTrigger
              key={filter.id}
              value={filter.id}
              className="px-4 py-3 text-xs data-[state=active]:bg-accent data-[state=active]:text-accent-foreground"
            >
              {filter.label}
            </TabsTrigger>
          ))}
        </>
      </TabsList>
      {filters.map((filter) => (
        <TabsContent key={filter.id} value={filter.id}>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {solutions
              .filter((solution) => filter.id === "todos" || solution.segment === filter.id)
              .map((solution) => (
                <SolutionCard key={solution.slug} solution={solution} />
              ))}
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}
