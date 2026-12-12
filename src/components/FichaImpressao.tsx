"use client";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import { formatarData, hojeIso } from "@/lib/datas";
import type { Pedido } from "@/lib/types";
import { calcularUrgencia } from "@/lib/urgencia";

/** Ficha de bancada: somente dados técnicos — nenhum valor financeiro. */
export function FichaImpressao({ pedido, onFechar }: { pedido: Pedido; onFechar: () => void }) {
  const { iniciarAte } = calcularUrgencia(pedido, hojeIso());

  useEffect(() => {
    const titulo = document.title;
    document.title = `Ficha - ${pedido.cliente_nome}`; // nome sugerido ao salvar em PDF
    return () => {
      document.title = titulo;
    };
  }, [pedido.cliente_nome]);

  return createPortal(
    <div className="ficha-camada fixed inset-0 z-50 overflow-auto bg-slate-700 p-3 sm:p-6">
      <div className="nao-imprimir mx-auto mb-3 flex max-w-[210mm] justify-end gap-2">
        <button className="botao-secundario" onClick={onFechar}>
          <X size={18} aria-hidden /> Voltar
        </button>
        <button className="botao-primario" onClick={() => window.print()}>
          <Printer size={18} aria-hidden /> Imprimir
        </button>
      </div>

      <article className="ficha mx-auto shadow-xl">
        <header className="mb-4 border-b-4 border-black pb-3">
          <p className="text-xs font-semibold tracking-widest uppercase">Building-Msjc · Ficha de produção</p>
          <h1 className="text-3xl font-black break-words">{pedido.cliente_nome}</h1>
        </header>

        <dl className="mb-4 grid grid-cols-3 border-t border-l border-black text-sm">
          {[
            ["Entrega", formatarData(pedido.prazo_entrega)],
            ["Iniciar até", formatarData(iniciarAte)],
            ["Dias de fabricação", String(pedido.dias_fabricacao)],
            ["Status", pedido.status],
            ["Vendedor", pedido.vendedor || "—"],
            ["Impresso em", formatarData(hojeIso())],
          ].map(([rotulo, valor]) => (
            <div key={rotulo} className="border-r border-b border-black p-2">
              <dt className="text-[10px] font-bold tracking-wide uppercase">{rotulo}</dt>
              <dd className="text-base font-bold">{valor}</dd>
            </div>
          ))}
        </dl>

        {[
          ["Endereço", pedido.endereco],
          ["Itens do pedido", pedido.itens_pedido],
          ["MDFs (cores e espessuras)", pedido.mdfs],
          ["Puxadores", pedido.puxadores],
          ["Detalhes importantes", pedido.detalhes_importantes],
        ].map(([titulo, texto]) => (
          <section key={titulo} className="ficha-bloco mb-3 border border-black">
            <h2 className="border-b border-black px-2 py-1 text-xs font-black tracking-wide uppercase">{titulo}</h2>
            <p className="min-h-10 px-2 py-1.5 text-base break-words whitespace-pre-wrap">{texto || "—"}</p>
          </section>
        ))}

        {pedido.pdf_nome_original && <p className="text-xs">Desenho técnico no sistema: {pedido.pdf_nome_original}</p>}
      </article>
    </div>,
    document.body,
  );
}
