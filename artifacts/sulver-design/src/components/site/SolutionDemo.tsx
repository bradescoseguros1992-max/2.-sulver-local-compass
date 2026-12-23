import { useState } from "react";
import { Check, Minus, Plus, ShoppingBag, CalendarDays, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Solution } from "./solutions";
import { WebsiteDemoExperience } from "./WebsiteDemoExperience";

function DemoExperience({ segment }: { segment: Exclude<Solution["segment"], "websites"> }) {
  const [quantity, setQuantity] = useState(1);
  const [time, setTime] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [status, setStatus] = useState(0);

  if (segment === "alimentacao")
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3 border-b border-border pb-4">
          <ShoppingBag className="text-accent" />
          <div>
            <h3 className="font-bold">Burguer da Casa</h3>
            <p className="text-xs text-muted-foreground">Cardápio · Delivery</p>
          </div>
        </div>
        <div>
          <h4 className="font-display text-xl font-bold">Clássico artesanal</h4>
          <p className="mt-2 text-sm text-muted-foreground">
            Pão brioche, hambúrguer, queijo e salada.
          </p>
          <p className="mt-3 font-bold text-accent">R$ 29,90</p>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm">Quantidade</span>
          <div className="flex items-center gap-4">
            <Button
              size="icon"
              variant="outline"
              aria-label="Diminuir quantidade"
              disabled={quantity <= 1}
              onClick={() => {
                setQuantity((q) => q - 1);
                setConfirmed(false);
              }}
            >
              <Minus />
            </Button>
            <span className="w-4 text-center">{quantity}</span>
            <Button
              size="icon"
              variant="outline"
              aria-label="Aumentar quantidade"
              onClick={() => {
                setQuantity((q) => q + 1);
                setConfirmed(false);
              }}
            >
              <Plus />
            </Button>
          </div>
        </div>
        <Button variant="conversion" className="w-full" onClick={() => setConfirmed(true)}>
          <ShoppingBag />
          Adicionar ·{" "}
          {(quantity * 29.9).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
        </Button>
        {confirmed && (
          <p role="status" className="flex items-center gap-2 text-sm text-accent">
            <Check className="size-4" />
            {quantity} {quantity === 1 ? "item adicionado" : "itens adicionados"} ao carrinho de
            demonstração.
          </p>
        )}
      </div>
    );
  if (segment === "beleza")
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3 border-b border-border pb-4">
          <CalendarDays className="text-accent" />
          <div>
            <h3 className="font-bold">Studio Bela</h3>
            <p className="text-xs text-muted-foreground">Corte feminino · 45 min</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Horários disponíveis · sessão de demonstração
        </p>
        <div className="grid grid-cols-3 gap-2">
          {["09:00", "10:30", "14:00", "15:30", "16:30", "17:30"].map((t) => (
            <Button
              key={t}
              variant={time === t ? "conversion" : "outline"}
              onClick={() => {
                setTime(t);
                setConfirmed(false);
              }}
              aria-pressed={time === t}
            >
              {t}
            </Button>
          ))}
        </div>
        <Button
          variant="conversion"
          className="w-full"
          disabled={!time}
          onClick={() => setConfirmed(true)}
        >
          Confirmar horário
        </Button>
        {confirmed && (
          <p role="status" className="flex items-center gap-2 text-sm text-accent">
            <Check className="size-4" />
            Agendamento de demonstração confirmado às {time}.
          </p>
        )}
      </div>
    );
  const stages = ["Recebido", "Em andamento", "Concluído"];
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <Wrench className="text-accent" />
        <div>
          <h3 className="font-bold">Auto Center</h3>
          <p className="text-xs text-muted-foreground">Ordem de serviço #001 · Demonstração</p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="text-muted-foreground">Veículo</dt>
          <dd className="mt-1 font-semibold">Hatch · ABC-1D23</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Serviço</dt>
          <dd className="mt-1 font-semibold">Revisão preventiva</dd>
        </div>
      </dl>
      <div className="flex justify-between gap-2 border-y border-border py-4">
        {stages.map((stage, i) => (
          <span
            key={stage}
            className={
              i <= status ? "text-xs font-semibold text-accent" : "text-xs text-muted-foreground"
            }
          >
            {stage}
          </span>
        ))}
      </div>
      <Button
        variant="conversion"
        className="w-full"
        onClick={() => setStatus((s) => (s + 1) % stages.length)}
      >
        {status === 2 ? "Reiniciar demonstração" : "Avançar serviço"}
      </Button>
      <p role="status" className="text-sm text-accent">
        Status: {stages[status]}
      </p>
    </div>
  );
}

export function SolutionDemo({ solution }: { solution: Solution }) {
  const experience =
    solution.segment === "websites" ? (
      <WebsiteDemoExperience />
    ) : (
      <DemoExperience segment={solution.segment} />
    );

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-11 px-3 text-xs">
          Testar Demo
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-5xl overflow-y-auto rounded-lg sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>{solution.title}</DialogTitle>
          <DialogDescription>
            Demonstração interativa · dados fictícios, sem pedidos ou reservas reais.
          </DialogDescription>
        </DialogHeader>
        {experience}
      </DialogContent>
    </Dialog>
  );
}
