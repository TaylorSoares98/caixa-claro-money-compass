// Respostas do chat calculadas por regras locais, sem IA e sem nenhuma chamada externa.
// Entra a pergunta e os dados fictícios da loja; sai o texto e, quando há vários valores, uma tabelinha.

import type { AssistantReply } from "./chat-types";
import {
  buildPeriods,
  findPatterns,
  findRecurring,
  formatBRL,
  formatDateBR,
  type DemoData,
  type PeriodSummary,
} from "./demo-data";

export const QUICK_QUESTIONS = [
  "Qual meu saldo?",
  "Quanto gastei essa semana?",
  "Quais foram minhas maiores despesas?",
  "Quanto entrou de vendas esse mês?",
  "Onde estou gastando mais?",
] as const;

type PeriodKey =
  "hoje" | "estaSemana" | "semanaPassada" | "esteMes" | "mesPassado" | "ultimos30Dias";

const PERIOD_INTRO: Record<PeriodKey, string> = {
  hoje: "Hoje",
  estaSemana: "Esta semana, de segunda até hoje",
  semanaPassada: "Na semana passada",
  esteMes: "Neste mês, até hoje",
  mesPassado: "No mês passado",
  ultimos30Dias: "Nos últimos 30 dias",
};

/** Minúsculas, sem acento e sem pontuação, para comparar a pergunta com as regras. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9$ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function detectPeriod(q: string, fallback: PeriodKey): PeriodKey {
  if (/\bhoje\b/.test(q)) return "hoje";
  if (/semana passada|ultima semana/.test(q)) return "semanaPassada";
  if (/semana/.test(q)) return "estaSemana";
  if (/mes passado|ultimo mes/.test(q)) return "mesPassado";
  if (/30 dias|trinta dias/.test(q)) return "ultimos30Dias";
  if (/\bmes\b/.test(q)) return "esteMes";
  return fallback;
}

function rangeOf(period: PeriodSummary): string {
  return period.from === period.to
    ? formatDateBR(period.from)
    : `${formatDateBR(period.from)} a ${formatDateBR(period.to)}`;
}

function intro(key: PeriodKey, period: PeriodSummary): string {
  return `${PERIOD_INTRO[key]} (${rangeOf(period)})`;
}

function percent(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

function outOfScope(data: DemoData, lead = ""): AssistantReply {
  return {
    answer:
      `${lead}Eu só enxergo os dados fictícios de demonstração da ${data.business}, então isso eu não consigo responder. ` +
      `Experimente uma das perguntas rápidas aqui embaixo:\n${QUICK_QUESTIONS.map((q) => `• ${q}`).join("\n")}`,
    table: null,
  };
}

function balanceAnswer(data: DemoData): AssistantReply {
  const day = formatDateBR(data.today);
  const total = data.accounts.reduce((acc, a) => acc + a.balance, 0);
  const parts = data.accounts.map((a) => `${formatBRL(a.balance)} na ${a.name.toLowerCase()}`);
  return {
    answer: `Hoje (${day}) você tem ${parts.join(" e ")}. Juntando tudo, dá ${formatBRL(total)}.`,
    table: {
      title: "Saldo por conta",
      rows: [
        ...data.accounts.map((a) => ({
          categoria: a.name,
          valor: formatBRL(a.balance),
          periodo: `hoje, ${day}`,
        })),
        { categoria: "Total", valor: formatBRL(total), periodo: `hoje, ${day}` },
      ],
    },
  };
}

function spendingAnswer(key: PeriodKey, period: PeriodSummary): AssistantReply {
  const top = period.saidasPorCategoria[0];
  if (!top) {
    return { answer: `${intro(key, period)} não saiu nada da conta da loja.`, table: null };
  }
  return {
    answer:
      `${intro(key, period)}, saíram ${formatBRL(period.saidas)} da loja. ` +
      `O que mais pesou foi ${top.categoria}, com ${formatBRL(top.total)}.`,
    table:
      period.saidasPorCategoria.length > 1
        ? {
            title: "O que saiu, por categoria",
            rows: period.saidasPorCategoria.map((c) => ({
              categoria: c.categoria,
              valor: formatBRL(c.total),
              periodo: rangeOf(period),
            })),
          }
        : null,
  };
}

function salesAnswer(key: PeriodKey, period: PeriodSummary): AssistantReply {
  if (period.entradas === 0) {
    return { answer: `${intro(key, period)} não entrou nenhuma venda.`, table: null };
  }
  return {
    answer:
      `${intro(key, period)}, entraram ${formatBRL(period.vendas)} de vendas. ` +
      `No mesmo período saíram ${formatBRL(period.saidas)}.`,
    table:
      period.entradasPorTipo.length > 1
        ? {
            title: "O que entrou",
            rows: period.entradasPorTipo.map((c) => ({
              categoria: c.categoria,
              valor: formatBRL(c.total),
              periodo: rangeOf(period),
            })),
          }
        : null,
  };
}

function biggestExpensesAnswer(key: PeriodKey, period: PeriodSummary): AssistantReply {
  const first = period.maioresDespesas[0];
  if (!first) {
    return { answer: `${intro(key, period)} não teve nenhuma despesa.`, table: null };
  }
  return {
    answer:
      `${intro(key, period)}, a maior despesa foi ${first.description}: ` +
      `${formatBRL(first.amount)}, no dia ${formatDateBR(first.date)}.` +
      (period.maioresDespesas.length > 1 ? " Veja as maiores na tabelinha." : ""),
    table:
      period.maioresDespesas.length > 1
        ? {
            title: "Maiores despesas",
            rows: period.maioresDespesas.map((d) => ({
              categoria: d.description,
              valor: formatBRL(d.amount),
              periodo: formatDateBR(d.date),
            })),
          }
        : null,
  };
}

function whereAnswer(key: PeriodKey, period: PeriodSummary): AssistantReply {
  const top = period.saidasPorCategoria[0];
  if (!top) {
    return { answer: `${intro(key, period)} não saiu nada da conta da loja.`, table: null };
  }
  const second = period.saidasPorCategoria[1];
  return {
    answer:
      `${intro(key, period)}, o que mais pesa é ${top.categoria}: ${formatBRL(top.total)}, ` +
      `${percent(top.total, period.saidas)}% de tudo o que saiu.` +
      (second ? ` Depois vem ${second.categoria}, com ${formatBRL(second.total)}.` : ""),
    table: second
      ? {
          title: "Onde o dinheiro vai",
          rows: period.saidasPorCategoria.map((c) => ({
            categoria: `${c.categoria} (${percent(c.total, period.saidas)}%)`,
            valor: formatBRL(c.total),
            periodo: rangeOf(period),
          })),
        }
      : null,
  };
}

function patternsAnswer(data: DemoData): AssistantReply {
  const patterns = findPatterns(data);
  if (patterns.length === 0) {
    return { answer: "Ainda não encontrei padrões nos gastos da loja.", table: null };
  }
  return {
    answer:
      `Encontrei ${patterns.length} padrões nos gastos da loja:\n` +
      patterns.map((p, i) => `${i + 1}. ${p.headline}. ${p.detail}`).join("\n"),
    table: null,
  };
}

function recurringAnswer(data: DemoData): AssistantReply {
  const recurring = findRecurring(data);
  if (recurring.length === 0) {
    return { answer: "Não encontrei despesas que se repetem todo mês.", table: null };
  }
  const total = recurring.reduce((acc, r) => acc + r.average, 0);
  const first = recurring[0];
  return {
    answer:
      `Encontrei ${recurring.length} despesas que se repetem todo mês, sempre no mesmo dia. ` +
      `Juntas, levam cerca de ${formatBRL(total)} por mês.` +
      (first ? ` A maior é ${first.description}, com ${formatBRL(first.average)}.` : ""),
    table: {
      title: "Despesas que se repetem",
      rows: recurring.map((r) => ({
        categoria: r.description,
        valor: formatBRL(r.average),
        periodo: `todo dia ${r.dayOfMonth}`,
      })),
    },
  };
}

/** Responde a pergunta usando só os dados fictícios recebidos. */
export function answerLocally(question: string, data: DemoData): AssistantReply {
  const q = normalize(question);
  const periods = buildPeriods(data);
  const pick = (fallback: PeriodKey): [PeriodKey, PeriodSummary] | undefined => {
    const key = detectPeriod(q, fallback);
    const period = periods[key];
    return period ? [key, period] : undefined;
  };

  if (
    /senha|token|\bcpf\b|\bcnpj\b|chave pix|numero d[ao] (conta|cartao)|agencia|codigo de seguranca/.test(
      q,
    )
  ) {
    return outOfScope(
      data,
      "Não precisa me passar senha, chave nem dado do seu banco, e eu não tenho acesso a nada disso. ",
    );
  }

  if (
    /recorrent|se repete|repetem|repetid|todo mes|todos os meses|fix[ao]s?\b|mensal|mensais/.test(q)
  ) {
    return recurringAnswer(data);
  }
  if (/padrao|padroes|habito|costume/.test(q)) return patternsAnswer(data);

  if (
    /maior(es)? (despesas?|gastos?|saidas?|contas?|pagamentos?)|(despesas?|gastos?|contas?) mais (altas?|altos?|caras?|caros?)|mais car[ao]s?/.test(
      q,
    )
  ) {
    const found = pick("esteMes");
    if (found) return biggestExpensesAnswer(...found);
  }
  if (
    /onde .*(gast|vai|sai)|gast\w* mais|mais gast|categoria|com o que|pra onde|para onde/.test(q)
  ) {
    const found = pick("ultimos30Dias");
    if (found) return whereAnswer(...found);
  }
  if (
    /saldo|quanto (eu )?tenho|tenho na conta|tem na conta|em caixa|na reserva|dinheiro (na conta|guardado)/.test(
      q,
    )
  ) {
    return balanceAnswer(data);
  }
  if (/vend|entrou|entrar|entrad|recebi|receb|fatur|ganhei/.test(q)) {
    const found = pick("esteMes");
    if (found) return salesAnswer(...found);
  }
  if (/gast|saiu|sairam|saida|despesa|paguei|pagamento/.test(q)) {
    const found = pick("estaSemana");
    if (found) return spendingAnswer(...found);
  }

  return outOfScope(data);
}
