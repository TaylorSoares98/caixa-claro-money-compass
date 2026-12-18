import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, Info, Repeat, SendHorizontal, ShieldCheck, Tags } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AssistantTable, Overview } from "@/lib/chat-types";
import { askAssistant } from "@/lib/chat.functions";
import type { SpendingPattern } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

const QUICK_QUESTIONS = [
  "Qual meu saldo?",
  "Quanto gastei essa semana?",
  "Quais foram minhas maiores despesas?",
  "Quanto entrou de vendas esse mês?",
  "Onde estou gastando mais?",
] as const;

interface Message {
  id: number;
  role: "user" | "assistant";
  text: string;
  table: AssistantTable | null;
  failed: boolean;
}

const PATTERN_ICONS: Record<SpendingPattern["kind"], typeof Tags> = {
  categoria: Tags,
  dia: CalendarDays,
  recorrente: Repeat,
};

function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <path d="M20 14h24v36l-4-3-4 3-4-3-4 3-4-3-4 3z" className="fill-primary-foreground" />
      <path
        d="M26 24h12M26 31h12M26 38h7"
        className="stroke-primary"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

function AssistantBubble({
  children,
  failed = false,
}: {
  children: React.ReactNode;
  failed?: boolean;
}) {
  return (
    <div className="flex items-end gap-2">
      <LogoMark className="mb-1 size-7 shrink-0" />
      <div
        className={cn(
          "min-w-0 max-w-[88%] rounded-2xl rounded-bl-md border bg-card px-4 py-3 text-[15px] leading-relaxed text-card-foreground shadow-paper",
          failed && "border-destructive/40",
        )}
      >
        {children}
      </div>
    </div>
  );
}

function ReplyTable({ table }: { table: AssistantTable }) {
  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-dashed bg-background/60">
      {table.title ? (
        <p className="border-b border-dashed px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {table.title}
        </p>
      ) : null}
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-9 px-3 text-xs">Categoria</TableHead>
            <TableHead className="h-9 px-3 text-right text-xs">Valor</TableHead>
            <TableHead className="h-9 px-3 text-right text-xs">Período</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.rows.map((row, index) => (
            <TableRow key={`${row.categoria}-${index}`} className="hover:bg-transparent">
              <TableCell className="px-3 py-2 text-sm whitespace-normal">{row.categoria}</TableCell>
              <TableCell className="px-3 py-2 text-right text-sm font-semibold tabular-nums whitespace-nowrap">
                {row.valor}
              </TableCell>
              <TableCell className="px-3 py-2 text-right text-xs text-muted-foreground">
                {row.periodo}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function PatternsCard({ patterns }: { patterns: SpendingPattern[] }) {
  return (
    <section
      aria-labelledby="padroes-titulo"
      className="rounded-2xl border bg-card p-4 shadow-paper"
    >
      <h2 id="padroes-titulo" className="font-display text-lg font-semibold tracking-tight">
        3 padrões nos seus gastos
      </h2>
      <ul className="mt-3 space-y-3">
        {patterns.map((pattern) => {
          const Icon = PATTERN_ICONS[pattern.kind];
          return (
            <li key={pattern.kind} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {pattern.title}
                </p>
                <p className="font-semibold leading-snug">{pattern.headline}</p>
                <p className="text-sm text-muted-foreground">{pattern.detail}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function CaixaChat({ overview }: { overview: Overview }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const ask = useServerFn(askAssistant);

  const mutation = useMutation({
    mutationFn: ask,
    onSuccess: (reply) => {
      setMessages((current) => [
        ...current,
        {
          id: nextId.current++,
          role: "assistant",
          text: reply.ok ? reply.answer : reply.error,
          table: reply.ok ? reply.table : null,
          failed: !reply.ok,
        },
      ]);
    },
    onError: () => {
      setMessages((current) => [
        ...current,
        {
          id: nextId.current++,
          role: "assistant",
          text: "Não consegui responder agora. Pode tentar de novo em instantes?",
          table: null,
          failed: true,
        },
      ]);
    },
  });

  useEffect(() => {
    if (messages.length > 0 || mutation.isPending) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages.length, mutation.isPending]);

  const send = (text: string): void => {
    const question = text.trim().slice(0, 500);
    if (!question || mutation.isPending) return;
    const history = messages
      .filter((message) => !message.failed)
      .slice(-6)
      .map((message) => ({ role: message.role, text: message.text.slice(0, 2000) }));
    setMessages((current) => [
      ...current,
      { id: nextId.current++, role: "user", text: question, table: null, failed: false },
    ]);
    setDraft("");
    mutation.mutate({ data: { question, history } });
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    send(draft);
  };

  return (
    <div className="mx-auto flex h-dvh w-full max-w-2xl flex-col bg-background sm:border-x">
      <header className="shrink-0 border-b bg-card/80 px-4 pt-3 pb-3 backdrop-blur-sm">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <LogoMark className="size-10 shrink-0" />
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-bold leading-tight tracking-tight">
              Caixa Claro
            </h1>
            <p className="truncate text-sm text-muted-foreground">
              O dinheiro da loja, explicado em conversa
            </p>
          </div>
        </div>
        <div
          role="note"
          className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-2 rounded-xl border border-notice-border bg-notice px-3 py-2 text-xs leading-snug text-notice-foreground"
        >
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>Dados fictícios.</strong> Contas e lançamentos da loja de exemplo “
            {overview.business}” vêm de um banco de teste (sandbox Plaid). Em produção, a integração
            no Brasil seria via Open Finance/Pluggy, com consentimento do cliente.
          </p>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="space-y-4">
          <AssistantBubble>
            <p>
              Oi! Eu olho as contas de demonstração da {overview.business} e te conto, sem
              complicação, como anda o dinheiro da loja. Pergunte do seu jeito ou toque numa das
              sugestões aqui embaixo.
            </p>
            <p className="mt-2 flex items-start gap-1.5 text-sm text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>Nunca vou pedir senha, chave ou dado do seu banco.</span>
            </p>
          </AssistantBubble>

          <PatternsCard patterns={overview.patterns} />

          {messages.map((message) =>
            message.role === "user" ? (
              <div key={message.id} className="flex justify-end">
                <p className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-line text-primary-foreground">
                  {message.text}
                </p>
              </div>
            ) : (
              <AssistantBubble key={message.id} failed={message.failed}>
                <p className="whitespace-pre-line">{message.text}</p>
                {message.table ? <ReplyTable table={message.table} /> : null}
              </AssistantBubble>
            ),
          )}

          {mutation.isPending ? (
            <AssistantBubble>
              <span
                role="status"
                aria-label="Caixa Claro está respondendo"
                className="flex gap-1 py-1.5"
              >
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="typing-dot size-2 rounded-full bg-primary"
                    style={{ animationDelay: `${dot * 0.18}s` }}
                  />
                ))}
              </span>
            </AssistantBubble>
          ) : null}
          <div ref={endRef} />
        </div>
      </main>

      <footer className="shrink-0 border-t bg-card/80 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm">
        <div
          role="group"
          aria-label="Perguntas rápidas"
          className="scrollbar-none flex gap-2 overflow-x-auto px-4 pb-3"
        >
          {QUICK_QUESTIONS.map((question) => (
            <Button
              key={question}
              type="button"
              variant="secondary"
              size="sm"
              disabled={mutation.isPending}
              onClick={() => send(question)}
              className="shrink-0 rounded-full border px-3.5"
            >
              {question}
            </Button>
          ))}
        </div>
        <form onSubmit={onSubmit} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-4">
          <Input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={500}
            aria-label="Sua pergunta"
            placeholder="Pergunte sobre o dinheiro da loja…"
            autoComplete="off"
            className="h-12 rounded-full bg-background px-4 text-base"
          />
          <Button
            type="submit"
            size="icon"
            aria-label="Enviar pergunta"
            disabled={mutation.isPending || draft.trim().length === 0}
            className="size-12 shrink-0 rounded-full"
          >
            <SendHorizontal className="size-5" aria-hidden="true" />
          </Button>
        </form>
        <p className="mt-2 px-4 text-center text-[11px] text-muted-foreground">
          Demonstração: não digite senhas nem dados bancários reais.
        </p>
      </footer>
    </div>
  );
}
