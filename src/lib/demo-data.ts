// Dados fictícios de demonstração do Caixa Claro. Tudo aqui é gerado por regras fixas
// (sem sorteio de verdade), então a mesma data sempre produz os mesmos lançamentos.

export type Direction = "entrada" | "saida";

export interface Transaction {
  id: string;
  date: string; // AAAA-MM-DD
  description: string;
  category: string;
  direction: Direction;
  amount: number; // sempre positivo, em reais
}

export interface Account {
  id: string;
  name: string;
  balance: number;
  note: string;
}

export interface DemoData {
  business: string;
  bank: string;
  today: string;
  accounts: Account[];
  transactions: Transaction[];
}

export interface CategoryTotal {
  categoria: string;
  total: number;
  quantidade: number;
}

export interface PeriodSummary {
  label: string;
  from: string;
  to: string;
  entradas: number;
  saidas: number;
  resultado: number;
  vendas: number;
  saidasPorCategoria: CategoryTotal[];
  entradasPorTipo: CategoryTotal[];
  maioresDespesas: Pick<Transaction, "date" | "description" | "category" | "amount">[];
}

export interface SpendingPattern {
  kind: "categoria" | "dia" | "recorrente";
  title: string;
  headline: string;
  detail: string;
}

const DAY_MS = 86_400_000;
const WEEKDAYS = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
] as const;

export function toDayNumber(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1) / DAY_MS);
}

export function fromDayNumber(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

function weekdayOf(day: number): number {
  return new Date(day * DAY_MS).getUTCDay();
}

function dayOfMonth(day: number): number {
  return new Date(day * DAY_MS).getUTCDate();
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

// Gerador determinístico: mesma data + mesmo "sal" = mesmo número entre 0 e 1.
function seeded(day: number, salt: number): number {
  let t = (day * 2654435761 + salt * 40503) >>> 0;
  t = (t + 0x6d2b79f5) >>> 0;
  let r = Math.imul(t ^ (t >>> 15), 1 | t);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
}

function between(day: number, salt: number, min: number, max: number): number {
  return round2(min + seeded(day, salt) * (max - min));
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
    .format(value)
    .replace(/\u00a0/g, " ");
}

export function formatDateBR(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${d ?? ""}/${m ?? ""}`;
}

const HISTORY_DAYS = 92;

function transactionsForDay(day: number): Transaction[] {
  const date = fromDayNumber(day);
  const wd = weekdayOf(day);
  const dom = dayOfMonth(day);
  const list: Transaction[] = [];
  const add = (
    direction: Direction,
    category: string,
    description: string,
    amount: number,
  ): void => {
    list.push({ id: `${date}-${list.length}`, date, description, category, direction, amount });
  };

  // A loja fecha aos domingos; sábado vende mais.
  if (wd !== 0) {
    const boost = wd === 6 ? 1.35 : 1;
    add("entrada", "Vendas", "Vendas no Pix", round2(between(day, 1, 420, 780) * boost));
    add(
      "entrada",
      "Vendas",
      "Vendas no cartão (maquininha)",
      round2(between(day, 2, 520, 980) * boost),
    );
  }

  if (wd === 2 || wd === 5)
    add("saida", "Fornecedores", "Atacado Serra Azul (mercadorias)", between(day, 3, 980, 1650));
  if (wd === 1 || wd === 4)
    add("saida", "Fornecedores", "Hortifruti São Jorge", between(day, 4, 240, 460));
  if (wd === 3 && Math.floor(day / 7) % 2 === 0)
    add("saida", "Fornecedores", "Distribuidora de bebidas Boa Gole", between(day, 5, 850, 1250));
  if (wd === 1) add("saida", "Taxas", "Taxa da maquininha", between(day, 6, 110, 175));

  if (dom === 3) add("saida", "Serviços", "Sistema de caixa (assinatura)", 89.9);
  if (dom === 5) {
    add("saida", "Aluguel", "Aluguel da loja", 2800);
    add("saida", "Funcionários", "Salário dos funcionários", 3200);
  }
  if (dom === 8) add("saida", "Contas da loja", "Conta de água", between(day, 7, 95, 130));
  if (dom === 10) add("saida", "Contas da loja", "Internet e telefone", 149.9);
  if (dom === 12) add("saida", "Contas da loja", "Conta de luz", between(day, 8, 590, 700));
  if (dom === 15) add("saida", "Serviços", "Contador", 450);
  if (dom === 18) add("saida", "Materiais", "Embalagens e sacolas", between(day, 9, 180, 260));
  if (dom === 20) {
    add("saida", "Funcionários", "Vale dos funcionários", 1280);
    add("saida", "Impostos", "Imposto Simples Nacional (DAS)", between(day, 10, 780, 860));
  }
  if (dom === 25) add("saida", "Materiais", "Produtos de limpeza", between(day, 11, 90, 150));

  return list;
}

export function buildDemoData(today: string): DemoData {
  const end = toDayNumber(today);
  const transactions: Transaction[] = [];
  for (let day = end - HISTORY_DAYS + 1; day <= end; day++) {
    transactions.push(...transactionsForDay(day));
  }
  const net = transactions.reduce(
    (sum, t) => sum + (t.direction === "entrada" ? t.amount : -t.amount),
    0,
  );
  return {
    business: "Empório da Vila",
    bank: "Banco de Teste (sandbox Plaid)",
    today,
    accounts: [
      {
        id: "corrente",
        name: "Conta da loja",
        balance: round2(2140.37 + net),
        note: "Conta do dia a dia, onde entram as vendas e saem os pagamentos.",
      },
      {
        id: "reserva",
        name: "Reserva",
        balance: 12500,
        note: "Dinheiro guardado para emergências.",
      },
    ],
    transactions,
  };
}

function totalsBy(transactions: Transaction[], key: (t: Transaction) => string): CategoryTotal[] {
  const map = new Map<string, CategoryTotal>();
  for (const t of transactions) {
    const name = key(t);
    const current = map.get(name) ?? { categoria: name, total: 0, quantidade: 0 };
    current.total = round2(current.total + t.amount);
    current.quantidade += 1;
    map.set(name, current);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}

function sum(transactions: Transaction[]): number {
  return round2(transactions.reduce((acc, t) => acc + t.amount, 0));
}

/** Resume entradas e saídas entre duas datas, incluindo as duas pontas. */
export function summarizePeriod(
  transactions: Transaction[],
  from: string,
  to: string,
  label: string,
): PeriodSummary {
  const inRange = transactions.filter((t) => t.date >= from && t.date <= to);
  const entradas = inRange.filter((t) => t.direction === "entrada");
  const saidas = inRange.filter((t) => t.direction === "saida");
  const totalEntradas = sum(entradas);
  const totalSaidas = sum(saidas);
  return {
    label,
    from,
    to,
    entradas: totalEntradas,
    saidas: totalSaidas,
    resultado: round2(totalEntradas - totalSaidas),
    vendas: sum(entradas.filter((t) => t.category === "Vendas")),
    saidasPorCategoria: totalsBy(saidas, (t) => t.category),
    entradasPorTipo: totalsBy(entradas, (t) => t.description),
    maioresDespesas: [...saidas]
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)
      .map(({ date, description, category, amount }) => ({ date, description, category, amount })),
  };
}

/** A semana começa na segunda-feira e vai até a data informada. */
export function weekStart(today: string): string {
  const day = toDayNumber(today);
  const sinceMonday = (weekdayOf(day) + 6) % 7;
  return fromDayNumber(day - sinceMonday);
}

export function buildPeriods(data: DemoData): Record<string, PeriodSummary> {
  const { today, transactions } = data;
  const end = toDayNumber(today);
  const monday = weekStart(today);
  const mondayDay = toDayNumber(monday);
  const monthStart = `${today.slice(0, 7)}-01`;
  const lastMonthEndDay = toDayNumber(monthStart) - 1;
  const lastMonthEnd = fromDayNumber(lastMonthEndDay);
  const lastMonthStart = `${lastMonthEnd.slice(0, 7)}-01`;
  const range = (from: string, to: string): string => `${formatDateBR(from)} a ${formatDateBR(to)}`;
  const make = (name: string, from: string, to: string): PeriodSummary =>
    summarizePeriod(transactions, from, to, `${name} (${range(from, to)})`);

  return {
    hoje: summarizePeriod(transactions, today, today, `hoje (${formatDateBR(today)})`),
    estaSemana: make("esta semana, de segunda até hoje", monday, today),
    semanaPassada: make(
      "semana passada",
      fromDayNumber(mondayDay - 7),
      fromDayNumber(mondayDay - 1),
    ),
    esteMes: make("este mês até hoje", monthStart, today),
    mesPassado: make("mês passado", lastMonthStart, lastMonthEnd),
    ultimos30Dias: make("últimos 30 dias", fromDayNumber(end - 29), today),
  };
}

export interface RecurringExpense {
  description: string;
  category: string;
  average: number; // média por mês, em reais
  dayOfMonth: number;
  months: number;
}

/** Despesas que saem uma vez por mês, sempre no mesmo dia, da maior para a menor. */
export function findRecurring(data: DemoData): RecurringExpense[] {
  const byDescription = new Map<string, Transaction[]>();
  for (const t of data.transactions) {
    if (t.direction !== "saida") continue;
    byDescription.set(t.description, [...(byDescription.get(t.description) ?? []), t]);
  }
  const result: RecurringExpense[] = [];
  for (const [description, items] of byDescription) {
    const months = new Set(items.map((t) => t.date.slice(0, 7)));
    const days = new Set(items.map((t) => t.date.slice(8, 10)));
    const first = items[0];
    if (!first || items.length < 2 || months.size !== items.length || days.size !== 1) continue;
    result.push({
      description,
      category: first.category,
      average: round2(sum(items) / items.length),
      dayOfMonth: Number(first.date.slice(8, 10)),
      months: items.length,
    });
  }
  return result.sort((a, b) => b.average - a.average);
}

/** Os três padrões de gasto mostrados na tela, calculados a partir dos lançamentos. */
export function findPatterns(data: DemoData): SpendingPattern[] {
  const end = toDayNumber(data.today);
  const saidas = data.transactions.filter((t) => t.direction === "saida");
  const patterns: SpendingPattern[] = [];

  // 1. Maior categoria dos últimos 30 dias
  const last30 = saidas.filter((t) => toDayNumber(t.date) > end - 30);
  const total30 = sum(last30);
  const top = totalsBy(last30, (t) => t.category)[0];
  if (top && total30 > 0) {
    const share = Math.round((top.total / total30) * 100);
    patterns.push({
      kind: "categoria",
      title: "Maior categoria",
      headline: `${top.categoria}: ${share}% do que sai`,
      detail: `${formatBRL(top.total)} nos últimos 30 dias, de ${formatBRL(total30)} em saídas.`,
    });
  }

  // 2. Dia da semana com mais saída (média das últimas 8 semanas)
  const weeks = 8;
  const byWeekday = [0, 0, 0, 0, 0, 0, 0];
  for (const t of saidas) {
    const day = toDayNumber(t.date);
    if (day > end - weeks * 7) {
      const wd = weekdayOf(day);
      byWeekday[wd] = (byWeekday[wd] ?? 0) + t.amount;
    }
  }
  let heaviest = 0;
  byWeekday.forEach((value, index) => {
    if (value > (byWeekday[heaviest] ?? 0)) heaviest = index;
  });
  const heaviestTotal = byWeekday[heaviest] ?? 0;
  if (heaviestTotal > 0) {
    const name = WEEKDAYS[heaviest] ?? "";
    patterns.push({
      kind: "dia",
      title: "Dia que mais pesa",
      headline: `${name.charAt(0).toUpperCase()}${name.slice(1)} é quando mais sai dinheiro`,
      detail: `Em média ${formatBRL(round2(heaviestTotal / weeks))} por ${name} nas últimas ${weeks} semanas.`,
    });
  }

  // 3. Maior despesa que se repete todo mês no mesmo dia
  const recurring = findRecurring(data)[0];
  if (recurring) {
    patterns.push({
      kind: "recorrente",
      title: "Despesa que se repete",
      headline: `${recurring.description}: todo dia ${recurring.dayOfMonth}`,
      detail: `Sai ${formatBRL(recurring.average)} por mês, sempre na mesma data.`,
    });
  }

  return patterns;
}
