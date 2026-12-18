import { createServerFn } from "@tanstack/react-start";

import { loadOverview } from "./overview.server";

// Só informa a data de hoje (horário de Brasília) e os padrões; nenhuma IA ou API externa.
export const getOverview = createServerFn({ method: "GET" }).handler(async () => loadOverview());
