import type { Overview } from "./chat-types";
import { buildDemoData, findPatterns } from "./demo-data";

/** Data de hoje no horário de Brasília, em AAAA-MM-DD. */
export function todayInBrazil(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function loadOverview(): Overview {
  const data = buildDemoData(todayInBrazil());
  return {
    business: data.business,
    bank: data.bank,
    today: data.today,
    patterns: findPatterns(data),
  };
}
