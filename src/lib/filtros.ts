import type { PedidoResumo, Status } from "./types.ts";
import { calcularUrgencia, estaConcluido, type Urgencia } from "./urgencia.ts";

export type FiltroStatus = "Todos" | "Ativos" | Status;
export type FiltroUrgencia = "todas" | Urgencia;

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function filtrarEOrdenar<T extends PedidoResumo>(
  pedidos: T[],
  { busca, status, urgencia }: { busca: string; status: FiltroStatus; urgencia: FiltroUrgencia },
  hoje: string,
): T[] {
  const termo = normalizar(busca.trim());

  return pedidos
    .filter((p) => {
      if (status === "Ativos" && estaConcluido(p.status)) return false;
      if (status !== "Todos" && status !== "Ativos" && p.status !== status) return false;
      if (urgencia !== "todas" && calcularUrgencia(p, hoje).nivel !== urgencia) return false;
      if (!termo) return true;
      return [p.cliente_nome, p.mdfs, p.puxadores, p.itens_pedido].some((campo) =>
        normalizar(campo ?? "").includes(termo),
      );
    })
    .sort(
      (a, b) =>
        Number(estaConcluido(a.status)) - Number(estaConcluido(b.status)) ||
        a.prazo_entrega.localeCompare(b.prazo_entrega) ||
        a.cliente_nome.localeCompare(b.cliente_nome, "pt-BR"),
    );
}
