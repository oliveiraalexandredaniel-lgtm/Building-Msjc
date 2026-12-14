"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Printer, Save, X } from "lucide-react";
import { COR_URGENCIA } from "./CartaoPedido";
import { FichaImpressao } from "./FichaImpressao";
import { SecaoFinanceira } from "./SecaoFinanceira";
import { SecaoPdf } from "./SecaoPdf";
import type { usePedidos } from "@/hooks/usePedidos";
import { paraFormulario, paraPatch, validar, type Campo, type Formulario } from "@/lib/formulario";
import { STATUS, type Pedido, type Status } from "@/lib/types";
import { calcularUrgencia } from "@/lib/urgencia";

interface Props {
  id: string | null; // null = novo pedido
  pedido: Pedido | null;
  email: string;
  hoje: string;
  loja: ReturnType<typeof usePedidos>;
  onFechar: () => void;
  onCriado: (id: string) => void;
}

const ROTULOS: Record<Campo, string> = {
  cliente_nome: "Nome do cliente",
  vendedor: "Vendedor",
  prazo_entrega: "Prazo de entrega",
  dias_fabricacao: "Dias de fabricação",
  status: "Status",
  endereco: "Endereço",
  itens_pedido: "Itens do pedido",
  mdfs: "MDFs (cores e espessuras)",
  puxadores: "Puxadores",
  detalhes_importantes: "Detalhes importantes",
  valor_total: "Valor total",
  sinal_pago: "Sinal pago",
};

function isoParaBr(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

function mascararDataBr(valor: string): string {
  const digitos = valor.replace(/\D/g, "").slice(0, 8);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 4) return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  return `${digitos.slice(0, 2)}/${digitos.slice(2, 4)}/${digitos.slice(4)}`;
}

function brParaIso(br: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br);
  if (!m) return null;
  const dia = Number(m[1]);
  const mes = Number(m[2]);
  const ano = Number(m[3]);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  if (
    data.getUTCFullYear() !== ano ||
    data.getUTCMonth() !== mes - 1 ||
    data.getUTCDate() !== dia
  ) {
    return null;
  }
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export function ModalPedido({ id, pedido, email, hoje, loja, onFechar, onCriado }: Props) {
  const novo = id === null;
  const { carregarDetalhes, versao } = loja;
  // Só os campos que ESTA pessoa mexeu. O resto acompanha o servidor ao vivo.
  const [rascunho, setRascunho] = useState<Partial<Formulario>>({});
  const [origem, setOrigem] = useState<Partial<Formulario>>({}); // valor quando a edição começou
  const [dataBrEditada, setDataBrEditada] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const [imprimir, setImprimir] = useState(false);
  const [carregado, setCarregado] = useState(novo);
  const idNovo = useRef<string>("");

  const base = paraFormulario(pedido, email.split("@")[0]);
  const form: Formulario = { ...base, ...rascunho };
  const alterados = (Object.keys(rascunho) as Campo[]).filter((c) => rascunho[c] !== base[c]);
  const sujo = alterados.length > 0;
  const conflitos = alterados.filter((c) => base[c] !== origem[c]);
  const valorDataBr = dataBrEditada ?? isoParaBr(form.prazo_entrega);

  useEffect(() => {
    if (!id) return;
    carregarDetalhes(id)
      .then(() => {
        setCarregado(true);
        setErro(null);
      })
      .catch(() => setErro("Não foi possível carregar os detalhes deste pedido."));
  }, [id, versao, carregarDetalhes]);

  const fechar = useCallback(() => {
    if (sujo && !window.confirm("Descartar as alterações não salvas?")) return;
    onFechar();
  }, [sujo, onFechar]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (imprimir) setImprimir(false);
      else fechar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [fechar, imprimir]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (!sujo) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [sujo]);

  function mudar(campo: Campo, valor: string) {
    setAviso(null);
    if (!(campo in rascunho)) setOrigem((o) => ({ ...o, [campo]: base[campo] }));
    setRascunho((r) => ({ ...r, [campo]: valor }));
  }

  function mudarDataBr(digitado: string) {
    const mascarado = mascararDataBr(digitado);
    setDataBrEditada(mascarado);
    const iso = brParaIso(mascarado);
    if (iso) {
      mudar("prazo_entrega", iso);
    } else if (mascarado === "") {
      mudar("prazo_entrega", "");
    }
  }

  async function mudarStatus(status: Status) {
    if (novo) return mudar("status", status);
    setErro(null);
    try {
      await loja.salvar(id, { status }); // aparece na hora, sincroniza em segundo plano
    } catch {
      setErro("O status não foi salvo. Verifique a internet e tente novamente.");
    }
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (dataBrEditada !== null && !brParaIso(dataBrEditada)) {
      return setErro("Informe uma data de entrega válida no formato dd/mm/aaaa.");
    }
    const invalido = validar(form);
    if (invalido) return setErro(invalido);

    if (novo) {
      setCriando(true);
      idNovo.current ||= crypto.randomUUID();
      const campos = Object.keys(form) as Campo[];
      try {
        await loja.criar({
          ...(paraPatch(form, campos) as Pedido),
          id: idNovo.current,
          pdf_url: null,
          pdf_nome_original: null,
          updated_at: new Date().toISOString(),
          ultima_alteracao_por: email,
        });
        onCriado(idNovo.current);
      } catch {
        setErro("O pedido não foi criado. Seus dados continuam aqui — tente novamente.");
        setCriando(false);
      }
      return;
    }

    if (!sujo) return;
    const enviado = rascunho;
    const origemEnviada = origem;
    const dataBrEnviada = dataBrEditada;
    const patch = paraPatch(form, alterados);
    setRascunho({});
    setOrigem({});
    setDataBrEditada(null);
    try {
      await loja.salvar(id, patch);
      setAviso("Alterações salvas.");
    } catch {
      setRascunho((r) => ({ ...enviado, ...r }));
      setOrigem((o) => ({ ...o, ...origemEnviada }));
      setDataBrEditada(dataBrEnviada);
      setErro("Não foi possível salvar. Suas alterações continuam aqui — tente novamente.");
    }
  }

  // alguém removeu o pedido direto no banco
  if (!novo && !pedido && !loja.carregando) {
    return (
      <Fundo>
        <div className="m-auto rounded-xl bg-white p-6 text-center">
          <p className="mb-4">Este pedido não existe mais.</p>
          <button className="botao-primario" onClick={onFechar}>Fechar</button>
        </div>
      </Fundo>
    );
  }

  const urgencia = pedido ? calcularUrgencia(pedido, hoje) : null;

  const texto = (campo: Campo, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">
      <span className="rotulo">{ROTULOS[campo]}{extra.required && " *"}</span>
      <input className="campo" name={campo} value={form[campo]} onChange={(e) => mudar(campo, e.target.value)} {...extra} />
    </label>
  );
  const area = (campo: Campo, placeholder: string) => (
    <label className="block">
      <span className="rotulo">{ROTULOS[campo]}</span>
      <textarea className="campo" name={campo} rows={4} placeholder={placeholder} value={form[campo]} onChange={(e) => mudar(campo, e.target.value)} />
    </label>
  );

  return (
    <>
      <Fundo>
        <div role="dialog" aria-modal="true" aria-label={novo ? "Novo pedido" : form.cliente_nome} className="mx-auto flex h-dvh w-full max-w-3xl flex-col bg-white sm:my-6 sm:h-[calc(100dvh-3rem)] sm:rounded-2xl">
          <div className={`flex items-start gap-3 p-4 sm:rounded-t-2xl ${urgencia ? COR_URGENCIA[urgencia.nivel] : "bg-slate-900 text-white"}`}>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-bold break-words">{novo ? "Novo pedido" : pedido!.cliente_nome}</h2>
              {urgencia && <p className="text-sm font-semibold">{urgencia.selo}</p>}
            </div>
            <button type="button" className="botao-secundario !px-3" onClick={fechar} aria-label="Fechar">
              <X size={20} aria-hidden />
            </button>
          </div>

          {!carregado ? (
            <p role="status" className="p-8 text-center text-slate-500">{erro ?? "Carregando detalhes…"}</p>
          ) : (
            <>
              <div className="flex-1 space-y-4 overflow-y-auto p-4">
                <form id="form-pedido" onSubmit={salvar} className="space-y-3" noValidate>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {texto("cliente_nome", { required: true, autoFocus: novo })}
                    {texto("vendedor")}
                    <label className="block">
                      <span className="rotulo">{ROTULOS.prazo_entrega} *</span>
                      <input
                        className="campo"
                        name="prazo_entrega"
                        type="text"
                        inputMode="numeric"
                        placeholder="dd/mm/aaaa"
                        maxLength={10}
                        required
                        value={valorDataBr}
                        onChange={(e) => mudarDataBr(e.target.value)}
                      />
                    </label>
                    {texto("dias_fabricacao", { type: "number", min: 0, max: 365, inputMode: "numeric" })}
                    <label className="block">
                      <span className="rotulo">Status{!novo && " (salva na hora)"}</span>
                      <select className="campo" name="status" value={form.status} onChange={(e) => mudarStatus(e.target.value as Status)}>
                        {STATUS.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </label>
                    {texto("endereco")}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {area("itens_pedido", "1 Escritório c/ porta passante\n2 Banheiros")}
                    {area("mdfs", "Branco TX 15mm\nCarvalho 18mm")}
                    {area("puxadores", "Perfil cava preto")}
                    {area("detalhes_importantes", "Com LED, vidro reflecta, porta passante")}
                  </div>
                </form>

                <SecaoFinanceira form={form} onMudar={mudar} />

                {pedido && !novo ? (
                  <SecaoPdf pedido={pedido} salvar={loja.salvar} />
                ) : (
                  <p className="text-sm text-slate-500">O PDF pode ser anexado logo depois de criar o pedido.</p>
                )}

                {!novo && (
                  <p className="text-xs text-slate-400">
                    Criado por {pedido?.criado_por ?? "—"} · Última alteração por {pedido?.ultima_alteracao_por ?? "—"}
                    {pedido && ` em ${new Date(pedido.updated_at).toLocaleString("pt-BR")}`}
                  </p>
                )}
              </div>

              <div className="space-y-2 border-t border-slate-200 p-3">
                {conflitos.length > 0 && (
                  <p role="alert" className="rounded-lg bg-orange-100 p-2 text-sm text-orange-900">
                    Outra pessoa alterou {conflitos.map((c) => ROTULOS[c]).join(", ")} enquanto você editava. Se salvar, vale a sua versão.{" "}
                    <button
                      type="button"
                      className="cursor-pointer font-bold underline"
                      onClick={() => {
                        setRascunho((r) => Object.fromEntries(Object.entries(r).filter(([c]) => !conflitos.includes(c as Campo))));
                        if (conflitos.includes("prazo_entrega")) setDataBrEditada(null);
                      }}
                    >
                      Usar a versão dela
                    </button>
                  </p>
                )}
                {erro && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-800">{erro}</p>}
                {aviso && <p role="status" className="text-sm text-green-700">{aviso}</p>}
                <div className="flex flex-wrap justify-end gap-2">
                  {!novo && (
                    <button type="button" className="botao-secundario mr-auto" disabled={sujo} title={sujo ? "Salve antes de imprimir" : undefined} onClick={() => setImprimir(true)}>
                      <Printer size={18} aria-hidden /> Imprimir Ficha
                    </button>
                  )}
                  <button type="button" className="botao-secundario" onClick={fechar}>Fechar</button>
                  <button type="submit" form="form-pedido" className="botao-primario" disabled={criando || (!novo && !sujo)}>
                    <Save size={18} aria-hidden /> {criando ? "Criando…" : novo ? "Criar pedido" : "Salvar"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </Fundo>
      {imprimir && pedido && <FichaImpressao pedido={pedido} onFechar={() => setImprimir(false)} />}
    </>
  );
}

function Fundo({ children }: { children: React.ReactNode }) {
  return <div className="fixed inset-0 z-40 flex overflow-y-auto bg-slate-900/60">{children}</div>;
}