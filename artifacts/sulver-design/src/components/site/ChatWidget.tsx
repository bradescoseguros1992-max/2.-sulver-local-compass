import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { trackSiteEvent } from "@/lib/analytics";
import { usesRemoteServiceApi } from "@/lib/api-mode";

const logoIcon = "/sulver-logo.svg";

type Msg = { id: number; from: "agent" | "user"; text: string; time: string };

const quickReplies = [
  "Quero um cardápio digital",
  "Agendamento para salão",
  "Sistema para oficina",
  "Quanto custa?",
];

function now() {
  return new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function replyFor(text: string) {
  const t = text.toLowerCase();
  if (/(card[aá]pio|delivery|restaurante|lanche|pizza)/.test(t))
    return "Ótima escolha! 🍔 Nosso Cardápio Digital tem fotos, carrinho e pedidos direto no WhatsApp. Quer que eu te envie um orçamento? É só preencher a página de Orçamento.";
  if (/(sal[aã]o|cabel|barbear|agend|unha|est[eé]tica)/.test(t))
    return "Perfeito! 💇 Com o app de agendamento seus clientes marcam horário 24h e recebem lembretes automáticos. Posso preparar uma proposta pra você!";
  if (/(oficina|borrachar|carro|mec[aâ]nic|ordem|os\b)/.test(t))
    return "Show! 🔧 O sistema de Ordens de Serviço organiza cada veículo, com fotos, checklist e orçamento enviado ao cliente.";
  if (/(pre[cç]o|custa|valor|or[cç]amento|quanto)/.test(t))
    return "O valor depende das funções que o seu negócio precisa. Preencha o formulário de Orçamento (leva 1 minuto) e retornamos com uma proposta personalizada. 😉";
  if (/(oi|ol[aá]|bom dia|boa tarde|boa noite|e a[ií])/.test(t))
    return "Olá! 👋 Me conta: qual é o seu tipo de negócio?";
  return "Entendi! Um dos nossos especialistas vai te ajudar com isso. Enquanto isso, você pode pedir um orçamento gratuito na página de Orçamento. 🚀";
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [conversationId, setConversationId] = useState("");
  const idRef = useRef(1);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && msgs.length === 0) {
      setTyping(true);
      if (usesRemoteServiceApi) {
        const controller = new AbortController();
        fetch(`${import.meta.env.BASE_URL}api/chat/conversations`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
          signal: controller.signal,
        })
          .then(async (response) => {
            if (!response.ok) throw new Error("Conversation could not be started");
            return (await response.json()) as { conversationId: string; greeting: string };
          })
          .then((result) => {
            setConversationId(result.conversationId);
            setMsgs([{ id: idRef.current++, from: "agent", text: result.greeting, time: now() }]);
          })
          .catch(() => {
            if (!controller.signal.aborted) {
              setConversationId("");
              setMsgs([
                {
                  id: idRef.current++,
                  from: "agent",
                  text: "Não consegui iniciar o atendimento agora. Tente novamente em instantes.",
                  time: now(),
                },
              ]);
            }
          })
          .finally(() => {
            if (!controller.signal.aborted) setTyping(false);
          });
        return () => controller.abort();
      }
      const t = setTimeout(() => {
        setTyping(false);
        setMsgs([
          {
            id: idRef.current++,
            from: "agent",
            text: "Olá! Eu sou a Ana, da Sulver Design. 😊 Como posso ajudar o seu negócio hoje?",
            time: now(),
          },
        ]);
      }, 900);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open, msgs.length]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing]);

  function send(text: string) {
    const clean = text.trim().slice(0, 500);
    if (!clean || typing) return;
    trackSiteEvent("chat_message_sent");
    setMsgs((m) => [...m, { id: idRef.current++, from: "user", text: clean, time: now() }]);
    setInput("");
    setTyping(true);
    if (usesRemoteServiceApi) {
      if (!conversationId) {
        setTyping(false);
        setMsgs((m) => [
          ...m,
          {
            id: idRef.current++,
            from: "agent",
            text: "Não consegui iniciar o atendimento. Feche e abra o chat para tentar novamente.",
            time: now(),
          },
        ]);
        return;
      }
      fetch(`${import.meta.env.BASE_URL}api/chat/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, message: clean }),
      })
        .then(async (response) => {
          if (!response.ok) throw new Error("Message could not be sent");
          return (await response.json()) as { reply: string };
        })
        .then(({ reply }) => {
          setMsgs((m) => [...m, { id: idRef.current++, from: "agent", text: reply, time: now() }]);
        })
        .catch(() => {
          setMsgs((m) => [
            ...m,
            {
              id: idRef.current++,
              from: "agent",
              text: "Não consegui responder agora. Tente novamente em instantes.",
              time: now(),
            },
          ]);
        })
        .finally(() => setTyping(false));
      return;
    }
    setTimeout(
      () => {
        setTyping(false);
        setMsgs((m) => [
          ...m,
          { id: idRef.current++, from: "agent", text: replyFor(clean), time: now() },
        ]);
      },
      1200 + Math.random() * 800,
    );
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send(input);
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <div
          role="dialog"
          aria-label="Chat de atendimento"
          className="flex h-[min(520px,calc(100vh-7rem))] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-glass-border bg-popover shadow-card animate-in fade-in slide-in-from-bottom-4 zoom-in-95"
        >
          <div className="flex items-center gap-3 bg-chat px-4 py-3 text-chat-foreground">
            <div className="relative">
              <img
                src={logoIcon}
                alt=""
                width={40}
                height={40}
                className="h-10 w-10 rounded-full bg-background/60 p-1.5 object-contain"
              />
              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-chat bg-accent" />
            </div>
            <div className="flex-1 leading-tight">
              <p className="font-display font-semibold">Sulver Design</p>
              <p className="text-xs opacity-90">{typing ? "digitando..." : "Online agora"}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar chat"
              className="rounded-full p-1.5 transition-colors hover:bg-background/20"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-background/60 p-4">
            <p className="mx-auto w-fit rounded-full bg-muted px-3 py-1 text-[11px] text-muted-foreground">
              Assistente virtual
            </p>
            {msgs.map((m) => (
              <div
                key={m.id}
                className={cn("flex", m.from === "user" ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-sm animate-in fade-in slide-in-from-bottom-1",
                    m.from === "user"
                      ? "rounded-br-md bg-chat-bubble-out text-foreground"
                      : "rounded-bl-md bg-chat-bubble-in text-foreground",
                  )}
                >
                  {m.text}
                  <span className="ml-2 align-bottom text-[10px] text-muted-foreground">
                    {m.time}
                  </span>
                </div>
              </div>
            ))}
            {usesRemoteServiceApi && !conversationId && !typing && msgs.length > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setMsgs([])}
                className="w-full rounded-full text-sm"
              >
                Tentar iniciar novamente
              </Button>
            )}
            {typing && (
              <div className="flex justify-start">
                <div className="flex gap-1 rounded-2xl rounded-bl-md bg-chat-bubble-in px-4 py-3">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="h-2 w-2 rounded-full bg-muted-foreground animate-typing"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {msgs.length <= 1 && !typing && !usesRemoteServiceApi && (
            <div className="flex gap-2 overflow-x-auto border-t border-border bg-background/60 px-3 py-2">
              {quickReplies.map((q) => (
                <Button
                  variant="outline"
                  key={q}
                  type="button"
                  onClick={() => send(q)}
                  className="shrink-0 rounded-full border border-chat/50 px-3 py-1.5 text-xs text-foreground transition-colors hover:bg-chat/20"
                >
                  {q}
                </Button>
              ))}
            </div>
          )}

          <form
            onSubmit={onSubmit}
            className="flex items-center gap-2 border-t border-border bg-popover p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Digite uma mensagem"
              maxLength={500}
              disabled={typing || (usesRemoteServiceApi && !conversationId)}
              aria-label="Mensagem"
              className="h-11 flex-1 rounded-full border border-input bg-muted px-4 text-sm outline-none placeholder:text-muted-foreground focus:border-chat"
            />
            <Button
              variant="ghost"
              size="icon"
              type="submit"
              aria-label="Enviar mensagem"
              disabled={!input.trim() || typing || (usesRemoteServiceApi && !conversationId)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-chat text-chat-foreground transition-transform hover:scale-105 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      )}

      <Button
        variant="ghost"
        size="icon"
        type="button"
        onClick={() => {
          if (!open) trackSiteEvent("chat_opened");
          setOpen((v) => !v);
        }}
        aria-label={open ? "Fechar chat" : "Abrir chat de atendimento"}
        title={open ? "Fechar assistente" : "Assistente virtual"}
        className="relative flex h-11 w-11 items-center justify-center rounded-full border border-border bg-popover text-muted-foreground shadow-card transition-transform hover:scale-105 hover:bg-secondary hover:text-foreground"
      >
        {open ? <X className="relative h-5 w-5" /> : <MessageCircle className="relative h-5 w-5" />}
      </Button>
    </div>
  );
}
