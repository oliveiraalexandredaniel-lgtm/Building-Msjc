"use client";
import { useCallback, useMemo, useState } from "react";
import { Cabecalho } from "./Cabecalho";
import { CartaoPedido } from "./CartaoPedido";
import { ModalPedido } from "./ModalPedido";
import { useHoje } from "@/hooks/useHoje";
import { usePedidos } from "@/hooks/usePedidos";
import { filtrarEOrdenar, type FiltroStatus, type FiltroUrgencia } from "@/lib/filtros";
import { supabase } from "@/lib/supabase";

export function Painel({ email }: { email: string }) {
  const loja = usePedidos();
  const hoje = useHoje();
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState<FiltroStatus>("Ativos");
  const [urgencia, setUrgencia] = useState<FiltroUrgencia>("todas");
  // null = fechado; "novo" = criando; outro = id do pedido aberto
  const [aberto, setAberto] = useState<string | null>(null);

  const visiveis = useMemo(
    // "Concluído" na urgência só faz sentido olhando todos os status
    () => filtrarEOrdenar(loja.pedidos, { busca, urgencia, status: urgencia === "concluido" && status === "Ativos" ? "Todos" : status }, hoje),
    [loja.pedidos, busca, status, urgencia, hoje],
  );

  const fechar = useCallback(() => setAberto(null), []);

  return (
    <>
      <Cabecalho
        email={email}
        aoVivo={loja.aoVivo}
        busca={busca}
        status={status}
        urgencia={urgencia}
        onBusca={setBusca}
        onStatus={setStatus}
        onUrgencia={setUrgencia}
        onNovo={() => setAberto("novo")}
        onSair={() => supabase().auth.signOut({ scope: "local" })}
      />

      <main className="mx-auto max-w-7xl p-4">
        {loja.erro && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
            {loja.erro}
            <button className="botao-secundario" onClick={loja.recarregar}>Tentar novamente</button>
          </div>
        )}

        {loja.carregando ? (
          <p className="py-16 text-center text-slate-500">Carregando pedidos…</p>
        ) : visiveis.length === 0 ? (
          <p className="py-16 text-center text-slate-500">
            {loja.pedidos.length === 0 ? "Nenhum pedido ainda. Toque em “Novo Pedido” para começar." : "Nenhum pedido com esses filtros."}
          </p>
        ) : (
          <>
            <p className="mb-3 text-sm text-slate-500">{visiveis.length} {visiveis.length === 1 ? "pedido" : "pedidos"}</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visiveis.map((p) => (
                <CartaoPedido key={p.id} pedido={p} hoje={hoje} salvando={loja.salvando.has(p.id)} onAbrir={setAberto} />
              ))}
            </div>
          </>
        )}
      </main>

      {aberto && (
        <ModalPedido
          key={aberto}
          id={aberto === "novo" ? null : aberto}
          pedido={loja.pedidos.find((p) => p.id === aberto) ?? null}
          email={email}
          hoje={hoje}
          loja={loja}
          onFechar={fechar}
          onCriado={setAberto}
        />
      )}
    </>
  );
}
