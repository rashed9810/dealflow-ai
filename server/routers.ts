import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { createScrapeRun, getLeadById, getPreferences, getSubscriptionStatus, listPendingLeads, listScrapeRuns, listSources, setLeadState, updateLeadStatus, updateUserProfile, upsertPreferences } from "./db";
import { subscriptions } from "../drizzle/schema";
import { desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { sampleLeads } from "../shared/dealflow";
import { billingConfig, createCheckoutSession, createPortalSession } from "./_core/billing";

const fallbackSources = [
  { id: "source-1", name: "Foundation RFP Center", url: "https://example.com/foundation", active: true, lastScraped: "Today, 08:12" },
  { id: "source-2", name: "Open Procurement Monitor", url: "https://example.com/procurement", active: true, lastScraped: "Today, 08:08" },
  { id: "source-3", name: "Regional Bid Notices", url: "https://example.com/bids", active: false, lastScraped: "Aug 14, 2026" },
];

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  profile: router({
    update: protectedProcedure.input(z.object({ name: z.string().trim().min(2).max(120) })).mutation(async ({ ctx, input }) => {
      if (process.env.NODE_ENV !== "production" && ctx.user.openId === "local-demo") {
        return { ...ctx.user, name: input.name };
      }
      const updated = await updateUserProfile(ctx.user.id, input.name);
      if (!updated) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Profile could not be saved." });
      return updated;
    }),
  }),
  leads: router({
    sample: publicProcedure.query(() => sampleLeads),
    getById: protectedProcedure.input(z.object({ id: z.string() })).query(async ({ ctx, input }) => {
      const entitled = ctx.user.role === "admin" || ["active", "trialing"].includes(await getSubscriptionStatus(ctx.user.id));
      if (!entitled) throw new TRPCError({ code: "FORBIDDEN", message: "An active subscription is required to view lead details." });
      const numericId = Number(input.id.replace(/^lead-/, ""));
      if (Number.isInteger(numericId) && numericId > 0) {
        const stored = await getLeadById(numericId);
        if (stored) return stored;
      }
      return sampleLeads.find((lead) => lead.id === input.id) ?? null;
    }),
  }),
  preferences: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      const stored = await getPreferences(ctx.user.id);
      return stored ?? { userId: ctx.user.id, niche: "Boutique web design agencies", keywords: ["web design", "accessibility", "CMS"], locations: ["United States", "Canada", "United Kingdom"], notifyEnabled: true, emailFrequency: "daily", timezone: "UTC" };
    }),
    update: protectedProcedure.input(z.object({ niche: z.string().trim().min(2).max(255), keywords: z.array(z.string().trim().min(1).max(100)).max(50), locations: z.array(z.string().trim().min(1).max(100)).max(50), notifyEnabled: z.boolean() })).mutation(async ({ ctx, input }) => {
      if (process.env.NODE_ENV !== "production" && ctx.user.openId === "local-demo") {
        return { userId: ctx.user.id, ...input, emailFrequency: "daily", timezone: "UTC" };
      }
      try {
        const result = await upsertPreferences(ctx.user.id, { niche: input.niche, keywords: input.keywords, locations: input.locations, notifyEnabled: input.notifyEnabled });
        if (!result) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database is unavailable; preferences were not saved." });
        return result;
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Preferences could not be saved." });
      }
    }),
  }),
  leadState: router({
    toggle: protectedProcedure.input(z.object({ leadId: z.string().min(1), field: z.enum(["saved", "dismissed", "seen"]), value: z.boolean().optional() })).mutation(async ({ ctx, input }) => {
      if (process.env.NODE_ENV !== "production" && ctx.user.openId === "local-demo") {
        return { ...input, userId: ctx.user.id, updated: true, persisted: false };
      }
      const numericId = Number(input.leadId.replace(/^lead-/, ""));
      if (!Number.isInteger(numericId) || numericId <= 0) throw new TRPCError({ code: "NOT_FOUND", message: "Stored lead not found; sample opportunities cannot be persisted." });
      try {
        const result = await setLeadState(ctx.user.id, numericId, input.field, input.value ?? true);
        if (!result) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database is unavailable; lead state was not saved." });
        return { ...input, userId: ctx.user.id, updated: true, persisted: true };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Lead state could not be saved." });
      }
    }),
  }),
  billing: router({
    status: protectedProcedure.query(async ({ ctx }) => ({ status: await getSubscriptionStatus(ctx.user.id), ...billingConfig() })),
    checkout: protectedProcedure.mutation(async ({ ctx }) => {
      try {
        const session = await createCheckoutSession(ctx.user.id, ctx.user.email, ctx.user.openId);
        return { url: session.url };
      } catch (error) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: error instanceof Error ? error.message : "Unable to start checkout." });
      }
    }),
    portal: protectedProcedure.mutation(async ({ ctx }) => {
      try {
        const session = await createPortalSession(ctx.user.id);
        return { url: session.url };
      } catch (error) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: error instanceof Error ? error.message : "Unable to open billing portal." });
      }
    }),
  }),
  admin: router({
    sources: adminProcedure.query(async () => {
      const stored = await listSources();
      if (stored?.length) return stored.map((source) => ({ id: String(source.id), name: source.name, url: source.url, active: source.active, lastScraped: source.lastScrapedAt?.toISOString() ?? "Never" }));
      return fallbackSources;
    }),
    scrapeRuns: adminProcedure.query(async () => {
      const stored = await listScrapeRuns();
      if (stored?.length) return stored.map((run) => ({ id: String(run.id), source: String(run.sourceId), status: run.status, found: run.foundCount, started: run.startedAt.toISOString() }));
      return [
        { id: "run-1", source: "Foundation RFP Center", status: "completed", found: 14, started: "Today, 08:12" },
        { id: "run-2", source: "Open Procurement Monitor", status: "completed", found: 9, started: "Today, 08:08" },
        { id: "run-3", source: "Regional Bid Notices", status: "failed", found: 0, started: "Aug 14, 2026" },
      ];
    }),
    runScrape: adminProcedure.input(z.object({ sourceId: z.string().optional() })).mutation(async ({ input }) => {
      const numericSourceId = input.sourceId ? Number(input.sourceId.replace(/^source-/, "")) : NaN;
      if (Number.isInteger(numericSourceId) && numericSourceId > 0) {
        await createScrapeRun(numericSourceId);
        return { started: true, sourceId: input.sourceId, persisted: true };
      }
      return { started: true, sourceId: input.sourceId ?? "all", persisted: false };
    }),
    pendingLeads: adminProcedure.query(async () => {
      const stored = await listPendingLeads();
      return stored?.length ? stored : sampleLeads.filter((lead) => lead.status === "pending");
    }),
    reviewLead: adminProcedure.input(z.object({ leadId: z.string().min(1), status: z.enum(["approved", "rejected", "archived"]) })).mutation(async ({ input }) => {
      const numericId = Number(input.leadId.replace(/^lead-/, ""));
      if (!Number.isInteger(numericId) || numericId <= 0) throw new TRPCError({ code: "NOT_FOUND", message: "Stored lead not found." });
      const updated = await updateLeadStatus(numericId, input.status);
      if (updated === undefined) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database is unavailable." });
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Stored lead not found." });
      return updated;
    }),
  }),
});

export type AppRouter = typeof appRouter;
