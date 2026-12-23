import { Link } from "@tanstack/react-router";
import { BrandMark } from "./Brand";
import { ArrowUpRight, Mail } from "lucide-react";
import { whatsappUrl } from "@/lib/contact";

export function Footer() {
  return (
    <footer className="relative px-5 pb-24 pt-14">
      <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.7fr_1fr]">
        <div>
          <BrandMark />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Tecnologia próxima de quem empreende. Sites e apps com a sua marca, feitos para o seu negócio
            local.
          </p>
        </div>
        <nav
          aria-label="Links do rodapé"
          className="flex flex-col items-start gap-3 text-sm text-muted-foreground"
        >
          <h2 className="mb-1 text-sm font-semibold text-foreground">Explore</h2>
          <Link to="/" className="hover:text-accent">
            Home
          </Link>
          <Link to="/solucoes" className="hover:text-accent">
            Soluções / Aplicativos
          </Link>
          <Link to="/orcamento" className="hover:text-accent">
            Solicitar orçamento
          </Link>
        </nav>
        <div className="text-sm">
          <h2 className="text-sm font-semibold">Vamos conversar?</h2>
          <a
            href="mailto:Augustosulver@gmail.com"
            className="mt-4 flex items-center gap-2 break-all text-muted-foreground hover:text-accent"
          >
            <Mail className="size-4 shrink-0" />
            Augustosulver@gmail.com
          </a>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-2 text-accent"
          >
            WhatsApp · (47) 99731-1348 <ArrowUpRight className="size-4" />
          </a>
        </div>
      </div>
      <div className="mx-auto mt-12 flex max-w-6xl flex-col justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
        <p>© 2026 Sulver Design • CNPJ: 68.992.280/0001-03 • Todos os direitos reservados.</p>
        <p>Feito para aproximar negócios e pessoas.</p>
      </div>
    </footer>
  );
}
