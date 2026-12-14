import { lerDinheiro } from "./dinheiro.ts";
import type { Pedido, PedidoPatch, Status } from "./types.ts";

/** Tudo como texto, do jeito que os campos da tela trabalham. */
export interface Formulario {
  cliente_nome: string;
  vendedor: string;
  prazo_entrega: string;
  dias_fabricacao: string;
  status: Status;
  endereco: string;
  itens_pedido: string;
  mdfs: string;
  puxadores: string;
  detalhes_importantes: string;
  valor_total: string;
  sinal_pago: string;
}

export type Campo = keyof Formulario;

const dinheiroParaTexto = (v: number | null | undefined) =>
  v == null ? "" : Number(v).toFixed(2).replace(".", ",");

export function paraFormulario(p: Pedido | null, vendedorPadrao = ""): Formulario {
  return {
    cliente_nome: p?.cliente_nome ?? "",
    vendedor: p ? (p.vendedor ?? "") : vendedorPadrao,
    prazo_entrega: p?.prazo_entrega ?? "",
    dias_fabricacao: String(p?.dias_fabricacao ?? 5),
    status: p?.status ?? "Compra de material",
    endereco: p?.endereco ?? "",
    itens_pedido: p?.itens_pedido ?? "",
    mdfs: p?.mdfs ?? "",
    puxadores: p?.puxadores ?? "",
    detalhes_importantes: p?.detalhes_importantes ?? "",
    valor_total: dinheiroParaTexto(p?.valor_total),
    sinal_pago: dinheiroParaTexto(p?.sinal_pago),
  };
}

export function validar(f: Formulario): string | null {
  if (!f.cliente_nome.trim()) return "Informe o nome do cliente.";
  if (!f.prazo_entrega) return "Informe o prazo de entrega.";
  const dias = Number(f.dias_fabricacao);
  if (f.dias_fabricacao.trim() === "" || !Number.isInteger(dias) || dias < 0 || dias > 365)
    return "Dias de fabricação deve ser um número inteiro entre 0 e 365.";
  if (lerDinheiro(f.valor_total) === undefined) return "Valor total inválido. Ex.: 12.500,00";
  if (lerDinheiro(f.sinal_pago) === undefined) return "Sinal pago inválido. Ex.: 5.000,00";
  return null;
}

/** Converte só os campos informados — salvar não sobrescreve o que não foi mexido. */
export function paraPatch(f: Formulario, campos: Campo[]): PedidoPatch {
  const patch: Record<string, unknown> = {};
  for (const c of campos) {
    if (c === "dias_fabricacao") patch[c] = Number(f[c]);
    else if (c === "valor_total" || c === "sinal_pago") patch[c] = lerDinheiro(f[c]) ?? null;
    else if (c === "cliente_nome") patch[c] = f[c].trim();
    else if (c === "prazo_entrega" || c === "status") patch[c] = f[c];
    else patch[c] = f[c].trim() || null;
  }
  return patch as PedidoPatch;
}
