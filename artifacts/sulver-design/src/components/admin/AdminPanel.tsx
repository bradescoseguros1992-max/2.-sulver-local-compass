import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock3,
  Eye,
  EyeOff,
  LockKeyhole,
  LogOut,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  type AdminContact,
  type AdminConversation,
  type AdminConversationSummary,
  type AdminSession,
  type DashboardSummary,
  getAdminContacts,
  getAdminConversation,
  getAdminConversations,
  getAdminSession,
  getDashboardSummary,
  loginAdmin,
  logoutAdmin,
  markContactResponded,
} from "@/lib/admin-api";
import { supportsRespondedContactAction, usesPasswordOnlyAdminLogin } from "@/lib/api-mode";

type LoadState = "loading" | "ready" | "error";
type PanelTab = "overview" | "contacts" | "conversations";

const numberFormat = new Intl.NumberFormat("pt-BR");
const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function formatDate(value: string, withTime = false) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Data indisponível"
    : (withTime ? timeFormat : dateFormat).format(date);
}

function phoneLink(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const international = digits.startsWith("55") ? digits : `55${digits}`;
  return `https://wa.me/${international}`;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Algo não saiu como esperado.";
}

function BrandGlyph() {
  return (
    <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-sm font-extrabold tracking-tight text-accent-foreground">
      S.
    </span>
  );
}

function LoginScreen({
  onLogin,
  busy,
  error,
  requiresEmail,
}: {
  onLogin: (email: string, password: string) => Promise<void>;
  busy: boolean;
  error: string;
  requiresEmail: boolean;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if ((requiresEmail && !email.trim()) || !password.trim() || busy) return;
    await onLogin(email.trim(), password);
  }

  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute -right-32 -top-36 size-[26rem] rounded-full border border-primary/15" />
      <div className="pointer-events-none absolute -right-20 -top-24 size-[20rem] rounded-full border border-primary/10" />
      <section className="relative w-full max-w-[430px]">
        <div className="mb-8 flex items-center gap-3">
          <BrandGlyph />
          <div>
            <p className="font-display text-lg font-bold tracking-tight">Sulver Design</p>
            <p className="text-xs tracking-wide text-muted-foreground">ESPAÇO DO PROPRIETÁRIO</p>
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-9">
          <div className="mb-8 flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary-glow">
            <LockKeyhole className="size-5" />
          </div>
          <p className="section-label">ACESSO PRIVADO</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Bom ter você de volta.</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Entre para acompanhar novos contatos e conversas de suporte.
          </p>
          <form onSubmit={submit} className="mt-8 space-y-5">
            {requiresEmail && (
              <label className="block">
                <span className="mb-2 block text-sm font-medium">E-mail</span>
                <input
                  data-testid="input-admin-email"
                  type="email"
                  name="username"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="seu@email.com"
                  className="h-12 w-full rounded-lg border border-input bg-background/70 px-4 text-sm outline-none placeholder:text-muted-foreground/70 focus:border-primary/70 focus:ring-2 focus:ring-primary/15"
                  required
                />
              </label>
            )}
            <label className="block">
              <span className="mb-2 block text-sm font-medium">Senha de acesso</span>
              <span className="flex h-12 items-center rounded-lg border border-input bg-background/70 pr-2 focus-within:border-primary/70 focus-within:ring-2 focus-within:ring-primary/15">
                <input
                  data-testid="input-admin-password"
                  autoComplete="current-password"
                  type={visible ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={requiresEmail ? "Mínimo de 14 caracteres" : "Digite sua senha"}
                  minLength={requiresEmail ? 14 : undefined}
                  className="h-full min-w-0 flex-1 bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground/70"
                  required
                />
                <button
                  data-testid="button-toggle-admin-password"
                  type="button"
                  onClick={() => setVisible((value) => !value)}
                  aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                  className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </span>
            </label>
            {error && (
              <p
                data-testid="error-admin-login"
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              >
                {error}
              </p>
            )}
            <Button
              data-testid="button-admin-login"
              type="submit"
              className="h-12 w-full"
              disabled={busy || !password.trim() || (requiresEmail && !email.trim())}
            >
              {busy ? "Verificando acesso…" : "Entrar no painel"}
              {!busy && <ChevronRight className="ml-auto" />}
            </Button>
          </form>
          <div className="mt-7 flex items-center gap-2 border-t border-border pt-5 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 text-accent" />
            Acesso protegido. Seus dados não são exibidos publicamente.
          </div>
        </div>
        <p className="mt-5 text-center text-xs text-muted-foreground/70">
          Sulver Design · painel administrativo
        </p>
      </section>
    </main>
  );
}

function LoadingPanel() {
  return (
    <main className="min-h-[100dvh] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="flex items-center justify-between">
          <div className="h-10 w-40 rounded-lg bg-muted" />
          <div className="h-9 w-24 rounded-lg bg-muted" />
        </div>
        <div className="mt-12 h-8 w-64 rounded bg-muted" />
        <div className="mt-3 h-4 w-80 max-w-full rounded bg-muted" />
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-28 rounded-xl border border-border bg-card" />
          ))}
        </div>
        <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="h-80 rounded-xl border border-border bg-card" />
          <div className="h-80 rounded-xl border border-border bg-card" />
        </div>
      </div>
    </main>
  );
}

function Metric({
  label,
  value,
  note,
  icon: Icon,
  featured = false,
}: {
  label: string;
  value: number;
  note: string;
  icon: typeof UsersRound;
  featured?: boolean;
}) {
  return (
    <article
      data-testid={`metric-${label.toLowerCase().replace(/\W+/g, "-")}`}
      className={`rounded-xl border p-4 ${featured ? "border-accent/30 bg-accent/[0.07]" : "border-border bg-card"}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium leading-5 text-muted-foreground">{label}</p>
        <Icon className={`size-4 shrink-0 ${featured ? "text-accent" : "text-primary-glow"}`} />
      </div>
      <p className="mt-3 font-display text-2xl font-bold tracking-tight">
        {numberFormat.format(value)}
      </p>
      <p className="mt-1 text-[11px] text-muted-foreground">{note}</p>
    </article>
  );
}

function EmptyState({
  title,
  message,
  icon: Icon,
}: {
  title: string;
  message: string;
  icon: typeof MessageCircle;
}) {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center px-6 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <Icon className="size-5" />
      </span>
      <h3 className="mt-4 font-display text-base font-semibold">{title}</h3>
      <p className="mt-1 max-w-xs text-sm leading-6 text-muted-foreground">{message}</p>
    </div>
  );
}

function PanelError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center">
      <span className="flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
        <RefreshCw className="size-5" />
      </span>
      <h3 className="mt-4 font-display font-semibold">Não foi possível carregar</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{message}</p>
      <Button
        data-testid="button-retry-admin-data"
        variant="outline"
        size="sm"
        className="mt-4"
        onClick={retry}
      >
        <RefreshCw /> Tentar novamente
      </Button>
    </div>
  );
}

export function AdminPanel() {
  const requiresEmail = !usesPasswordOnlyAdminLogin;
  const [session, setSession] = useState<AdminSession | null>(null);
  const [sessionState, setSessionState] = useState<LoadState>("loading");
  const [sessionError, setSessionError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [tab, setTab] = useState<PanelTab>("overview");
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [contacts, setContacts] = useState<AdminContact[]>([]);
  const [conversations, setConversations] = useState<AdminConversationSummary[]>([]);
  const [conversation, setConversation] = useState<AdminConversation | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [dataState, setDataState] = useState<LoadState>("loading");
  const [detailState, setDetailState] = useState<LoadState>("ready");
  const [detailAttempt, setDetailAttempt] = useState(0);
  const [dataError, setDataError] = useState("");
  const [respondingId, setRespondingId] = useState<string | number | null>(null);
  const [actionError, setActionError] = useState("");

  const loadData = useCallback(async () => {
    setDataState("loading");
    setDataError("");
    try {
      const [dashboard, contactResult, conversationResult] = await Promise.all([
        getDashboardSummary(),
        getAdminContacts(),
        getAdminConversations(),
      ]);
      setSummary(dashboard);
      setContacts(contactResult.contacts);
      setConversations(conversationResult.conversations);
      setDataState("ready");
      setSessionState("ready");
    } catch (error) {
      if ((error as { status?: number }).status === 401) {
        setSession(null);
        setSessionState("ready");
        return;
      }
      setDataError(errorMessage(error));
      setDataState("error");
    }
  }, []);

  useEffect(() => {
    let active = true;
    getAdminSession()
      .then((currentSession) => {
        if (!active) return;
        setSession(currentSession);
        setSessionState("ready");
      })
      .catch((error: unknown) => {
        if (active) {
          setSession(null);
          setSessionError((error as { status?: number }).status === 503 ? errorMessage(error) : "");
          setSessionState("ready");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (session) void loadData();
  }, [session, loadData]);

  useEffect(() => {
    if (!session || !selectedId) {
      setConversation(null);
      return;
    }
    let active = true;
    setDetailState("loading");
    getAdminConversation(selectedId)
      .then(({ conversation: details }) => {
        if (!active) return;
        setConversation(details);
        setDetailState("ready");
      })
      .catch((error: unknown) => {
        if (!active) return;
        if ((error as { status?: number }).status === 401) {
          setSession(null);
          return;
        }
        setDataError(errorMessage(error));
        setDetailState("error");
      });
    return () => {
      active = false;
    };
  }, [session, selectedId, detailAttempt]);

  const openContacts = useMemo(
    () => contacts.filter((contact) => !contact.respondedAt),
    [contacts],
  );

  async function handleLogin(email: string, password: string) {
    setLoginBusy(true);
    setLoginError("");
    setSessionError("");
    try {
      const nextSession = await loginAdmin(email, password);
      setSession(nextSession);
    } catch (error) {
      setLoginError(
        (error as { status?: number }).status === 401
          ? "Senha incorreta. Confira e tente novamente."
          : errorMessage(error),
      );
    } finally {
      setLoginBusy(false);
    }
  }

  async function handleLogout() {
    if (!session || logoutBusy) return;
    setLogoutBusy(true);
    try {
      await logoutAdmin(session.csrfToken);
      setSession(null);
      setSummary(null);
      setContacts([]);
      setConversations([]);
      setConversation(null);
      setSelectedId("");
      setTab("overview");
    } catch (error) {
      if ((error as { status?: number }).status === 401) {
        setSession(null);
      } else {
        setActionError(errorMessage(error));
      }
    } finally {
      setLogoutBusy(false);
    }
  }

  async function handleRespond(contactId: string | number) {
    if (!session || respondingId !== null) return;
    setRespondingId(contactId);
    setActionError("");
    try {
      const { contact: updated } = await markContactResponded(contactId, session.csrfToken);
      setContacts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setSummary((current) =>
        current ? { ...current, openContacts: Math.max(0, current.openContacts - 1) } : current,
      );
    } catch (error) {
      if ((error as { status?: number }).status === 401) setSession(null);
      else setActionError(errorMessage(error));
    } finally {
      setRespondingId(null);
    }
  }

  if (sessionState === "loading") return <LoadingPanel />;
  if (!session) {
    return (
      <LoginScreen
        onLogin={handleLogin}
        busy={loginBusy}
        error={loginError || sessionError}
        requiresEmail={requiresEmail}
      />
    );
  }

  const tabs: { id: PanelTab; label: string }[] = [
    { id: "overview", label: "Visão geral" },
    { id: "contacts", label: "Contatos" },
    { id: "conversations", label: "Conversas" },
  ];

  return (
    <main className="min-h-[100dvh] px-4 pb-12 pt-5 sm:px-7 sm:pt-7">
      <div className="mx-auto max-w-7xl">
        <header className="flex items-center justify-between border-b border-border pb-5">
          <div className="flex items-center gap-3">
            <BrandGlyph />
            <div>
              <p className="font-display text-base font-bold tracking-tight">Sulver Design</p>
              <p className="text-[11px] text-muted-foreground">PAINEL PRIVADO</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
              <span className="size-1.5 rounded-full bg-accent" />
              Sessão protegida
            </span>
            <Button
              data-testid="button-admin-logout"
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              disabled={logoutBusy}
            >
              <LogOut /> <span className="hidden sm:inline">{logoutBusy ? "Saindo…" : "Sair"}</span>
            </Button>
          </div>
        </header>

        <div className="mt-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="section-label">CENTRAL DE ATENDIMENTO</p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-[2.15rem]">
              Painel de atendimento
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Um lugar tranquilo para acompanhar cada conversa.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start rounded-full border border-border bg-card px-3 py-2 text-xs text-muted-foreground sm:self-auto">
            <Clock3 className="size-3.5 text-primary-glow" />
            Atualizado agora
          </div>
        </div>

        <nav
          aria-label="Seções do painel"
          className="mt-7 flex gap-1 overflow-x-auto border-b border-border"
        >
          {tabs.map((item) => (
            <button
              data-testid={`tab-admin-${item.id}`}
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm transition-colors ${tab === item.id ? "border-accent font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {actionError && (
          <div
            role="alert"
            className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <span>{actionError}</span>
            <button
              data-testid="button-close-admin-alert"
              type="button"
              onClick={() => setActionError("")}
              className="text-xs underline"
            >
              Fechar
            </button>
          </div>
        )}

        {dataState === "loading" && <LoadingPanel />}
        {dataState === "error" && (
          <div className="mt-6 rounded-xl border border-border bg-card">
            <PanelError message={dataError} retry={() => void loadData()} />
          </div>
        )}

        {dataState === "ready" && summary && (
          <>
            {(tab === "overview" || tab === "contacts") && (
              <>
                {tab === "overview" && (
                  <section
                    aria-label="Resumo dos últimos 30 dias"
                    className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
                  >
                    <Metric
                      label="Visitas"
                      value={summary.visits30d}
                      note="nos últimos 30 dias"
                      icon={Eye}
                    />
                    <Metric
                      label="Interações"
                      value={summary.interactions30d}
                      note="nos últimos 30 dias"
                      icon={ArrowUpRight}
                    />
                    <Metric
                      label="Conversas"
                      value={summary.conversations}
                      note="atendimentos iniciados"
                      icon={MessageCircle}
                    />
                    <Metric
                      label="Orçamentos"
                      value={summary.quoteRequests}
                      note="solicitações recebidas"
                      icon={ArrowDownLeft}
                    />
                    <Metric
                      label="Aguardando retorno"
                      value={summary.openContacts}
                      note="contatos em aberto"
                      icon={Clock3}
                      featured
                    />
                  </section>
                )}
                <section className="mt-6 overflow-hidden rounded-xl border border-border bg-card">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-base font-semibold">Contatos recentes</h2>
                        <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent">
                          {openContacts.length} em aberto
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Pedidos de contato e orçamento recebidos pelo site.
                      </p>
                    </div>
                    <Button
                      data-testid="button-refresh-contacts"
                      variant="ghost"
                      size="sm"
                      onClick={() => void loadData()}
                      aria-label="Atualizar contatos"
                    >
                      <RefreshCw /> Atualizar
                    </Button>
                  </div>
                  {contacts.length === 0 ? (
                    <EmptyState
                      icon={UsersRound}
                      title="Tudo em dia por aqui"
                      message="Quando alguém enviar um pedido pelo site, ele aparecerá nesta lista."
                    />
                  ) : (
                    <div className="divide-y divide-border">
                      {contacts.map((contact) => (
                        <article
                          data-testid={`row-admin-contact-${contact.id}`}
                          key={contact.id}
                          className="grid gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_auto] sm:items-center sm:px-5"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="truncate text-sm font-semibold">{contact.name}</p>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${contact.respondedAt ? "bg-muted text-muted-foreground" : "bg-accent/10 text-accent"}`}
                              >
                                {contact.respondedAt ? "Respondido" : "Novo"}
                              </span>
                            </div>
                            <p className="mt-1 truncate text-xs text-muted-foreground">
                              {contact.businessType || "Tipo de negócio não informado"} ·{" "}
                              {formatDate(contact.createdAt)}
                            </p>
                          </div>
                          <div className="min-w-0 text-xs">
                            <p className="truncate text-foreground/90">{contact.phone}</p>
                            <p className="mt-1 truncate text-muted-foreground">{contact.email}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              data-testid={`link-contact-whatsapp-${contact.id}`}
                              href={phoneLink(contact.phone)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-accent/25 bg-accent/[0.07] px-2.5 text-xs font-medium text-accent hover:bg-accent/15"
                            >
                              <MessageCircle className="size-3.5" /> WhatsApp
                            </a>
                            {supportsRespondedContactAction && !contact.respondedAt && (
                              <Button
                                data-testid={`button-mark-contact-responded-${contact.id}`}
                                size="sm"
                                variant="outline"
                                className="h-8 px-2.5 text-xs"
                                disabled={respondingId === contact.id}
                                onClick={() => void handleRespond(contact.id)}
                              >
                                <Check />{" "}
                                {respondingId === contact.id ? "Salvando…" : "Marcar respondido"}
                              </Button>
                            )}
                          </div>
                          {contact.message && (
                            <p className="line-clamp-2 text-xs leading-5 text-muted-foreground sm:col-span-3">
                              {contact.message}
                            </p>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}

            {(tab === "overview" || tab === "conversations") && (
              <section className="mt-6 overflow-hidden rounded-xl border border-border bg-card">
                <div className="border-b border-border px-4 py-4 sm:px-5">
                  <h2 className="font-display text-base font-semibold">Conversas com Ana</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Histórico de suporte ao visitante, disponível apenas neste painel.
                  </p>
                </div>
                {conversations.length === 0 ? (
                  <EmptyState
                    icon={MessageCircle}
                    title="Nenhuma conversa ainda"
                    message="As conversas iniciadas no atendimento aparecerão aqui."
                  />
                ) : (
                  <div className="grid lg:grid-cols-[minmax(260px,0.8fr)_1.2fr]">
                    <div className="max-h-[560px] divide-y divide-border overflow-y-auto border-b border-border lg:border-b-0 lg:border-r">
                      {conversations.map((item) => (
                        <button
                          data-testid={`button-select-conversation-${item.id}`}
                          type="button"
                          key={item.id}
                          onClick={() => setSelectedId(item.id)}
                          className={`w-full px-4 py-4 text-left transition-colors hover:bg-muted/50 sm:px-5 ${selectedId === item.id ? "bg-primary/[0.08]" : ""}`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <span className="text-sm font-semibold">Visitante</span>
                            <span className="shrink-0 text-[10px] text-muted-foreground">
                              {formatDate(item.lastMessageAt, true)}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                            {item.lastMessage}
                          </p>
                          <p className="mt-2 text-[10px] text-primary-glow">
                            {item.messageCount} mensagens
                          </p>
                        </button>
                      ))}
                    </div>
                    <div className="min-h-[300px] bg-background/25">
                      {!selectedId ? (
                        <EmptyState
                          icon={MessageCircle}
                          title="Selecione uma conversa"
                          message="O histórico completo será exibido aqui."
                        />
                      ) : detailState === "loading" ? (
                        <div className="space-y-4 p-5">
                          {Array.from({ length: 4 }, (_, index) => (
                            <div
                              key={index}
                              className={`h-14 animate-pulse rounded-xl bg-muted ${index % 2 ? "ml-auto w-3/4" : "w-4/5"}`}
                            />
                          ))}
                        </div>
                      ) : detailState === "error" ? (
                        <PanelError
                          message={dataError}
                          retry={() => setDetailAttempt((attempt) => attempt + 1)}
                        />
                      ) : (
                        <div className="p-4 sm:p-5">
                          <div className="mb-5 flex items-center justify-between border-b border-border pb-3">
                            <div>
                              <p className="text-sm font-semibold">Histórico da conversa</p>
                              <p className="mt-1 text-[11px] text-muted-foreground">
                                {conversation
                                  ? `Iniciada em ${formatDate(conversation.createdAt, true)}`
                                  : "Carregando histórico"}
                              </p>
                            </div>
                            <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] text-muted-foreground">
                              Privado
                            </span>
                          </div>
                          <div className="space-y-3">
                            {conversation?.messages.map((message) => (
                              <div
                                data-testid={`message-chat-${message.id}`}
                                key={message.id}
                                className={`flex ${message.role === "assistant" ? "justify-end" : "justify-start"}`}
                              >
                                <div
                                  className={`max-w-[88%] rounded-2xl px-3.5 py-3 ${message.role === "assistant" ? "rounded-br-sm bg-chat-bubble-out text-chat-foreground" : "rounded-bl-sm bg-chat-bubble-in text-foreground"}`}
                                >
                                  <p className="mb-1 text-[10px] font-semibold opacity-70">
                                    {message.role === "assistant" ? "Ana · suporte" : "Visitante"}
                                  </p>
                                  <p className="whitespace-pre-wrap text-sm leading-6">
                                    {message.content}
                                  </p>
                                  <p className="mt-2 text-right text-[10px] opacity-60">
                                    {formatDate(message.createdAt, true)}
                                  </p>
                                </div>
                              </div>
                            ))}
                            {!conversation?.messages.length && (
                              <p className="py-10 text-center text-sm text-muted-foreground">
                                Esta conversa ainda não tem mensagens.
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </section>
            )}
            <footer className="mt-7 flex flex-col justify-between gap-2 border-t border-border pt-4 text-[11px] text-muted-foreground sm:flex-row">
              <span>Somente para uso interno · Sulver Design</span>
              <span>Informações de clientes permanecem privadas.</span>
            </footer>
          </>
        )}
      </div>
    </main>
  );
}
