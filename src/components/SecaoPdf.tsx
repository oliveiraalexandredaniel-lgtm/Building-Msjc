"use client";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Download, ExternalLink, Eye, FileText, Upload } from "lucide-react";
import { BUCKET_PDF, supabase, TAMANHO_MAXIMO_PDF } from "@/lib/supabase";
import type { Pedido, PedidoPatch } from "@/lib/types";

interface Props {
  pedido: Pedido;
  salvar: (id: string, patch: PedidoPatch) => Promise<void>;
}

const VALIDADE_LINK = 60 * 60; // segundos

export function SecaoPdf({ pedido, salvar }: Props) {
  const [links, setLinks] = useState<{ ver: string; baixar: string } | null>(null);
  const [mostrar, setMostrar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const caminho = pedido.pdf_url;
  const nome = pedido.pdf_nome_original ?? "projeto.pdf";
  const temPdf = Boolean(caminho);

  // Gera apenas os links temporários; o arquivo só é baixado se alguém pedir.
  useEffect(() => {
    setLinks(null);
    if (!caminho) return;
    let ativo = true;
    const gerar = async () => {
      const bucket = supabase().storage.from(BUCKET_PDF);
      const [ver, baixar] = await Promise.all([
        bucket.createSignedUrl(caminho, VALIDADE_LINK),
        bucket.createSignedUrl(caminho, VALIDADE_LINK, { download: nome }),
      ]);
      if (!ativo) return;
      if (ver.data && baixar.data) setLinks({ ver: ver.data.signedUrl, baixar: baixar.data.signedUrl });
      else setErro("Não foi possível abrir o PDF.");
    };
    gerar();
    const timer = setInterval(gerar, (VALIDADE_LINK - 300) * 1000);
    return () => {
      ativo = false;
      clearInterval(timer);
    };
  }, [caminho, nome]);

  async function enviar(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setErro(null);

    if (arquivo.size > TAMANHO_MAXIMO_PDF) {
      const mb = (arquivo.size / 1024 / 1024).toFixed(1).replace(".", ",");
      setErro(`Este arquivo tem ${mb} MB. O limite é 10 MB — reduza ou exporte o PDF novamente.`);
      return;
    }
    if ((await arquivo.slice(0, 5).text()) !== "%PDF-") {
      setErro("O arquivo escolhido não é um PDF.");
      return;
    }

    setEnviando(true);
    const bucket = supabase().storage.from(BUCKET_PDF);
    const novoCaminho = `${pedido.id}/${crypto.randomUUID()}.pdf`;
    const anterior = caminho;
    try {
      const { error } = await bucket.upload(novoCaminho, arquivo, { contentType: "application/pdf" });
      if (error) throw error;
      try {
        await salvar(pedido.id, { pdf_url: novoCaminho, pdf_nome_original: arquivo.name });
      } catch (falha) {
        await bucket.remove([novoCaminho]);
        throw falha;
      }
      // só apaga o antigo depois que o pedido já aponta para o novo
      if (anterior) await bucket.remove([anterior]);
    } catch {
      setErro("Falha ao enviar o PDF. Verifique a internet e tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  const estiloBotao = temPdf
    ? "botao border border-blue-300 bg-white font-bold text-blue-600 hover:bg-blue-100"
    : "botao border border-red-300 bg-white font-bold text-red-600 hover:bg-red-100";

  return (
    <section
      className={`rounded-xl border-2 p-4 ${
        temPdf ? "border-blue-200 bg-blue-50/40" : "border-red-200 bg-red-50/40"
      }`}
    >
      <h3 className={`mb-3 font-bold ${temPdf ? "text-blue-600" : "text-red-600"}`}>
        Projeto (PDF)
      </h3>

      <p
        className={`mb-3 flex items-center gap-2 text-sm font-bold break-all ${
          temPdf ? "text-blue-600" : "text-red-600"
        }`}
      >
        <FileText
          size={18}
          className={`shrink-0 ${temPdf ? "text-blue-600" : "text-red-600"}`}
          aria-hidden
        />
        {temPdf ? nome : "Nenhum desenho técnico anexado."}
      </p>

      <div className="flex flex-wrap gap-2">
        <input ref={input} type="file" accept="application/pdf,.pdf" className="hidden" onChange={enviar} data-testid="arquivo-pdf" />
        <button
          type="button"
          className={estiloBotao}
          disabled={enviando}
          onClick={() => input.current?.click()}
        >
          <Upload size={18} aria-hidden /> {enviando ? "Enviando…" : temPdf ? "Substituir PDF" : "Anexar PDF"}
        </button>
        {links && (
          <>
            <button
              type="button"
              className={estiloBotao}
              onClick={() => setMostrar((v) => !v)}
            >
              <Eye size={18} aria-hidden /> {mostrar ? "Fechar visualização" : "Visualizar"}
            </button>
            <a
              className={estiloBotao}
              href={links.ver}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={18} aria-hidden /> Nova aba
            </a>
            <a
              className={estiloBotao}
              href={links.baixar}
            >
              <Download size={18} aria-hidden /> Baixar
            </a>
          </>
        )}
      </div>

      {erro && <p role="alert" className="mt-3 rounded-lg bg-red-100 p-3 text-sm font-bold text-red-800">{erro}</p>}

      {mostrar && links && (
        <>
          <iframe src={links.ver} title={`Projeto de ${pedido.cliente_nome}`} className="mt-3 h-[60vh] w-full rounded-lg border border-blue-200" />
          <p className="mt-1 text-xs font-bold text-blue-600 md:hidden">No celular, se o desenho não aparecer acima, use “Nova aba”.</p>
        </>
      )}
    </section>
  );
}