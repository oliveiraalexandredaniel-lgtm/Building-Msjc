export const STATUS = [
  "Compra de material",
  "Aguardando Início",
  "Em Fabricação",
  "Finalizado",
  "Entregue",
] as const;

export type Status = (typeof STATUS)[number];

/** Campos leves, usados na grade de cartões. */
export interface PedidoResumo {
  id: string;
  cliente_nome: string;
  vendedor: string | null;
  prazo_entrega: string; // AAAA-MM-DD
  dias_fabricacao: number;
  status: Status;
  itens_pedido: string | null;
  mdfs: string | null;
  puxadores: string | null;
  pdf_url: string | null;
  pdf_nome_original: string | null;
  ultima_alteracao_por: string | null;
  updated_at: string;
}

/** Campos buscados somente quando o cartão é aberto. */
export interface PedidoDetalhes {
  endereco: string | null;
  detalhes_importantes: string | null;
  valor_total: number | null;
  sinal_pago: number | null;
  criado_por: string | null;
}

export type Pedido = PedidoResumo & Partial<PedidoDetalhes>;
export type PedidoPatch = Partial<Omit<Pedido, "id">>;

export const COLUNAS_RESUMO =
  "id,cliente_nome,vendedor,prazo_entrega,dias_fabricacao,status,itens_pedido,mdfs,puxadores,pdf_url,pdf_nome_original,ultima_alteracao_por,updated_at";
