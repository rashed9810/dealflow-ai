import { and, desc, eq, gte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertBillingInformation,
  InsertBangladeshTransaction,
  InsertInvoice,
  InsertPaymentMethod,
  InsertSubscription,
  InsertUser,
  InsertUserPreference,
  leads,
  scrapeRuns,
  sources,
  subscriptions,
  userLeadStates,
  userPreferences,
  users,
  billingInformation,
  invoices,
  paymentMethods,
  bangladeshTransactions,
  emailEvents,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId, lastSignedIn: user.lastSignedIn ?? new Date() };
  const updateSet: Record<string, unknown> = { lastSignedIn: values.lastSignedIn };
  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = values[field];
    }
  }
  if (user.role !== undefined || user.openId === ENV.ownerOpenId) {
    values.role = user.role ?? "admin";
    updateSet.role = values.role;
  }
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function updateUserProfile(userId: number, name: string) {
  const db = await getDb();
  if (!db) return undefined;
  await db.update(users).set({ name }).where(eq(users.id, userId));
  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result[0];
}

export async function getPreferences(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).limit(1);
  return result[0];
}

export async function upsertPreferences(userId: number, input: Omit<InsertUserPreference, "userId">) {
  const db = await getDb();
  if (!db) return undefined;
  const existing = await getPreferences(userId);
  if (existing) {
    await db.update(userPreferences).set(input).where(eq(userPreferences.userId, userId));
  } else {
    await db.insert(userPreferences).values({ userId, ...input });
  }
  return getPreferences(userId);
}

export async function getSubscriptionStatus(userId: number) {
  const db = await getDb();
  if (!db) return "none";
  const rows = await db.select({ status: subscriptions.status }).from(subscriptions).where(eq(subscriptions.userId, userId)).orderBy(desc(subscriptions.createdAt)).limit(1);
  return rows[0]?.status ?? "none";
}

export async function getSubscription(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId)).orderBy(desc(subscriptions.createdAt)).limit(1);
  return rows[0];
}

export async function getSubscriptionByCustomerId(stripeCustomerId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(subscriptions).where(eq(subscriptions.stripeCustomerId, stripeCustomerId)).orderBy(desc(subscriptions.createdAt)).limit(1);
  return rows[0];
}

export async function upsertSubscription(input: typeof subscriptions.$inferInsert) {
  const db = await getDb();
  if (!db) return undefined;
  const existing = input.stripeSubscriptionId
    ? await db.select().from(subscriptions).where(eq(subscriptions.stripeSubscriptionId, input.stripeSubscriptionId)).limit(1)
    : input.stripeCustomerId
      ? await db.select().from(subscriptions).where(eq(subscriptions.stripeCustomerId, input.stripeCustomerId)).limit(1)
      : [];
  if (existing[0]) {
    await db.update(subscriptions).set(input).where(eq(subscriptions.id, existing[0].id));
    return { ...existing[0], ...input };
  }
  const result = await db.insert(subscriptions).values(input);
  return { ...input, id: Number(result[0]?.insertId ?? 0) };
}

export async function getBillingInformation(userId: number) {
  const db = await getDb();
  if (!db) {
    return {
      userId,
      id: 0,
      fullName: undefined,
      email: undefined,
      companyName: undefined,
      country: undefined,
      address: undefined,
      city: undefined,
      postalCode: undefined,
      taxId: undefined,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }
  const rows = await db.select().from(billingInformation).where(eq(billingInformation.userId, userId)).limit(1);
  return rows[0];
}

export async function upsertBillingInformation(input: typeof billingInformation.$inferInsert) {
  const db = await getDb();
  if (!db) {
    return {
      ...(input as Record<string, unknown>),
      id: 0,
      userId: input.userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }
  const existing = await db.select().from(billingInformation).where(eq(billingInformation.userId, input.userId)).limit(1);
  if (existing[0]) {
    await db.update(billingInformation).set(input).where(eq(billingInformation.id, existing[0].id));
    return { ...existing[0], ...input };
  }
  const result = await db.insert(billingInformation).values(input);
  return { ...input, id: Number(result[0]?.insertId ?? 0) };
}

export async function listInvoices(userId: number, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(invoices).where(eq(invoices.userId, userId)).orderBy(desc(invoices.createdAt)).limit(limit);
}

export async function getInvoiceById(userId: number, invoiceId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(invoices).where(and(eq(invoices.id, invoiceId), eq(invoices.userId, userId))).limit(1);
  return rows[0];
}

export async function createInvoice(input: typeof invoices.$inferInsert) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.insert(invoices).values(input);
  return { ...input, id: Number(result[0]?.insertId ?? 0) };
}

export async function updateInvoiceStatus(invoiceId: number, status: string, providerPaymentId?: string) {
  const db = await getDb();
  if (!db) return undefined;
  const setData: Record<string, unknown> = { status };
  if (providerPaymentId) setData.providerPaymentId = providerPaymentId;
  await db.update(invoices).set(setData).where(eq(invoices.id, invoiceId));
  const rows = await db.select().from(invoices).where(eq(invoices.id, invoiceId)).limit(1);
  return rows[0];
}

export async function listPaymentMethods(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(paymentMethods).where(eq(paymentMethods.userId, userId)).orderBy(desc(paymentMethods.createdAt));
}

export async function upsertPaymentMethod(input: typeof paymentMethods.$inferInsert) {
  const db = await getDb();
  if (!db) return undefined;
  const existing = input.providerPaymentMethodId
    ? await db.select().from(paymentMethods).where(eq(paymentMethods.providerPaymentMethodId, input.providerPaymentMethodId)).limit(1)
    : [];
  if (existing[0]) {
    await db.update(paymentMethods).set({ ...input, updatedAt: new Date() }).where(eq(paymentMethods.id, existing[0].id));
    return { ...existing[0], ...input };
  }
  const result = await db.insert(paymentMethods).values(input);
  return { ...input, id: Number(result[0]?.insertId ?? 0) };
}

export async function deletePaymentMethod(userId: number, paymentMethodId: number) {
  const db = await getDb();
  if (!db) return false;
  const existing = await db.select().from(paymentMethods).where(and(eq(paymentMethods.id, paymentMethodId), eq(paymentMethods.userId, userId))).limit(1);
  if (!existing[0]) return false;
  await db.delete(paymentMethods).where(eq(paymentMethods.id, paymentMethodId));
  return true;
}

export async function createBangladeshTransaction(input: typeof bangladeshTransactions.$inferInsert) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.insert(bangladeshTransactions).values(input);
  return { ...input, id: Number(result[0]?.insertId ?? 0) };
}

export async function listBangladeshTransactions(userId: number, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(bangladeshTransactions).where(eq(bangladeshTransactions.userId, userId)).orderBy(desc(bangladeshTransactions.createdAt)).limit(limit);
}

export async function updateBangladeshTransactionStatus(transactionId: number, status: string, providerTransactionId?: string) {
  const db = await getDb();
  if (!db) return undefined;
  const setData: Record<string, unknown> = { status };
  if (providerTransactionId) setData.providerTransactionId = providerTransactionId;
  await db.update(bangladeshTransactions).set(setData).where(eq(bangladeshTransactions.id, transactionId));
  const rows = await db.select().from(bangladeshTransactions).where(eq(bangladeshTransactions.id, transactionId)).limit(1);
  return rows[0];
}

export async function setLeadState(userId: number, leadId: number, field: "saved" | "dismissed" | "seen", value: boolean) {
  const db = await getDb();
  if (!db) return undefined;
  const existing = await db.select().from(userLeadStates).where(and(eq(userLeadStates.userId, userId), eq(userLeadStates.leadId, leadId))).limit(1);
  const values = { [field]: value } as Record<string, boolean>;
  if (existing[0]) {
    await db.update(userLeadStates).set(values).where(eq(userLeadStates.id, existing[0].id));
  } else {
    await db.insert(userLeadStates).values({ userId, leadId, ...values });
  }
  const updated = await db.select().from(userLeadStates).where(and(eq(userLeadStates.userId, userId), eq(userLeadStates.leadId, leadId))).limit(1);
  return updated[0];
}

export async function getLeadById(leadId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1);
  return result[0];
}

export async function createLead(input: typeof leads.$inferInsert) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.insert(leads).values(input);
  return { ...input, id: Number(result[0]?.insertId ?? 0) };
}

export async function listLeads(status: "pending" | "approved" | "rejected" | "archived" = "approved") {
  const db = await getDb();
  if (!db) return undefined;
  return db.select().from(leads).where(eq(leads.status, status)).orderBy(desc(leads.createdAt));
}

export async function listApprovedLeadsSince(since: Date) {
  const db = await getDb();
  if (!db) return undefined;
  return db.select().from(leads).where(and(eq(leads.status, "approved"), gte(leads.createdAt, since))).orderBy(desc(leads.createdAt));
}

export async function listDigestUsers() {
  const db = await getDb();
  if (!db) return undefined;
  return db.select({ user: users, preferences: userPreferences }).from(users).innerJoin(userPreferences, eq(users.id, userPreferences.userId));
}

export async function hasEmailEvent(userId: number, leadId: number, type: string) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select({ id: emailEvents.id }).from(emailEvents).where(and(eq(emailEvents.userId, userId), eq(emailEvents.leadId, leadId), eq(emailEvents.type, type))).limit(1);
  return Boolean(rows[0]);
}

export async function createEmailEvent(input: typeof emailEvents.$inferInsert) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.insert(emailEvents).values(input);
  return { ...input, id: Number(result[0]?.insertId ?? 0) };
}

export async function listPendingLeads() {
  const db = await getDb();
  if (!db) return undefined;
  return db.select().from(leads).where(eq(leads.status, "pending")).orderBy(desc(leads.createdAt));
}

export async function updateLeadStatus(leadId: number, status: "approved" | "rejected" | "archived") {
  const db = await getDb();
  if (!db) return undefined;
  const existing = await getLeadById(leadId);
  if (!existing) return null;
  await db.update(leads).set({ status }).where(eq(leads.id, leadId));
  return getLeadById(leadId);
}

export async function listSources() {
  const db = await getDb();
  if (!db) return undefined;
  return db.select().from(sources).orderBy(desc(sources.createdAt));
}

export async function createSource(input: typeof sources.$inferInsert) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.insert(sources).values(input);
  return { ...input, id: Number(result[0]?.insertId ?? 0) };
}

export async function updateSource(sourceId: number, input: Partial<typeof sources.$inferInsert>) {
  const db = await getDb();
  if (!db) return undefined;
  await db.update(sources).set(input).where(eq(sources.id, sourceId));
  const rows = await db.select().from(sources).where(eq(sources.id, sourceId)).limit(1);
  return rows[0];
}

export async function listScrapeRuns() {
  const db = await getDb();
  if (!db) return undefined;
  return db.select().from(scrapeRuns).orderBy(desc(scrapeRuns.startedAt)).limit(50);
}

export async function createScrapeRun(sourceId: number, status = "started") {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.insert(scrapeRuns).values({ sourceId, status, foundCount: 0 });
  return result;
}

export async function updateScrapeRun(runId: number, input: Partial<typeof scrapeRuns.$inferInsert>) {
  const db = await getDb();
  if (!db) return undefined;
  await db.update(scrapeRuns).set(input).where(eq(scrapeRuns.id, runId));
  const rows = await db.select().from(scrapeRuns).where(eq(scrapeRuns.id, runId)).limit(1);
  return rows[0];
}

export type { InsertUserPreference };
