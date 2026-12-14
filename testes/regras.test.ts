import test from "node:test";
import assert from "node:assert/strict";
import { calcularUrgencia } from "../src/lib/urgencia.ts";
import { diasEntre, somarDias } from "../src/lib/datas.ts";
import { filtrarEOrdenar } from "../src/lib/filtros.ts";
import { lerDinheiro } from "../src/lib/dinheiro.ts";
import { paraFormulario, paraPatch, validar } from "../src/lib/formulario.ts";
import type { PedidoResumo, Status } from "../src/lib/types.ts";

const HOJE = "2026-12-11";
const pedido = (extra: Partial<PedidoResumo> = {}): PedidoResumo => ({
  id: "1", cliente_nome: "Cliente", vendedor: null, prazo_entrega: HOJE, dias_fabricacao: 5,
  status: "Em Fabricação", itens_pedido: null, mdfs: null, puxadores: null, pdf_url: null,
  pdf_nome_original: null, ultima_alteracao_por: null, updated_at: "", ...extra,
});
const em = (dias: number, status: Status = "Em Fabricação") =>
  calcularUrgencia(pedido({ prazo_entrega: somarDias(HOJE, dias), status }), HOJE);

test("faixas de urgência por dias corridos até a entrega", () => {
  assert.equal(em(-3).nivel, "critico");
  assert.equal(em(10).nivel, "critico");
  assert.equal(em(15).nivel, "critico"); // até 15 dias = vermelho
  assert.equal(em(16).nivel, "atencao"); // 16 dias = laranja
  assert.equal(em(30).nivel, "atencao"); // 30 dias = laranja
  assert.equal(em(31).nivel, "no_prazo"); // > 30 dias = verde
  assert.equal(em(-3, "Entregue").nivel, "concluido");
  assert.equal(em(1, "Finalizado").nivel, "concluido");
});

test("textos do selo e data de início", () => {
  assert.equal(em(10).selo, "FALTAM 10 DIAS • Iniciar até 16/12");
  assert.equal(em(1).selo, "FALTA 1 DIA • Iniciar até 07/12");
  assert.match(em(0).selo, /^ENTREGA HOJE/);
  assert.match(em(-1).selo, /^ATRASADO HÁ 1 DIA •/);
  assert.equal(diasEntre("2026-12-31", "2027-01-02"), 2);
});

test("ordenação, concluídos no fim, filtros e busca sem acento", () => {
  const lista = [
    pedido({ id: "a", prazo_entrega: "2027-01-20", mdfs: "Carvalho Hanôver 18mm" }),
    pedido({ id: "b", prazo_entrega: "2026-12-01", status: "Entregue" }),
    pedido({ id: "c", prazo_entrega: "2026-12-15", puxadores: "Cava preto", status: "Compra de material" }),
  ];
  const ids = (busca: string, status: "Todos" | "Ativos" = "Todos") =>
    filtrarEOrdenar(lista, { busca, status, urgencia: "todas" }, HOJE).map((p) => p.id);
  assert.deepEqual(ids(""), ["c", "a", "b"]);
  assert.deepEqual(ids("", "Ativos"), ["c", "a"]);
  assert.deepEqual(ids("hanover"), ["a"]);
  assert.deepEqual(ids("CAVA"), ["c"]);
});

test("leitura de valores em reais", () => {
  assert.equal(lerDinheiro("1.500,50"), 1500.5);
  assert.equal(lerDinheiro("R$ 12.000"), 12000);
  assert.equal(lerDinheiro("1500.5"), 1500.5);
  assert.equal(lerDinheiro(""), null);
  assert.equal(lerDinheiro("abc"), undefined);
  assert.equal(lerDinheiro("1,500.00"), undefined);
});

test("salvar envia somente os campos alterados", () => {
  const f = { ...paraFormulario(null), cliente_nome: " Ana ", prazo_entrega: HOJE, valor_total: "100,00" };
  assert.equal(validar(f), null);
  assert.deepEqual(paraPatch(f, ["cliente_nome", "valor_total"]), { cliente_nome: "Ana", valor_total: 100 });
  assert.ok(validar({ ...f, dias_fabricacao: "" }));
});
