import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Chave pública: a "publishable" nova (ou a anon antiga, enquanto existir).
const chave =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabaseConfigurado = Boolean(url && chave);

let cliente: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!url || !chave) throw new Error("Supabase não configurado.");
  return (cliente ??= createClient(url, chave));
}

export const BUCKET_PDF = "projetos-pdf";
export const TAMANHO_MAXIMO_PDF = 10 * 1024 * 1024;
