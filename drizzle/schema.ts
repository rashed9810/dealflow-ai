import { boolean, datetime, decimal, int, json, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const subscriptions = mysqlTable("subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  stripeCustomerId: varchar("stripeCustomerId", { length: 128 }).unique(),
  stripeSubscriptionId: varchar("stripeSubscriptionId", { length: 128 }).unique(),
  stripePriceId: varchar("stripePriceId", { length: 128 }),
  status: varchar("status", { length: 32 }).notNull(),
  plan: varchar("plan", { length: 64 }).default("pro").notNull(),
  currentPeriodEnd: datetime("currentPeriodEnd"),
  cancelAtPeriodEnd: boolean("cancelAtPeriodEnd").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const billingInformation = mysqlTable("billingInformation", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  fullName: text("fullName"),
  email: varchar("email", { length: 320 }),
  companyName: text("companyName"),
  country: varchar("country", { length: 128 }),
  address: text("address"),
  city: varchar("city", { length: 128 }),
  postalCode: varchar("postalCode", { length: 32 }),
  taxId: varchar("taxId", { length: 128 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const invoices = mysqlTable("invoices", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  subscriptionId: varchar("subscriptionId", { length: 128 }),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 8 }).default("USD").notNull(),
  status: varchar("status", { length: 32 }).notNull(),
  description: text("description"),
  plan: varchar("plan", { length: 64 }).default("pro"),
  provider: varchar("provider", { length: 64 }).notNull(),
  providerInvoiceId: varchar("providerInvoiceId", { length: 255 }),
  providerPaymentId: varchar("providerPaymentId", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const paymentMethods = mysqlTable("paymentMethods", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  provider: varchar("provider", { length: 64 }).notNull(),
  providerPaymentMethodId: varchar("providerPaymentMethodId", { length: 255 }),
  type: varchar("type", { length: 64 }).notNull(),
  last4: varchar("last4", { length: 4 }),
  expMonth: int("expMonth"),
  expYear: int("expYear"),
  brand: varchar("brand", { length: 64 }),
  isDefault: boolean("isDefault").default(false).notNull(),
  phoneNumber: varchar("phoneNumber", { length: 32 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const bangladeshTransactions = mysqlTable("bangladeshTransactions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  subscriptionId: varchar("subscriptionId", { length: 128 }),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 8 }).default("BDT").notNull(),
  method: varchar("method", { length: 64 }).notNull(),
  providerTransactionId: varchar("providerTransactionId", { length: 255 }),
  status: varchar("status", { length: 32 }).notNull(),
  phoneNumber: varchar("phoneNumber", { length: 32 }),
  reference: varchar("reference", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const userPreferences = mysqlTable("userPreferences", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  niche: varchar("niche", { length: 255 }).notNull(),
  keywords: json("keywords").notNull(),
  locations: json("locations").notNull(),
  minBudget: decimal("minBudget", { precision: 12, scale: 2 }),
  maxBudget: decimal("maxBudget", { precision: 12, scale: 2 }),
  emailFrequency: varchar("emailFrequency", { length: 32 }).default("daily").notNull(),
  timezone: varchar("timezone", { length: 64 }).default("UTC").notNull(),
  notifyEnabled: boolean("notifyEnabled").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const sources = mysqlTable("sources", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  url: varchar("url", { length: 1024 }).notNull(),
  sourceType: varchar("sourceType", { length: 64 }).notNull(),
  active: boolean("active").default(true).notNull(),
  config: json("config"),
  lastScrapedAt: datetime("lastScrapedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const leads = mysqlTable("leads", {
  id: int("id").autoincrement().primaryKey(),
  sourceId: int("sourceId"),
  externalId: varchar("externalId", { length: 255 }),
  fingerprint: varchar("fingerprint", { length: 512 }).notNull().unique(),
  title: varchar("title", { length: 512 }).notNull(),
  organization: varchar("organization", { length: 255 }).notNull(),
  location: varchar("location", { length: 255 }),
  sourceUrl: varchar("sourceUrl", { length: 1024 }).notNull(),
  budgetText: varchar("budgetText", { length: 255 }),
  budgetMin: decimal("budgetMin", { precision: 12, scale: 2 }),
  budgetMax: decimal("budgetMax", { precision: 12, scale: 2 }),
  currency: varchar("currency", { length: 8 }).default("USD"),
  deadline: datetime("deadline"),
  summary: text("summary"),
  requirements: json("requirements"),
  matchTopics: json("matchTopics"),
  rawExcerpt: text("rawExcerpt"),
  status: mysqlEnum("status", ["pending", "approved", "rejected", "archived"]).default("pending").notNull(),
  confidence: decimal("confidence", { precision: 4, scale: 3 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const userLeadStates = mysqlTable("userLeadStates", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  leadId: int("leadId").notNull(),
  seen: boolean("seen").default(false).notNull(),
  saved: boolean("saved").default(false).notNull(),
  dismissed: boolean("dismissed").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const emailEvents = mysqlTable("emailEvents", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  leadId: int("leadId").notNull(),
  type: varchar("type", { length: 64 }).notNull(),
  sentAt: timestamp("sentAt").defaultNow().notNull(),
});

export const scrapeRuns = mysqlTable("scrapeRuns", {
  id: int("id").autoincrement().primaryKey(),
  sourceId: int("sourceId").notNull(),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  finishedAt: datetime("finishedAt"),
  status: varchar("status", { length: 32 }).notNull(),
  foundCount: int("foundCount").default(0).notNull(),
  errorMessage: text("errorMessage"),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Lead = typeof leads.$inferSelect;
export type UserPreference = typeof userPreferences.$inferSelect;
export type InsertUserPreference = typeof userPreferences.$inferInsert;
export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = typeof subscriptions.$inferInsert;
export type BillingInformation = typeof billingInformation.$inferSelect;
export type InsertBillingInformation = typeof billingInformation.$inferInsert;
export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = typeof invoices.$inferInsert;
export type PaymentMethod = typeof paymentMethods.$inferSelect;
export type InsertPaymentMethod = typeof paymentMethods.$inferInsert;
export type BangladeshTransaction = typeof bangladeshTransactions.$inferSelect;
export type InsertBangladeshTransaction = typeof bangladeshTransactions.$inferInsert;
