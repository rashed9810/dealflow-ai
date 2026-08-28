import { describe, expect, it, vi } from "vitest";
import { calculateMatchScore, hasActiveEntitlement, leadFingerprint, validateAiLeadOutput } from "../shared/dealflow";
import { appRouter } from "./routers";
import { setLeadState, upsertPreferences, updateLeadStatus } from "./db";

vi.mock("./db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./db")>();
  return { ...actual, setLeadState: vi.fn(actual.setLeadState), upsertPreferences: vi.fn(actual.upsertPreferences), updateLeadStatus: vi.fn(actual.updateLeadStatus) };
});

describe("DealFlow lead utilities", () => {
  it("creates stable fingerprints for equivalent source URLs", () => {
    expect(leadFingerprint("source-1", "https://example.com/RFP/123/")).toBe(leadFingerprint("source-1", "https://example.com/RFP/123/"));
    expect(leadFingerprint("source-1", "https://example.com/RFP/123/")).not.toBe(leadFingerprint("source-2", "https://example.com/RFP/123/"));
  });

  it("validates only bounded AI lead output", () => {
    const valid = { title: "A", organization: "Org", location: "Remote", budget_text: "$10,000", budget_min: 10000, budget_max: null, currency: "USD", deadline: null, summary: "Summary", requirements: ["A"], match_topics: ["web design"], confidence: 0.8 };
    expect(validateAiLeadOutput(valid)).toBe(true);
    expect(validateAiLeadOutput({ ...valid, confidence: 1.4 })).toBe(false);
    expect(validateAiLeadOutput({ ...valid, requirements: "not-an-array" })).toBe(false);
  });

  it("scores a keyword and location fit above a mismatch", () => {
    const preferences = { niche: "web design", keywords: ["accessibility", "CMS"], locations: ["United States"], notifyEnabled: true };
    const fit = calculateMatchScore({ title: "Accessibility website redesign", summary: "CMS project", requirements: [], topics: ["web design"], location: "United States · Remote", budget: "$50,000" }, preferences);
    const mismatch = calculateMatchScore({ title: "Accounting audit", summary: "Tax work", requirements: [], topics: ["finance"], location: "France", budget: "Unknown" }, preferences);
    expect(fit).toBeGreaterThan(mismatch);
  });

  it("grants access only to active or trialing subscriptions", () => {
    expect(hasActiveEntitlement("active")).toBe(true);
    expect(hasActiveEntitlement("trialing")).toBe(true);
    expect(hasActiveEntitlement("canceled")).toBe(false);
    expect(hasActiveEntitlement(undefined)).toBe(false);
  });
});


describe("DealFlow procedures", () => {
  it("returns sample opportunities through the public lead procedure", async () => {
    const caller = appRouter.createCaller({ user: undefined, req: {} as any, res: {} as any });
    const leads = await caller.leads.sample();
    expect(leads.length).toBeGreaterThan(0);
    expect(leads[0]).toHaveProperty("matchScore");
  });

  it("rejects preference access without an authenticated user", async () => {
    const caller = appRouter.createCaller({ user: undefined, req: {} as any, res: {} as any });
    await expect(caller.preferences.get()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});


describe("DealFlow protected procedures", () => {
  const userContext = (role: "user" | "admin") => ({
    user: { id: 99, role } as any,
    req: {} as any,
    res: {} as any,
  });

  it("returns a safe billing status for an authenticated user", async () => {
    const caller = appRouter.createCaller(userContext("user"));
    const status = await caller.billing.status();
    expect(["none", "active", "trialing", "canceled"]).toContain(status.status);
  });

  it("allows admin procedures only for admin users", async () => {
    const adminCaller = appRouter.createCaller(userContext("admin"));
    const sources = await adminCaller.admin.sources();
    expect(sources.length).toBeGreaterThan(0);
    const userCaller = appRouter.createCaller(userContext("user"));
    await expect(userCaller.admin.sources()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});


describe("DealFlow persistence contracts", () => {
  const context = (role: "user" | "admin") => ({ user: { id: 123, role } as any, req: {} as any, res: {} as any });

  it("returns a complete preference shape for authenticated users", async () => {
    const caller = appRouter.createCaller(context("user"));
    const preferences = await caller.preferences.get();
    expect(preferences).toMatchObject({ userId: 123, niche: expect.any(String), keywords: expect.any(Array), locations: expect.any(Array), notifyEnabled: expect.any(Boolean) });
  });

  it("rejects non-database sample lead ids with a typed error", async () => {
    const caller = appRouter.createCaller(context("user"));
    await expect(caller.leadState.toggle({ leadId: "sample-demo", field: "saved" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("returns a typed admin scrape response", async () => {
    const caller = appRouter.createCaller(context("admin"));
    const result = await caller.admin.runScrape({});
    expect(result.started).toBe(true);
    expect(result.sourceId).toBe("all");
  });
});


describe("DealFlow authorization and review errors", () => {
  const context = (role: "user" | "admin") => ({ user: { id: 456, role } as any, req: {} as any, res: {} as any });

  it("rejects paid lead detail access without an active subscription", async () => {
    const caller = appRouter.createCaller(context("user"));
    await expect(caller.leads.getById({ id: "lead-1" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("returns NOT_FOUND for an admin review of an invalid stored lead", async () => {
    const caller = appRouter.createCaller(context("admin"));
    await expect(caller.admin.reviewLead({ leadId: "not-a-stored-lead", status: "approved" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});


describe("DealFlow backend failure contracts", () => {
  const context = (role: "user" | "admin") => ({ user: { id: 789, role } as any, req: {} as any, res: {} as any });

  it("returns a stored lead after a successful admin review mutation", async () => {
    vi.mocked(updateLeadStatus).mockResolvedValueOnce({ id: 77, status: "approved" } as any);
    const caller = appRouter.createCaller(context("admin"));
    const result = await caller.admin.reviewLead({ leadId: "lead-77", status: "approved" });
    expect(result).toMatchObject({ id: 77, status: "approved" });
  });

  it("reports typed errors when preference persistence is unavailable", async () => {
    vi.mocked(upsertPreferences).mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(context("user"));
    await expect(caller.preferences.update({ niche: "Web design", keywords: ["CMS"], locations: ["United States"], notifyEnabled: true })).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });

  it("reports typed errors when lead-state persistence is unavailable", async () => {
    vi.mocked(setLeadState).mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(context("user"));
    await expect(caller.leadState.toggle({ leadId: "lead-77", field: "saved" })).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });

  it("passes an explicit false value to lead-state persistence", async () => {
    vi.mocked(setLeadState).mockResolvedValueOnce({ saved: false } as any);
    const caller = appRouter.createCaller(context("user"));
    await caller.leadState.toggle({ leadId: "lead-77", field: "saved", value: false });
    expect(setLeadState).toHaveBeenCalledWith(789, 77, "saved", false);
  });
});
