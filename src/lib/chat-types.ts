import type { SpendingPattern } from "./demo-data";

export interface AssistantTable {
  title: string;
  rows: { categoria: string; valor: string; periodo: string }[];
}

export interface AssistantReply {
  answer: string;
  table: AssistantTable | null;
}

export interface Overview {
  business: string;
  bank: string;
  today: string;
  patterns: SpendingPattern[];
}
