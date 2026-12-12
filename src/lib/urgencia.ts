import { diasEntre, formatarDiaMes, somarDias } from "./datas.ts";
import type { Status } from "./types.ts";

export type Urgencia = "critico" | "atencao" | "no_prazo" | "concluido";

export const NOME_URGENCIA: Record<Urgencia, string> = {
  critico: "Crítico",
  atencao: "Atenção",
  no_prazo: "No prazo",
  concluido: "Concluído",
};

// Folgas, em dias corridos, somadas a dias_fabricacao.
export const FOLGA_CRITICA = 2; // até aqui (inclusive) é CRÍTICO
export const FOLGA_ATENCAO = 6; // até aqui (inclusive) é ATENÇÃO

export function estaConcluido(status: Status): boolean {
  return status === "Finalizado" || status === "Entregue";
}

export function calcularUrgencia(
  pedido: { prazo_entrega: string; dias_fabricacao: number; status: Status },
  hoje: string,
) {
  const restantes = diasEntre(hoje, pedido.prazo_entrega);
  const iniciarAte = somarDias(pedido.prazo_entrega, -pedido.dias_fabricacao);
  const folga = restantes - pedido.dias_fabricacao;

  const nivel: Urgencia = estaConcluido(pedido.status)
    ? "concluido"
    : folga <= FOLGA_CRITICA
      ? "critico"
      : folga <= FOLGA_ATENCAO
        ? "atencao"
        : "no_prazo";

  let selo: string;
  if (nivel === "concluido") {
    selo = pedido.status.toUpperCase();
  } else {
    const prazo =
      restantes < 0
        ? `ATRASADO HÁ ${-restantes} ${restantes === -1 ? "DIA" : "DIAS"}`
        : restantes === 0
          ? "ENTREGA HOJE"
          : restantes === 1
            ? "FALTA 1 DIA"
            : `FALTAM ${restantes} DIAS`;
    selo = `${prazo} • Iniciar até ${formatarDiaMes(iniciarAte)}`;
  }

  return { nivel, restantes, iniciarAte, selo };
}
