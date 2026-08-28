export type LeadStatus = "pending" | "approved" | "rejected" | "archived";

export type Lead = {
  id: string;
  title: string;
  organization: string;
  location: string;
  source: string;
  sourceUrl: string;
  budget: string;
  deadline: string;
  summary: string;
  requirements: string[];
  topics: string[];
  matchScore: number;
  status: LeadStatus;
  isSample?: boolean;
};

export type UserPreferences = {
  niche: string;
  keywords: string[];
  locations: string[];
  minBudget?: number;
  maxBudget?: number;
  notifyEnabled: boolean;
};

export const sampleLeads: Lead[] = [
  {
    id: "lead-1",
    title: "Website redesign and digital brand refresh",
    organization: "Northstar Community Foundation",
    location: "United States · Remote eligible",
    source: "Foundation RFP Center",
    sourceUrl: "https://example.com/opportunities/northstar",
    budget: "$80,000–$120,000",
    deadline: "Sep 18, 2026",
    summary: "Northstar is seeking a partner to modernize its public website, clarify its information architecture, and create a more accessible digital brand system for donors and program partners.",
    requirements: ["Experience with nonprofit or civic organizations", "WCAG 2.2 AA delivery", "CMS migration and training"],
    topics: ["web design", "accessibility", "CMS"],
    matchScore: 96,
    status: "approved",
    isSample: true,
  },
  {
    id: "lead-2",
    title: "Digital experience partner for climate data platform",
    organization: "Blue River Labs",
    location: "Canada · Hybrid",
    source: "Open Procurement Monitor",
    sourceUrl: "https://example.com/opportunities/blue-river",
    budget: "$45,000–$70,000",
    deadline: "Oct 02, 2026",
    summary: "Blue River Labs needs a product-minded web studio to turn complex climate data into a clear marketing and education experience for municipalities and researchers.",
    requirements: ["Data visualization portfolio", "B2B SaaS positioning", "Discovery workshop facilitation"],
    topics: ["web design", "data visualization", "B2B SaaS"],
    matchScore: 91,
    status: "approved",
    isSample: true,
  },
  {
    id: "lead-3",
    title: "Brand website and campaign landing pages",
    organization: "Harbor & Field Architecture",
    location: "United Kingdom · Remote eligible",
    source: "Public Sector Tenders",
    sourceUrl: "https://example.com/opportunities/harbor-field",
    budget: "$25,000–$40,000",
    deadline: "Sep 29, 2026",
    summary: "A growing architecture practice is looking for a small studio to redesign its portfolio-led website and create a flexible campaign system for new project launches.",
    requirements: ["Editorial portfolio presentation", "Flexible page templates", "Launch support"],
    topics: ["web design", "branding", "editorial"],
    matchScore: 84,
    status: "approved",
    isSample: true,
  },
  {
    id: "lead-4",
    title: "Inclusive services microsite for regional health network",
    organization: "Cedar Health Network",
    location: "United States · Midwest preferred",
    source: "Regional Bid Notices",
    sourceUrl: "https://example.com/opportunities/cedar-health",
    budget: "$60,000–$90,000",
    deadline: "Oct 14, 2026",
    summary: "Cedar Health wants a patient-friendly microsite that explains community services in plain language and supports multilingual content across a distributed team.",
    requirements: ["Health or public service experience", "Multilingual content patterns", "Content governance"],
    topics: ["web design", "content strategy", "accessibility"],
    matchScore: 79,
    status: "approved",
    isSample: true,
  },
  {
    id: "lead-5",
    title: "E-commerce conversion audit and redesign",
    organization: "Morrow Goods",
    location: "United States · Remote",
    source: "Commerce Opportunity Index",
    sourceUrl: "https://example.com/opportunities/morrow-goods",
    budget: "$35,000–$55,000",
    deadline: "Nov 01, 2026",
    summary: "Morrow Goods is looking for a conversion-focused partner to audit its storefront and deliver a refined shopping journey for a premium home goods line.",
    requirements: ["Shopify experience", "Conversion research", "Design system handoff"],
    topics: ["e-commerce", "Shopify", "conversion"],
    matchScore: 73,
    status: "pending",
    isSample: true,
  },
];

export function normalizeFingerprintPart(value: string) {
  return value.trim().toLowerCase().replace(/https?:\/\//, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function leadFingerprint(sourceId: string, sourceUrl: string, title?: string, deadline?: string) {
  const canonical = sourceUrl.trim() || `${title ?? ""}-${deadline ?? ""}`;
  return `${normalizeFingerprintPart(sourceId)}:${normalizeFingerprintPart(canonical)}`;
}

export function calculateMatchScore(lead: Pick<Lead, "title" | "summary" | "requirements" | "topics" | "location" | "budget">, preferences: UserPreferences) {
  const haystack = [lead.title, lead.summary, ...lead.requirements, ...lead.topics].join(" ").toLowerCase();
  const keywordHits = preferences.keywords.filter((keyword) => haystack.includes(keyword.toLowerCase())).length;
  const keywordScore = preferences.keywords.length ? Math.min(keywordHits / preferences.keywords.length, 1) * 45 : 20;
  const locationScore = preferences.locations.length === 0 || preferences.locations.some((location) => lead.location.toLowerCase().includes(location.toLowerCase())) ? 25 : 0;
  const nicheScore = preferences.niche && haystack.includes(preferences.niche.toLowerCase()) ? 20 : 10;
  const budgetScore = preferences.minBudget || preferences.maxBudget ? (lead.budget.includes("$") ? 10 : 0) : 10;
  return Math.round(Math.min(keywordScore + locationScore + nicheScore + budgetScore, 100));
}

export function hasActiveEntitlement(status?: string | null) {
  return status === "active" || status === "trialing";
}

export function validateAiLeadOutput(value: unknown): value is { title: string; organization: string; location: string; budget_text: string; budget_min: number | null; budget_max: number | null; currency: string; deadline: string | null; summary: string; requirements: string[]; match_topics: string[]; confidence: number } {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  const isNullableNumber = (candidate: unknown) => candidate === null || typeof candidate === "number";
  const isNullableIsoDate = (candidate: unknown) => candidate === null || (typeof candidate === "string" && !Number.isNaN(Date.parse(candidate)) && /^\d{4}-\d{2}-\d{2}T/.test(candidate));
  const isStringArray = (candidate: unknown) => Array.isArray(candidate) && candidate.every((entry) => typeof entry === "string" && entry.trim().length > 0);
  const nonEmpty = (candidate: unknown) => typeof candidate === "string" && candidate.trim().length > 0;
  return nonEmpty(item.title) && nonEmpty(item.organization) && nonEmpty(item.location) && nonEmpty(item.budget_text) && isNullableNumber(item.budget_min) && isNullableNumber(item.budget_max) && nonEmpty(item.currency) && isNullableIsoDate(item.deadline) && nonEmpty(item.summary) && isStringArray(item.requirements) && isStringArray(item.match_topics) && typeof item.confidence === "number" && item.confidence >= 0 && item.confidence <= 1;
}
