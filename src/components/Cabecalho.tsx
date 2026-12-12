import { Hammer, LogOut, Plus, Search } from "lucide-react";
import type { FiltroStatus, FiltroUrgencia } from "@/lib/filtros";
import { STATUS } from "@/lib/types";
import { NOME_URGENCIA, type Urgencia } from "@/lib/urgencia";

interface Props {
  email: string;
  aoVivo: boolean;
  busca: string;
  status: FiltroStatus;
  urgencia: FiltroUrgencia;
  onBusca: (v: string) => void;
  onStatus: (v: FiltroStatus) => void;
  onUrgencia: (v: FiltroUrgencia) => void;
  onNovo: () => void;
  onSair: () => void;
}

export function Cabecalho(p: Props) {
  return (
    <header className="border-b border-slate-200 bg-white md:sticky md:top-0 md:z-10">
      <div className="mx-auto max-w-7xl space-y-3 p-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-slate-900 p-2 text-white">
            <Hammer size={20} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg leading-tight font-bold">Building-Msjc</h1>
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className={`h-2 w-2 shrink-0 rounded-full ${p.aoVivo ? "bg-green-600" : "bg-orange-500"}`} />
              <span className="truncate">{p.aoVivo ? "Ao vivo" : "Reconectando…"} · {p.email}</span>
            </p>
          </div>
          <button className="botao-primario" onClick={p.onNovo}>
            <Plus size={18} aria-hidden /> Novo Pedido
          </button>
          <button className="botao-secundario !px-3" onClick={p.onSair} aria-label="Sair" title="Sair">
            <LogOut size={18} aria-hidden />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-[1fr_13rem_11rem]">
          <label className="relative col-span-2 md:col-span-1">
            <span className="sr-only">Buscar</span>
            <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              type="search"
              className="campo !pl-10"
              placeholder="Buscar cliente, MDF, puxador ou item"
              value={p.busca}
              onChange={(e) => p.onBusca(e.target.value)}
            />
          </label>
          <select className="campo" aria-label="Filtrar por status" value={p.status} onChange={(e) => p.onStatus(e.target.value as FiltroStatus)}>
            <option value="Ativos">Ativos</option>
            <option value="Todos">Todos</option>
            {STATUS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select className="campo" aria-label="Filtrar por urgência" value={p.urgencia} onChange={(e) => p.onUrgencia(e.target.value as FiltroUrgencia)}>
            <option value="todas">Toda urgência</option>
            {(Object.keys(NOME_URGENCIA) as Urgencia[]).map((u) => (
              <option key={u} value={u}>{NOME_URGENCIA[u]}</option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
