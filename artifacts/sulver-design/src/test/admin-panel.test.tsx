import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminPanel } from "@/components/admin/AdminPanel";

const api = vi.hoisted(() => ({
  getAdminSession: vi.fn(),
  loginAdmin: vi.fn(),
  logoutAdmin: vi.fn(),
  getDashboardSummary: vi.fn(),
  getAdminContacts: vi.fn(),
  markContactResponded: vi.fn(),
  getAdminConversations: vi.fn(),
  getAdminConversation: vi.fn(),
}));

vi.mock("@/lib/admin-api", () => api);

const conversationId = "75b1e5e1-5438-4f6e-a1d4-762ff9cf5b21";
const contact = {
  id: 17,
  name: "Contato de teste",
  phone: "47999990000",
  email: "contato@example.com",
  businessType: "Oficina",
  message: "Quero conversar sobre um site.",
  createdAt: "2026-12-23T00:00:00Z",
  respondedAt: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  api.getAdminSession.mockRejectedValue(
    Object.assign(new Error("Autenticação necessária."), { status: 401 }),
  );
  api.loginAdmin.mockResolvedValue({ authenticated: true, csrfToken: "csrf-value" });
  api.logoutAdmin.mockResolvedValue({ ok: true });
  api.getDashboardSummary.mockResolvedValue({
    visits30d: 28,
    interactions30d: 7,
    conversations: 1,
    quoteRequests: 1,
    openContacts: 1,
  });
  api.getAdminContacts.mockResolvedValue({ contacts: [contact] });
  api.markContactResponded.mockResolvedValue({
    contact: { ...contact, respondedAt: "2026-12-23T00:01:00Z" },
  });
  api.getAdminConversations.mockResolvedValue({
    conversations: [
      {
        id: conversationId,
        createdAt: "2026-12-23T00:00:00Z",
        lastMessageAt: "2026-12-23T00:01:00Z",
        lastMessage: "Quero saber mais.",
        messageCount: 2,
      },
    ],
  });
  api.getAdminConversation.mockResolvedValue({
    conversation: {
      id: conversationId,
      createdAt: "2026-12-23T00:00:00Z",
      messages: [
        {
          id: 1,
          role: "user",
          content: "Quero saber mais.",
          createdAt: "2026-12-23T00:00:00Z",
        },
        {
          id: 2,
          role: "assistant",
          content: "Claro, posso ajudar.",
          createdAt: "2026-12-23T00:01:00Z",
        },
      ],
    },
  });
});

describe("private admin panel", () => {
  it("keeps customer content hidden until login, then manages contacts and chat history", async () => {
    render(<AdminPanel />);

    await screen.findByRole("heading", { name: "Bom ter você de volta." });
    expect(screen.queryByText("Contato de teste")).not.toBeInTheDocument();

    fireEvent.change(screen.getByTestId("input-admin-email"), {
      target: { value: "admin@example.test" },
    });
    fireEvent.change(screen.getByTestId("input-admin-password"), {
      target: { value: "a-long-private-password" },
    });
    fireEvent.click(screen.getByTestId("button-admin-login"));

    await screen.findByText("Contatos recentes");
    expect(await screen.findByTestId("metric-visitas")).toHaveTextContent("28");
    expect(screen.getByText("Contato de teste")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("tab-admin-contacts"));
    const contactRow = screen.getByTestId("row-admin-contact-17");
    expect(within(contactRow).getByTestId("link-contact-whatsapp-17")).toHaveAttribute(
      "href",
      "https://wa.me/5547999990000",
    );
    expect(
      within(contactRow).queryByTestId("button-mark-contact-responded-17"),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("tab-admin-conversations"));
    fireEvent.click(screen.getByTestId(`button-select-conversation-${conversationId}`));
    expect(await screen.findByText("Claro, posso ajudar.")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("button-admin-logout"));
    await screen.findByRole("heading", { name: "Bom ter você de volta." });
    expect(screen.queryByText("Contato de teste")).not.toBeInTheDocument();
  });
});
