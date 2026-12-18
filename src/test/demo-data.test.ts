import { describe, expect, it } from "vitest";

import {
  buildDemoData,
  buildPeriods,
  findPatterns,
  summarizePeriod,
  weekStart,
  type Transaction,
} from "@/lib/demo-data";

const tx = (
  date: string,
  direction: Transaction["direction"],
  category: string,
  amount: number,
  description = category,
): Transaction => ({
  id: `${date}-${description}-${amount}`,
  date,
  description,
  category,
  direction,
  amount,
});

describe("resumo do período", () => {
  const transactions = [
    tx("2026-12-13", "saida", "Fornecedores", 999), // domingo anterior: fora da semana
    tx("2026-12-14", "saida", "Fornecedores", 300),
    tx("2026-12-15", "saida", "Aluguel", 2800),
    tx("2026-12-16", "entrada", "Vendas", 1000, "Vendas no Pix"),
    tx("2026-12-18", "saida", "Fornecedores", 200.5),
    tx("2026-12-19", "saida", "Taxas", 50), // depois de hoje: fora
  ];

  it("a semana começa na segunda-feira", () => {
    expect(weekStart("2026-12-18")).toBe("2026-12-14");
    expect(weekStart("2026-12-14")).toBe("2026-12-14");
    expect(weekStart("2026-12-20")).toBe("2026-12-14");
  });

  it("soma só o que saiu e entrou dentro do período", () => {
    const week = summarizePeriod(transactions, "2026-12-14", "2026-12-18", "semana");
    expect(week.saidas).toBe(3300.5);
    expect(week.entradas).toBe(1000);
    expect(week.vendas).toBe(1000);
    expect(week.resultado).toBe(-2300.5);
  });

  it("ordena categorias e maiores despesas do maior para o menor", () => {
    const week = summarizePeriod(transactions, "2026-12-14", "2026-12-18", "semana");
    expect(week.saidasPorCategoria.map((c) => [c.categoria, c.total])).toEqual([
      ["Aluguel", 2800],
      ["Fornecedores", 500.5],
    ]);
    expect(week.maioresDespesas.map((d) => d.amount)).toEqual([2800, 300, 200.5]);
  });
});

describe("dados de demonstração", () => {
  const data = buildDemoData("2026-12-18");

  it("são sempre os mesmos para a mesma data", () => {
    expect(buildDemoData("2026-12-18")).toEqual(data);
  });

  it("o saldo da conta da loja fica positivo e os períodos batem com os lançamentos", () => {
    expect(data.accounts[0]?.balance).toBeGreaterThan(0);
    const periods = buildPeriods(data);
    const expected = data.transactions
      .filter((t) => t.direction === "saida" && t.date >= "2026-12-14" && t.date <= "2026-12-18")
      .reduce((sum, t) => sum + t.amount, 0);
    expect(periods["estaSemana"]?.saidas).toBeCloseTo(expected, 2);
    expect(periods["mesPassado"]?.from).toBe("2026-11-01");
    expect(periods["mesPassado"]?.to).toBe("2026-11-30");
  });

  it("encontra os três padrões de gasto", () => {
    expect(findPatterns(data).map((p) => p.kind)).toEqual(["categoria", "dia", "recorrente"]);
  });
});
