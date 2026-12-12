"use client";
import { LoginForm } from "@/components/LoginForm";
import { Painel } from "@/components/Painel";
import { useSessao } from "@/hooks/useSessao";
import { supabaseConfigurado } from "@/lib/supabase";

export default function Home() {
  const sessao = useSessao();

  if (!supabaseConfigurado)
    return (
      <Aviso>
        Falta configurar o Supabase: defina <code>NEXT_PUBLIC_SUPABASE_URL</code> e{" "}
        <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> e gere o app novamente (veja o README).
      </Aviso>
    );
  if (sessao === undefined) return <Aviso>Carregando…</Aviso>;
  if (!sessao) return <LoginForm />;
  return <Painel key={sessao.user.id} email={sessao.user.email ?? ""} />;
}

function Aviso({ children }: { children: React.ReactNode }) {
  return <p className="mx-auto max-w-md p-8 text-center text-slate-600">{children}</p>;
}
