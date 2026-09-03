import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { billingConfig, cancelSubscription, createCheckoutSession, createPortalSession, getBillingInfoFromStripe, getStripeInvoices, getStripePaymentMethods, resumeSubscription } from "./_core/billing";
import { getBdtExchangeRate } from "./_core/exchangeRate";
import { createBangladeshPaymentSession, getSupportedBangladeshMethods, validateBangladeshPaymentRequest } from "./_core/bdPayments";
import {
  createBangladeshTransaction,
  createInvoice,
  createScrapeRun,
  createSource,
  deletePaymentMethod,
  getBillingInformation,
  getInvoiceById as getLocalInvoiceById,
  getLeadById,
  getPreferences,
  getSubscription,
  getSubscriptionStatus,
  listBangladeshTransactions,
  listInvoices as listLocalInvoices,
  listPaymentMethods as listLocalPaymentMethods,
  listPendingLeads,
  listScrapeRuns,
  listSources,
  setLeadState,
  updateBangladeshTransactionStatus,
  updateInvoiceStatus,
  updateLeadStatus,
  updateSource,
  updateUserProfile,
  upsertBillingInformation,
  upsertPreferences,
  listLeads,
} from "./db";
import { subscriptions } from "../drizzle/schema";
import { and, desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { sampleLeads } from "../shared/dealflow";
import { scrapeSources } from "./_core/scraper";
import { sendDailyDigest } from "./_core/digest";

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
    list: protectedProcedure.query(async ({ ctx }) => {
      const entitled = ctx.user.role === "admin" || ["active", "trialing"].includes(await getSubscriptionStatus(ctx.user.id));
      if (!entitled) throw new TRPCError({ code: "FORBIDDEN", message: "An active subscription is required to view opportunities." });
      const stored = await listLeads("approved");
      return stored?.length ? stored : sampleLeads.filter((lead) => lead.status === "approved");
    }),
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
    subscription: protectedProcedure.query(async ({ ctx }) => {
      const stored = await getSubscription(ctx.user.id);
      if (!stored) return { plan: "pro", status: "none" as const, amount: 149, currency: "USD" };
      return { plan: stored.plan, status: stored.status, amount: 149, currency: "USD", currentPeriodEnd: stored.currentPeriodEnd, cancelAtPeriodEnd: stored.cancelAtPeriodEnd };
    }),
    exchangeRate: protectedProcedure.query(async () => {
      return getBdtExchangeRate();
    }),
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
    cancel: protectedProcedure.mutation(async ({ ctx }) => {
      try {
        const result = await cancelSubscription(ctx.user.id);
        return { success: true, status: result.status, cancelAtPeriodEnd: result.cancel_at_period_end };
      } catch (error) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: error instanceof Error ? error.message : "Unable to cancel subscription." });
      }
    }),
    resume: protectedProcedure.mutation(async ({ ctx }) => {
      try {
        const result = await resumeSubscription(ctx.user.id);
        return { success: true, status: result.status, cancelAtPeriodEnd: result.cancel_at_period_end };
      } catch (error) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: error instanceof Error ? error.message : "Unable to resume subscription." });
      }
    }),
    paymentMethods: protectedProcedure.query(async ({ ctx }) => {
      const subscription = await getSubscription(ctx.user.id);
      const localMethods = await listLocalPaymentMethods(ctx.user.id);
      if (subscription?.stripeCustomerId) {
        const stripeMethods = await getStripePaymentMethods(subscription.stripeCustomerId);
        return [...localMethods, ...stripeMethods.map(m => ({ ...m, provider: "stripe" as const }))];
      }
      return localMethods;
    }),
    invoices: protectedProcedure.query(async ({ ctx }) => {
      const localInvoices = await listLocalInvoices(ctx.user.id);
      const subscription = await getSubscription(ctx.user.id);
      if (subscription?.stripeCustomerId) {
        const stripeInvoices = await getStripeInvoices(subscription.stripeCustomerId);
        for (const si of stripeInvoices) {
          const exists = localInvoices.some((li: any) => li.providerInvoiceId === si.providerInvoiceId);
          if (!exists) {
            await createInvoice({
              userId: ctx.user.id,
              amount: String(si.amount),
              currency: si.currency,
              status: si.status ?? "pending",
              description: si.description,
              plan: si.plan,
              provider: si.provider,
              providerInvoiceId: si.providerInvoiceId,
              providerPaymentId: si.providerPaymentId ?? null,
            });
          }
        }
      }
      const merged = await listLocalInvoices(ctx.user.id);
      return merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }),
    invoice: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ ctx, input }) => {
      const local = await getLocalInvoiceById(ctx.user.id, input.id);
      if (local) return local;
      throw new TRPCError({ code: "NOT_FOUND", message: "Invoice not found." });
    }),
    billingInformation: protectedProcedure.query(async ({ ctx }) => {
      const stored = await getBillingInformation(ctx.user.id);
      if (stored) return stored;
      const subscription = await getSubscription(ctx.user.id);
      if (subscription?.stripeCustomerId) {
        const stripeInfo = await getBillingInfoFromStripe(subscription.stripeCustomerId);
        if (stripeInfo) {
          const created = await upsertBillingInformation({ userId: ctx.user.id, ...stripeInfo });
          return created;
        }
      }
      return { userId: ctx.user.id };
    }),
    updateBillingInformation: protectedProcedure.input(z.object({
      fullName: z.string().trim().min(1).max(120).optional(),
      email: z.string().trim().email().max(320).optional(),
      companyName: z.string().trim().max(255).optional(),
      country: z.string().trim().max(128).optional(),
      address: z.string().trim().max(255).optional(),
      city: z.string().trim().max(128).optional(),
      postalCode: z.string().trim().max(32).optional(),
      taxId: z.string().trim().max(128).optional(),
    })).mutation(async ({ ctx, input }) => {
      const existing = await getBillingInformation(ctx.user.id);
      const data = { ...existing, ...input, userId: ctx.user.id };
      const result = await upsertBillingInformation(data);
      if (!result) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Billing information could not be saved." });
      return result;
    }),
    bdMethods: protectedProcedure.query(() => getSupportedBangladeshMethods()),
    createBangladeshPayment: protectedProcedure.input(z.object({
      amount: z.number().positive(),
      method: z.string().min(1),
      phoneNumber: z.string().optional(),
      reference: z.string().optional(),
    })).mutation(async ({ ctx, input }) => {
      const validation = validateBangladeshPaymentRequest({
        userId: ctx.user.id,
        amount: input.amount,
        currency: "BDT",
        method: input.method,
        phoneNumber: input.phoneNumber,
        reference: input.reference,
      });
      if (!validation.valid) {
        throw new TRPCError({ code: "BAD_REQUEST", message: validation.error || "Invalid payment request." });
      }
      const transaction = await createBangladeshTransaction({
        userId: ctx.user.id,
        amount: String(input.amount),
        currency: "BDT",
        method: input.method,
        status: "pending",
        phoneNumber: input.phoneNumber,
        reference: input.reference,
      });
      const result = await createBangladeshPaymentSession({
        userId: ctx.user.id,
        subscriptionId: undefined,
        amount: input.amount,
        currency: "BDT",
        method: input.method,
        phoneNumber: input.phoneNumber,
        reference: input.reference,
      });
      if (result.success && result.transactionId && transaction) {
        await updateBangladeshTransactionStatus(transaction.id, result.status, result.providerTransactionId);
        await createInvoice({
          userId: ctx.user.id,
          amount: String(input.amount),
          currency: "BDT",
          status: result.status,
          description: `Bangladesh payment via ${input.method}`,
          plan: "pro",
          provider: "bangladesh_gateway",
          providerInvoiceId: result.transactionId,
          providerPaymentId: result.providerTransactionId ?? null,
        });
      }
      return result;
    }),
    bdTransactions: protectedProcedure.query(async ({ ctx }) => {
      return listBangladeshTransactions(ctx.user.id);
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
        const results = await scrapeSources(numericSourceId);
        return { started: true, sourceId: input.sourceId, persisted: results.length > 0, results };
      }
      const results = await scrapeSources();
      return { started: true, sourceId: input.sourceId ?? "all", persisted: results.length > 0, results };
    }),
    createSource: adminProcedure.input(z.object({ name: z.string().trim().min(2).max(255), url: z.string().url().max(1024), sourceType: z.string().trim().min(1).max(64) })).mutation(async ({ input }) => {
      const source = await createSource({ ...input, active: true });
      if (!source) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database is unavailable." });
      return source;
    }),
    updateSource: adminProcedure.input(z.object({ sourceId: z.string().min(1), name: z.string().trim().min(2).max(255).optional(), url: z.string().url().max(1024).optional(), active: z.boolean().optional() })).mutation(async ({ input }) => {
      const sourceId = Number(input.sourceId.replace(/^source-/, ""));
      if (!Number.isInteger(sourceId) || sourceId <= 0) throw new TRPCError({ code: "NOT_FOUND", message: "Stored source not found." });
      const updated = await updateSource(sourceId, { name: input.name, url: input.url, active: input.active });
      if (updated === undefined) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database is unavailable." });
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Stored source not found." });
      return updated;
    }),
    sendDigest: adminProcedure.input(z.object({ since: z.coerce.date().optional() }).optional()).mutation(async ({ input }) => {
      try {
        return await sendDailyDigest(input?.since);
      } catch (error) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: error instanceof Error ? error.message : "Unable to send digest." });
      }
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
