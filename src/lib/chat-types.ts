import type { SpendingPattern } from "./demo-data";

export interface AssistantTable {
  title: string;
  rows: { categoria: string; valor: string; periodo: string }[];
}

export type AssistantReply =
  { ok: true; answer: string; table: AssistantTable | null } | { ok: false; error: string };

export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

export interface Overview {
  business: string;
  bank: string;
  today: string;
  patterns: SpendingPattern[];
}
