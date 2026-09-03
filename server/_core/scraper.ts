import { createLead, createScrapeRun, getDb, listSources, updateScrapeRun, updateSource } from "../db";
import { leadFingerprint, validateAiLeadOutput } from "../../shared/dealflow";
import { invokeLLM } from "./llm";
import { PDFParse } from "pdf-parse";

const REQUEST_TIMEOUT_MS = 10_000;
const MAX_TEXT_LENGTH = 20_000;

type ScrapeResult = { sourceId: number; runId: number; found: number; status: "completed" | "failed"; error?: string };

const cleanText = (html: string) => html
  .replace(/<script[\s\S]*?<\/script>/gi, " ")
  .replace(/<style[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/gi, " ")
  .replace(/&amp;/gi, "&")
  .replace(/\s+/g, " ")
  .trim()
  .slice(0, MAX_TEXT_LENGTH);

const extractTitle = (html: string, url: string) => {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return cleanText(match?.[1] ?? "") || new URL(url).hostname;
};

const extractJson = (content: string) => {
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)?.[1];
  return JSON.parse(fenced ?? content);
};

const enrichWithAi = async (source: { id: number; name: string; url: string }, excerpt: string) => {
  try {
    const result = await invokeLLM({
      messages: [
        { role: "system", content: "Extract a public business opportunity into the requested JSON schema. Never invent missing facts; use null for unknown numbers or dates." },
        { role: "user", content: `Source: ${source.name}\nURL: ${source.url}\nDocument text:\n${excerpt}` },
      ],
      outputSchema: {
        name: "opportunity",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" }, organization: { type: "string" }, location: { type: "string" }, budget_text: { type: "string" }, budget_min: { type: ["number", "null"] }, budget_max: { type: ["number", "null"] }, currency: { type: "string" }, deadline: { type: ["string", "null"] }, summary: { type: "string" }, requirements: { type: "array", items: { type: "string" } }, match_topics: { type: "array", items: { type: "string" } }, confidence: { type: "number", minimum: 0, maximum: 1 },
          },
          required: ["title", "organization", "location", "budget_text", "budget_min", "budget_max", "currency", "deadline", "summary", "requirements", "match_topics", "confidence"],
          additionalProperties: false,
        },
        strict: true,
      },
      maxTokens: 1200,
    });
    const content = result.choices[0]?.message.content;
    const parsed = typeof content === "string" ? extractJson(content) : null;
    return validateAiLeadOutput(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const fallbackLead = (source: { id: number; name: string; url: string }, html: string) => {
  const title = extractTitle(html, source.url);
  const excerpt = cleanText(html);
  const fingerprint = leadFingerprint(String(source.id), source.url, title);
  return {
    sourceId: source.id,
    fingerprint,
    title: title.slice(0, 512),
    organization: source.name.slice(0, 255),
    location: "Public web source",
    sourceUrl: source.url,
    budgetText: null,
    budgetMin: null,
    budgetMax: null,
    currency: "USD",
    deadline: null,
    summary: excerpt.slice(0, 1000) || "Opportunity details require admin review.",
    requirements: [],
    matchTopics: ["web design"],
    rawExcerpt: excerpt,
    status: "pending" as const,
    confidence: "0.000",
  };
};

export async function scrapeSource(source: { id: number; name: string; url: string }): Promise<ScrapeResult> {
  const run = await createScrapeRun(source.id);
  if (!run) return { sourceId: source.id, runId: 0, found: 0, status: "failed", error: "Database is unavailable." };
  const runId = Number(run[0]?.insertId ?? 0);

  try {
    const response = await fetch(source.url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), headers: { accept: "text/html,application/xhtml+xml" } });
    if (!response.ok) throw new Error(`Source returned HTTP ${response.status}`);
    const contentType = response.headers.get("content-type") ?? "";
    let excerpt: string;
    if (contentType.includes("application/pdf") || source.url.toLowerCase().endsWith(".pdf")) {
      const parser = new PDFParse({ data: Buffer.from(await response.arrayBuffer()) });
      const parsed = await parser.getText();
      excerpt = parsed.text.slice(0, MAX_TEXT_LENGTH);
      await parser.destroy();
    } else if (contentType.includes("text/html") || contentType.includes("application/xhtml+xml")) {
      excerpt = cleanText(await response.text());
    } else {
      throw new Error("Only public HTML and PDF sources are supported by this adapter.");
    }
    const aiLead = await enrichWithAi(source, excerpt);
    const lead = aiLead ? {
      sourceId: source.id,
      fingerprint: leadFingerprint(String(source.id), source.url, aiLead.title, aiLead.deadline ?? undefined),
      title: aiLead.title,
      organization: aiLead.organization,
      location: aiLead.location,
      sourceUrl: source.url,
      budgetText: aiLead.budget_text,
      budgetMin: aiLead.budget_min === null ? null : String(aiLead.budget_min),
      budgetMax: aiLead.budget_max === null ? null : String(aiLead.budget_max),
      currency: aiLead.currency,
      deadline: aiLead.deadline ? new Date(aiLead.deadline) : null,
      summary: aiLead.summary,
      requirements: aiLead.requirements,
      matchTopics: aiLead.match_topics,
      rawExcerpt: excerpt,
      status: "pending" as const,
      confidence: aiLead.confidence.toFixed(3),
    } : fallbackLead(source, excerpt);
    const db = await getDb();
    if (!db) throw new Error("Database is unavailable.");
    try {
      await createLead(lead);
    } catch (error) {
      if (!(error instanceof Error) || !/duplicate|unique/i.test(error.message)) throw error;
    }
    await updateScrapeRun(runId, { status: "completed", foundCount: 1, finishedAt: new Date() });
    await updateSource(source.id, { lastScrapedAt: new Date() });
    return { sourceId: source.id, runId, found: 1, status: "completed" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Scrape failed.";
    await updateScrapeRun(runId, { status: "failed", foundCount: 0, finishedAt: new Date(), errorMessage: message });
    await updateSource(source.id, { lastScrapedAt: new Date() });
    return { sourceId: source.id, runId, found: 0, status: "failed", error: message };
  }
}

export async function scrapeSources(sourceId?: number) {
  const stored = await listSources();
  if (!stored) return [];
  const selected = sourceId ? stored.filter(source => source.id === sourceId) : stored.filter(source => source.active);
  return Promise.all(selected.map(source => scrapeSource({ id: source.id, name: source.name, url: source.url })));
}