import { memo } from "react";
import { FileText, FileX2, Hammer, User } from "lucide-react";
import { formatarData } from "@/lib/datas";
import type { PedidoResumo } from "@/lib/types";
import { calcularUrgencia, NOME_URGENCIA, type Urgencia } from "@/lib/urgencia";

export const COR_URGENCIA: Record<Urgencia, string> = {
  critico: "bg-red-700 text-white",
  atencao: "bg-orange-400 text-slate-950",
  no_prazo: "bg-green-700 text-white",
  concluido: "bg-slate-200 text-slate-700",
};

interface Props {
  pedido: PedidoResumo;
  hoje: string;
  salvando: boolean;
  onAbrir: (id: string) => void;
}

export const CartaoPedido = memo(function CartaoPedido({ pedido, hoje, salvando, onAbrir }: Props) {
  const u = calcularUrgencia(pedido, hoje);

  return (
    <button
      type="button"
      onClick={() => onAbrir(pedido.id)}
      className="flex cursor-pointer flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      <div className={`px-4 py-2.5 ${COR_URGENCIA[u.nivel]}`}>
        <span className="sr-only">{NOME_URGENCIA[u.nivel]}: </span>
        <p className="text-sm font-bold tracking-wide">{u.selo}</p>
        <p className="text-xs opacity-90">Entrega: {formatarData(pedido.prazo_entrega)}</p>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="text-lg leading-snug font-bold break-words">{pedido.cliente_nome}</h2>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Hammer size={14} aria-hidden /> {pedido.dias_fabricacao} {pedido.dias_fabricacao === 1 ? "dia" : "dias"}
          </span>
          <span className="inline-flex items-center gap-1">
            <User size={14} aria-hidden /> {pedido.vendedor || "Sem vendedor"}
          </span>
        </p>
        {pedido.itens_pedido && <p className="line-clamp-3 text-sm whitespace-pre-line">{pedido.itens_pedido}</p>}
        {pedido.mdfs && (
          <p className="line-clamp-2 text-sm whitespace-pre-line text-slate-500">
            <span className="font-semibold">MDF:</span> {pedido.mdfs}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
            {pedido.status}
          </span>
          {pedido.pdf_url ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900">
              <FileText size={15} aria-hidden /> PDF anexado
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <FileX2 size={15} aria-hidden /> Sem PDF
            </span>
          )}
        </div>
      </div>

      <p className="truncate border-t border-slate-100 px-4 py-2 text-xs text-slate-400">
        {salvando ? "Salvando…" : `Editado por ${pedido.ultima_alteracao_por ?? "—"}`}
      </p>
    </button>
  );
});
