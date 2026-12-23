import type { AnchorHTMLAttributes, ReactNode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/site/Footer";
import { SolutionDemo } from "@/components/site/SolutionDemo";
import { SolutionsGallery } from "@/components/site/SolutionsGallery";
import { WebsiteDemoExperience } from "@/components/site/WebsiteDemoExperience";
import { solutions } from "@/components/site/solutions";

const { navigateMock } = vi.hoisted(() => ({ navigateMock: vi.fn() }));

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => navigateMock,
}));

describe("Website solution", () => {
  it("filters the gallery to Websites and opens its interactive demo", () => {
    render(<SolutionsGallery />);

    fireEvent.click(screen.getByRole("tab", { name: "Websites" }));
    const websiteCard = screen
      .getByRole("heading", { name: "Criação de Websites" })
      .closest("article");
    expect(websiteCard).not.toBeNull();
    expect(within(websiteCard!).getByRole("link", { name: /Solicitar este site/ })).toHaveAttribute(
      "href",
      "/orcamento",
    );

    fireEvent.click(within(websiteCard!).getByRole("button", { name: "Testar Demo" }));
    expect(screen.getByText("Escolha o tipo de site")).toBeInTheDocument();
  });

  it("updates the preview style, color, visible sections, and quote link", () => {
    render(<WebsiteDemoExperience />);

    fireEvent.click(screen.getByRole("button", { name: "Landing Page" }));
    expect(screen.getByTestId("website-preview")).toHaveAttribute("data-style", "landing");

    fireEvent.click(screen.getByRole("button", { name: "Selecionar cor Azul" }));
    expect(screen.getByTestId("website-preview")).toHaveAttribute("data-color", "azul");

    fireEvent.click(screen.getByRole("button", { name: "Serviços" }));
    expect(screen.queryByTestId("website-preview-services")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Serviços" }));
    expect(screen.getByTestId("website-preview-services")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Loja virtual" }));
    expect(screen.getByTestId("website-preview")).toHaveAttribute("data-style", "store");
    expect(screen.getByText("Essencial")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Pedir orçamento/ })).toHaveAttribute(
      "href",
      "/orcamento",
    );
  });

  it("shows the provided CNPJ and keeps admin controls out of the public footer", () => {
    const { container } = render(<Footer />);

    expect(container.textContent).toContain(
      "© 2026 Sulver Design • CNPJ: 68.992.280/0001-03 • Todos os direitos reservados.",
    );
    expect(screen.queryByText(/admin|painel|login/i)).not.toBeInTheDocument();
  });

  it("opens the private panel only after five quick clicks on the CNPJ", () => {
    navigateMock.mockClear();
    render(<Footer />);

    const cnpj = screen.getByRole("button", { name: "CNPJ 68.992.280/0001-03" });
    for (let click = 0; click < 4; click += 1) fireEvent.click(cnpj);
    expect(navigateMock).not.toHaveBeenCalled();
    fireEvent.click(cnpj);

    expect(navigateMock).toHaveBeenCalledTimes(1);
    expect(navigateMock).toHaveBeenCalledWith({ to: "/painel-sulver" });
  });

  it("renders the website-specific demo from the solution card action", () => {
    const websiteSolution = solutions.find((solution) => solution.segment === "websites");
    if (!websiteSolution) throw new Error("Website solution is missing");

    render(<SolutionDemo solution={websiteSolution} />);
    fireEvent.click(screen.getByRole("button", { name: "Testar Demo" }));

    expect(screen.getByText("Escolha o tipo de site")).toBeInTheDocument();
  });
});
