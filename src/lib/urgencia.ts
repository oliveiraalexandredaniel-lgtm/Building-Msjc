import { diasEntre, formatarDiaMes, somarDias } from "./datas.ts";
import type { Status } from "./types.ts";

export type Urgencia = "critico" | "atencao" | "no_prazo" | "concluido";

export const NOME_URGENCIA: Record<Urgencia, string> = {
  critico: "Crítico",
  atencao: "Atenção",
  no_prazo: "No prazo",
  concluido: "Concluído",
};

// Limites de prazo em dias corridos até a entrega.
export const LIMITE_CRITICO = 15; // até 15 dias é CRÍTICO (vermelho)
export const LIMITE_ATENCAO = 30; // de 16 a 30 dias é ATENÇÃO (laranja)

export function estaConcluido(status: Status): boolean {
  return status === "Finalizado" || status === "Entregue";
}

export function calcularUrgencia(
  pedido: { prazo_entrega: string; dias_fabricacao: number; status: Status },
  hoje: string,
) {
  const restantes = diasEntre(hoje, pedido.prazo_entrega);
  const iniciarAte = somarDias(pedido.prazo_entrega, -pedido.dias_fabricacao);

  const nivel: Urgencia = estaConcluido(pedido.status)
    ? "concluido"
    : restantes <= LIMITE_CRITICO
      ? "critico"
      : restantes <= LIMITE_ATENCAO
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