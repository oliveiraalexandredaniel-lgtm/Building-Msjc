/** Aceita "1500", "1.500", "1.500,50", "R$ 1500.50". Vazio = null; inválido = undefined. */
export function lerDinheiro(texto: string): number | null | undefined {
  let t = texto.replace(/R\$|\s/g, "");
  if (!t) return null;
  if (t.includes(",")) {
    if (!/^(\d+|\d{1,3}(\.\d{3})+),\d{0,2}$/.test(t)) return undefined;
    t = t.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, "");
  } else if (!/^\d+(\.\d{1,2})?$/.test(t)) {
    return undefined;
  }
  return Number(t);
}

export function formatarReais(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
