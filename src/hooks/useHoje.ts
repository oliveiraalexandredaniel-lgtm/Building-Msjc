"use client";
import { useEffect, useState } from "react";
import { hojeIso } from "@/lib/datas";

/** Data de hoje, atualizada na virada do dia (o app pode ficar aberto na oficina). */
export function useHoje() {
  const [hoje, setHoje] = useState(() => hojeIso());

  useEffect(() => {
    const atualizar = () => setHoje(hojeIso());
    const timer = setInterval(atualizar, 60_000);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, []);

  return hoje;
}
