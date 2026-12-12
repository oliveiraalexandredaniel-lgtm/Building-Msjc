"use client";
import { useState, type FormEvent } from "react";
import { Hammer, LogIn } from "lucide-react";
import { supabase } from "@/lib/supabase";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password: senha });
    setEnviando(false);
    if (error)
      setErro(
        error.code === "invalid_credentials"
          ? "E-mail ou senha incorretos."
          : "Não foi possível entrar. Verifique a internet e tente novamente.",
      );
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <form onSubmit={entrar} className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-slate-900 p-2.5 text-white">
            <Hammer size={22} aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-bold">Building-Msjc</h1>
            <p className="text-sm text-slate-500">Pedidos e produção</p>
          </div>
        </div>
        <label className="block">
          <span className="rotulo">E-mail</span>
          <input className="campo" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block">
          <span className="rotulo">Senha</span>
          <input className="campo" type="password" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} />
        </label>
        {erro && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{erro}</p>}
        <button className="botao-primario w-full" disabled={enviando}>
          <LogIn size={18} aria-hidden /> {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
