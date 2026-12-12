// Datas "AAAA-MM-DD" são tratadas como dias de calendário (sem fuso),
// para o prazo nunca "voltar um dia" no fuso do Brasil.
const DIA_MS = 86_400_000;

function paraUtc(iso: string): number {
  const [a, m, d] = iso.split("-").map(Number);
  return Date.UTC(a, m - 1, d);
}

export function hojeIso(agora = new Date()): string {
  const m = String(agora.getMonth() + 1).padStart(2, "0");
  const d = String(agora.getDate()).padStart(2, "0");
  return `${agora.getFullYear()}-${m}-${d}`;
}

export function diasEntre(deIso: string, ateIso: string): number {
  return Math.round((paraUtc(ateIso) - paraUtc(deIso)) / DIA_MS);
}

export function somarDias(iso: string, dias: number): string {
  return new Date(paraUtc(iso) + dias * DIA_MS).toISOString().slice(0, 10);
}

export function formatarData(iso: string): string {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export function formatarDiaMes(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}
