import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { answerQuestion, loadOverview } from "./assistant.server";

const askSchema = z.object({
  question: z.string().trim().min(1).max(500),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(2000) }))
    .max(8),
});

export const getOverview = createServerFn({ method: "GET" }).handler(async () => loadOverview());

export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator((input) => askSchema.parse(input))
  .handler(async ({ data }) => answerQuestion(data.question, data.history));
