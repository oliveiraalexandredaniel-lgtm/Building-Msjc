"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { COLUNAS_RESUMO, type Pedido, type PedidoPatch, type PedidoResumo } from "@/lib/types";

type Mapa = Record<string, Pedido>;
interface Pendente {
  token: string;
  id: string;
  patch: PedidoPatch;
  novo?: Pedido;
}

const maisNovo = (a: Pedido, b: Pedido) => Date.parse(a.updated_at) > Date.parse(b.updated_at);

/**
 * Estado = dados confirmados pelo servidor (mapa) + alterações ainda em envio
 * (pendentes). A tela mostra os dois somados; se o envio falhar, basta
 * descartar o pendente que a tela volta sozinha ao valor correto.
 */
export function usePedidos() {
  const [mapa, setMapa] = useState<Mapa>({});
  const [pendentes, setPendentes] = useState<Pendente[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [aoVivo, setAoVivo] = useState(false);
  const [versao, setVersao] = useState(0); // muda a cada recarga completa
  const chegaramNaRecarga = useRef(new Set<string>());

  const mesclar = useCallback((linha: Pedido) => {
    chegaramNaRecarga.current.add(linha.id);
    setMapa((m) => {
      const atual = m[linha.id];
      if (atual && maisNovo(atual, linha)) return m;
      return { ...m, [linha.id]: { ...atual, ...linha } };
    });
  }, []);

  const recarregar = useCallback(async () => {
    chegaramNaRecarga.current.clear();
    const linhas: PedidoResumo[] = [];
    // O Supabase devolve no máximo 1000 linhas por consulta.
    for (let de = 0; ; de += 1000) {
      const { data, error } = await supabase()
        .from("pedidos")
        .select(COLUNAS_RESUMO)
        .order("prazo_entrega")
        .order("id")
        .range(de, de + 999);
      if (error) {
        setErro("Não foi possível carregar os pedidos. Verifique a internet.");
        setCarregando(false);
        return;
      }
      linhas.push(...(data as unknown as PedidoResumo[]));
      if (data.length < 1000) break;
    }
    setMapa((m) => {
      const novoMapa: Mapa = {};
      for (const l of linhas) {
        const atual = m[l.id];
        novoMapa[l.id] = atual && maisNovo(atual, l) ? atual : { ...atual, ...l };
      }
      // não perder o que chegou em tempo real enquanto a consulta rodava
      for (const id of chegaramNaRecarga.current) if (m[id]) novoMapa[id] ??= m[id];
      return novoMapa;
    });
    setErro(null);
    setCarregando(false);
    setVersao((v) => v + 1);
  }, []);

  useEffect(() => {
    recarregar();

    const canal = supabase()
      .channel("pedidos-ao-vivo")
      .on("postgres_changes", { event: "*", schema: "public", table: "pedidos" }, (evento) => {
        if (evento.eventType === "DELETE") {
          const { id } = evento.old as { id: string };
          setMapa(({ [id]: _removido, ...resto }) => resto);
        } else {
          mesclar(evento.new as Pedido);
        }
      })
      .subscribe((estado) => {
        setAoVivo(estado === "SUBSCRIBED");
        // ao (re)conectar, busca o que mudou enquanto estava desconectado
        if (estado === "SUBSCRIBED") recarregar();
      });

    const aoVoltar = () => {
      if (document.visibilityState === "visible") recarregar();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("online", aoVoltar);

    return () => {
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("online", aoVoltar);
      supabase().removeChannel(canal);
    };
  }, [recarregar, mesclar]);

  const carregarDetalhes = useCallback(
    async (id: string) => {
      const { data, error } = await supabase().from("pedidos").select("*").eq("id", id).single();
      if (error) throw error;
      mesclar(data as Pedido);
    },
    [mesclar],
  );

  const salvar = useCallback(
    async (id: string, patch: PedidoPatch) => {
      const token = crypto.randomUUID();
      setPendentes((p) => [...p, { token, id, patch }]);
      try {
        const { data, error } = await supabase()
          .from("pedidos")
          .update(patch)
          .eq("id", id)
          .select("*")
          .single();
        if (error) throw error;
        mesclar(data as Pedido);
      } finally {
        setPendentes((p) => p.filter((x) => x.token !== token));
      }
    },
    [mesclar],
  );

  const criar = useCallback(
    async (novo: Pedido) => {
      const token = crypto.randomUUID();
      setPendentes((p) => [...p, { token, id: novo.id, patch: {}, novo }]);
      try {
        const { updated_at: _u, ultima_alteracao_por: _a, ...linha } = novo;
        const { data, error } = await supabase().from("pedidos").insert(linha).select("*").single();
        if (error) throw error;
        mesclar(data as Pedido);
      } finally {
        setPendentes((p) => p.filter((x) => x.token !== token));
      }
    },
    [mesclar],
  );

  const { pedidos, salvando } = useMemo(() => {
    const visivel: Mapa = { ...mapa };
    for (const p of pendentes) {
      if (p.novo) visivel[p.id] ??= p.novo;
      else if (visivel[p.id]) visivel[p.id] = { ...visivel[p.id], ...p.patch };
    }
    return { pedidos: Object.values(visivel), salvando: new Set(pendentes.map((p) => p.id)) };
  }, [mapa, pendentes]);

  return { pedidos, salvando, carregando, erro, aoVivo, versao, recarregar, carregarDetalhes, salvar, criar };
}
