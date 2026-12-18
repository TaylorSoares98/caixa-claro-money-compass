import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { CaixaChat } from "@/components/CaixaChat";
import { getOverview } from "@/lib/overview.functions";

const overviewQuery = queryOptions({
  queryKey: ["overview"],
  queryFn: () => getOverview(),
  staleTime: 5 * 60 * 1000,
});

const TITLE = "Caixa Claro — o dinheiro da sua loja em conversa simples";
const DESCRIPTION =
  "Pergunte em português do dia a dia quanto entrou, quanto saiu e onde a loja gasta mais. Demonstração com dados fictícios.";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(overviewQuery),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: IndexError,
  notFoundComponent: () => (
    <p className="p-8 text-center text-muted-foreground">Não encontramos essa página.</p>
  ),
});

function Index() {
  const { data } = useSuspenseQuery(overviewQuery);
  return <CaixaChat overview={data} />;
}

function IndexError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-muted-foreground">Não consegui abrir os dados de demonstração.</p>
      <button
        type="button"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
        className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground"
      >
        Tentar de novo
      </button>
    </div>
  );
}
