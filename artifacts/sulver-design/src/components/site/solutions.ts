import cardapio from "@/assets/app-cardapio.jpg";
import agendamento from "@/assets/app-agendamento.jpg";
import oficina from "@/assets/app-oficina.jpg";

export type Solution = {
  slug: string;
  title: string;
  tag: string;
  description: string;
  image: string;
  features: string[];
  audience: string;
  segment: "alimentacao" | "beleza" | "automotivo";
};

export const solutions: Solution[] = [
  {
    slug: "cardapio-digital",
    segment: "alimentacao",
    title: "Cardápio Digital & Delivery",
    tag: "Restaurantes · Lanchonetes · Pizzarias",
    description:
      "Chega de perder pedidos em conversas. Seu cliente escolhe, monta o carrinho e pede direto de você.",
    image: cardapio,
    features: [
      "Pedidos direto no WhatsApp",
      "Painel administrativo completo",
      "Link personalizado com sua marca",
    ],
    audience: "Delivery, bares, hamburguerias e açaíterias",
  },
  {
    slug: "agendamento-saloes",
    segment: "beleza",
    title: "Agendamento para Salões",
    tag: "Salões · Barbearias · Estética",
    description:
      "Menos mensagens, mais horários preenchidos. Seu cliente agenda sozinho e você organiza a rotina.",
    image: agendamento,
    features: [
      "Agendamento online 24h",
      "Controle por profissional",
      "Link personalizado com sua marca",
    ],
    audience: "Cabeleireiros, barbearias, manicures e clínicas de estética",
  },
  {
    slug: "ordens-de-servico",
    segment: "automotivo",
    title: "Ordens de Serviço",
    tag: "Oficinas · Borracharias · Auto Center",
    description:
      "Troque o papel por controle. Organize sua oficina ou borracharia e acompanhe cada serviço pelo celular.",
    image: oficina,
    features: [
      "OS com fotos e checklist",
      "Painel administrativo completo",
      "Histórico por veículo",
    ],
    audience: "Oficinas mecânicas, borracharias, lava-rápidos e auto centers",
  },
];
