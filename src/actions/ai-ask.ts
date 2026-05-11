"use server";

import { auth } from "@clerk/nextjs/server";
import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { listSites } from "@/actions/sites";
import { listMaterials } from "@/actions/materials";

function getModel() {
  const apiKey =
    process.env.AI_GATEWAY_API_KEY ?? process.env.OPENAI_API_KEY ?? "";
  if (!apiKey) return null;
  const baseURL =
    process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1";
  const openai = createOpenAI({ apiKey, baseURL });
  return openai("gpt-4o-mini");
}

export async function askOperationsAssistant(question: string) {
  const { userId } = await auth();
  if (!userId) return { error: "Unauthorized" as const };
  const model = getModel();
  if (!model) return { error: "missing_ai_key" as const };

  const sites = await listSites();
  const siteSummaries = [];
  for (const s of sites.slice(0, 40)) {
    const mats = await listMaterials(s.id);
    siteSummaries.push({
      id: s.id,
      name: s.name,
      type: s.type,
      address: s.address,
      materials: mats.map((m) => ({
        name: m.name,
        price: m.price,
        unit: m.unit,
        category: m.category,
      })),
    });
  }

  const { text } = await generateText({
    model,
    prompt: `You are an assistant for a construction / aggregate hauling company. Answer using ONLY the JSON data below. If data is missing, say what is missing. Keep answers concise and actionable. Cite site names (not UUIDs) when recommending.

Question: ${question}

Sites (subset of database):
${JSON.stringify(siteSummaries, null, 2)}
`,
  });

  return { answer: text };
}
