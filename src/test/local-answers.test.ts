import { describe, expect, it } from "vitest";

import { buildDemoData, buildPeriods, findRecurring, formatBRL } from "@/lib/demo-data";
import { QUICK_QUESTIONS, answerLocally } from "@/lib/local-answers";

const data = buildDemoData("2026-12-18");
const periods = buildPeriods(data);
const ask = (question: string) => answerLocally(question, data);

describe("respostas locais do chat", () => {
  it("saldo: mostra as duas contas e o total", () => {
    const reply = ask("Qual meu saldo?");
    const [loja, reserva] = data.accounts;
    expect(reply.answer).toContain(formatBRL(loja?.balance ?? 0));
    expect(reply.answer).toContain(formatBRL(reserva?.balance ?? 0));
    expect(reply.table?.rows.map((r) => r.categoria)).toEqual([
      "Conta da loja",
      "Reserva",
      "Total",
    ]);
  });

  it("gasto da semana: usa o total de segunda até hoje", () => {
    const reply = ask("Quanto gastei essa semana?");
    expect(reply.answer).toContain(formatBRL(periods["estaSemana"]?.saidas ?? 0));
    expect(reply.answer).toContain("14/12 a 18/12");
    expect(reply.table?.rows.length).toBeGreaterThan(1);
  });

  it("maiores despesas: lista da maior para a menor", () => {
    const reply = ask("Quais foram minhas maiores despesas?");
    const expected = periods["esteMes"]?.maioresDespesas ?? [];
    expect(reply.table?.rows.map((r) => r.valor)).toEqual(expected.map((d) => formatBRL(d.amount)));
    expect(reply.table?.rows[0]?.categoria).toBe("Salário dos funcionários");
  });

  it("vendas do mês: usa o que entrou de vendas neste mês", () => {
    const reply = ask("Quanto entrou de vendas esse mês?");
    expect(reply.answer).toContain(formatBRL(periods["esteMes"]?.vendas ?? 0));
    expect(reply.table?.rows.map((r) => r.categoria)).toContain("Vendas no Pix");
  });

  it("onde gasta mais: aponta a maior categoria", () => {
    const reply = ask("Onde estou gastando mais?");
    expect(reply.answer).toContain("Fornecedores");
    expect(reply.table?.rows[0]?.categoria).toContain("Fornecedores");
  });

  it("padrões de gasto: traz os três padrões", () => {
    const reply = ask("quais padrões você vê nos meus gastos?");
    expect(reply.answer).toContain("3 padrões");
    expect(reply.answer).toContain("Sexta-feira");
  });

  it("despesas recorrentes: lista as que se repetem todo mês", () => {
    const reply = ask("Quais são minhas despesas recorrentes?");
    const recurring = findRecurring(data);
    expect(recurring.map((r) => r.description)).toContain("Aluguel da loja");
    expect(reply.table?.rows).toHaveLength(recurring.length);
    expect(reply.table?.rows[0]).toEqual({
      categoria: "Salário dos funcionários",
      valor: "R$ 3.200,00",
      periodo: "todo dia 5",
    });
  });

  it("entende o período pedido na pergunta", () => {
    expect(ask("quanto gastei no mês passado?").answer).toContain(
      formatBRL(periods["mesPassado"]?.saidas ?? 0),
    );
    expect(ask("quanto vendi hoje").answer).toContain(formatBRL(periods["hoje"]?.vendas ?? 0));
  });

  it("fora dos dados: diz que só enxerga a demonstração e sugere as perguntas rápidas", () => {
    for (const question of ["quanto vale o dólar hoje?", "me empresta dinheiro", "oi"]) {
      const reply = ask(question);
      expect(reply.answer).toContain("só enxergo os dados fictícios de demonstração");
      for (const quick of QUICK_QUESTIONS) expect(reply.answer).toContain(quick);
      expect(reply.table).toBeNull();
    }
  });

  it("nunca pede senha ou dado bancário", () => {
    const reply = ask("minha senha do banco é 1234, pode ver meu saldo real?");
    expect(reply.answer).toContain("Não precisa me passar senha");
    expect(reply.answer).toContain("só enxergo os dados fictícios de demonstração");
  });
});
