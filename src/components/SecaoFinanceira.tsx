"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { formatarReais, lerDinheiro } from "@/lib/dinheiro";
import type { Campo, Formulario } from "@/lib/formulario";

interface Props {
  form: Formulario;
  onMudar: (campo: Campo, valor: string) => void;
}

export function SecaoFinanceira({ form, onMudar }: Props) {
  // começa sempre oculto: um cliente pode estar olhando a tela
  const [visivel, setVisivel] = useState(false);
  const total = lerDinheiro(form.valor_total);
  const sinal = lerDinheiro(form.sinal_pago);
  const saldo = typeof total === "number" && sinal !== undefined ? total - (sinal ?? 0) : null;

  return (
    <section className="rounded-xl border border-slate-200 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-bold">Financeiro</h3>
        <button type="button" className="botao-secundario" onClick={() => setVisivel((v) => !v)} aria-pressed={visivel}>
          {visivel ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
          {visivel ? "Ocultar valores" : "Mostrar valores"}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {(["valor_total", "sinal_pago"] as const).map((campo) => (
          <label key={campo} className="block">
            <span className="rotulo">{campo === "valor_total" ? "Valor total (R$)" : "Sinal pago (R$)"}</span>
            {visivel ? (
              <input className="campo" inputMode="decimal" placeholder="0,00" value={form[campo]} onChange={(e) => onMudar(campo, e.target.value)} />
            ) : (
              <input className="campo" disabled value="R$ ••••••" readOnly />
            )}
          </label>
        ))}
        <div>
          <span className="rotulo">Saldo restante</span>
          <p className="flex min-h-11 items-center text-lg font-bold" data-testid="saldo">
            {!visivel ? "R$ ••••••" : saldo === null ? "—" : formatarReais(saldo)}
          </p>
        </div>
      </div>
    </section>
  );
}
