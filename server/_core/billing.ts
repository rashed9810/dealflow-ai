import Stripe from "stripe";
import { createInvoice, getSubscription, getSubscriptionByCustomerId, getUserByOpenId, listInvoices, upsertBillingInformation, upsertPaymentMethod, upsertSubscription } from "../db";
import { ENV } from "./env";

export function isStripeBillingConfigured() {
  return Boolean(ENV.stripeSecretKey && ENV.stripePriceIdPro);
}

export const stripe = ENV.stripeSecretKey ? new Stripe(ENV.stripeSecretKey) : null;

export function billingConfig() {
  return {
    configured: isStripeBillingConfigured(),
    priceId: ENV.stripePriceIdPro || null,
  };
}

function requireStripeBilling() {
  if (!isStripeBillingConfigured()) {
    throw new Error("Stripe billing is not configured. Set STRIPE_SECRET_KEY and STRIPE_PRICE_ID_PRO in your environment.");
  }
}

export async function createCheckoutSession(userId: number, email: string | null, openId: string) {
  requireStripeBilling();
  if (!stripe) throw new Error("Stripe billing is not configured.");
  const subscription = await getSubscription(userId);
  let customerId = subscription?.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({ email: email || undefined, metadata: { userId: String(userId), openId } });
    customerId = customer.id;
  }
  const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
  return stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: ENV.stripePriceIdPro, quantity: 1 }],
    success_url: `${frontendUrl}/settings/billing?checkout=success`,
    cancel_url: `${frontendUrl}/settings/billing?checkout=cancelled`,
    client_reference_id: String(userId),
    metadata: { userId: String(userId), openId },
    subscription_data: { metadata: { userId: String(userId), openId } },
  });
}

export async function createPortalSession(userId: number) {
  requireStripeBilling();
  if (!stripe) throw new Error("Stripe billing is not configured.");
  const subscription = await getSubscription(userId);
  if (!subscription?.stripeCustomerId) throw new Error("No Stripe customer is attached to this account.");
  const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
  return stripe.billingPortal.sessions.create({ customer: subscription.stripeCustomerId, return_url: `${frontendUrl}/settings/billing` });
}

export async function syncStripeSubscription(subscription: Stripe.Subscription, userId?: number) {
  const metadataUserId = Number(subscription.metadata.userId);
  const resolvedUserId = userId || metadataUserId;
  if (!resolvedUserId) return;
  await upsertSubscription({
    userId: resolvedUserId,
    stripeCustomerId: typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id,
    stripeSubscriptionId: subscription.id,
    stripePriceId: subscription.items.data[0]?.price.id,
    status: subscription.status,
    plan: "pro",
    currentPeriodEnd: new Date(subscription.items.data[0]?.current_period_end ? subscription.items.data[0].current_period_end * 1000 : Date.now()),
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
  });
}

export async function resolveWebhookUserId(subscription: Stripe.Subscription) {
  const userId = Number(subscription.metadata.userId);
  if (userId) return userId;
  const openId = subscription.metadata.openId;
  if (!openId) return undefined;
  const user = await getUserByOpenId(openId);
  return user?.id;
}

export async function cancelSubscription(userId: number) {
  requireStripeBilling();
  if (!stripe) throw new Error("Stripe billing is not configured.");
  const subscription = await getSubscription(userId);
  if (!subscription?.stripeSubscriptionId) throw new Error("No active subscription found.");
  const stripeSubscription = await stripe.subscriptions.update(subscription.stripeSubscriptionId, { cancel_at_period_end: true });
  await upsertSubscription({
    userId,
    stripeCustomerId: subscription.stripeCustomerId,
    stripeSubscriptionId: stripeSubscription.id,
    stripePriceId: stripeSubscription.items.data[0]?.price.id,
    status: stripeSubscription.status,
    plan: "pro",
    currentPeriodEnd: subscription.currentPeriodEnd,
    cancelAtPeriodEnd: true,
  });
  return stripeSubscription;
}

export async function resumeSubscription(userId: number) {
  requireStripeBilling();
  if (!stripe) throw new Error("Stripe billing is not configured.");
  const subscription = await getSubscription(userId);
  if (!subscription?.stripeSubscriptionId) throw new Error("No subscription found to resume.");
  const stripeSubscription = await stripe.subscriptions.update(subscription.stripeSubscriptionId, { cancel_at_period_end: false });
  await upsertSubscription({
    userId,
    stripeCustomerId: subscription.stripeCustomerId,
    stripeSubscriptionId: stripeSubscription.id,
    stripePriceId: stripeSubscription.items.data[0]?.price.id,
    status: stripeSubscription.status,
    plan: "pro",
    currentPeriodEnd: subscription.currentPeriodEnd,
    cancelAtPeriodEnd: false,
  });
  return stripeSubscription;
}

export async function getStripePaymentMethods(customerId: string) {
  if (!stripe) return [];
  const paymentMethods = await stripe.paymentMethods.list({ customer: customerId, type: "card" });
  return paymentMethods.data.map(pm => ({
    id: pm.id,
    type: pm.type,
    last4: pm.card?.last4,
    expMonth: pm.card?.exp_month,
    expYear: pm.card?.exp_year,
    brand: pm.card?.brand,
    isDefault: false,
  }));
}

export async function getStripeInvoices(customerId: string, limit = 50) {
  if (!stripe) return [];
  const stripeInvoices = await stripe.invoices.list({ customer: customerId, limit });
  return stripeInvoices.data.map((invoice: any) => ({
    id: invoice.id,
    amount: invoice.amount_paid / 100,
    currency: invoice.currency.toUpperCase(),
    status: invoice.status === "paid" ? "paid" : invoice.status === "open" ? "pending" : invoice.status === "void" ? "failed" : invoice.status,
    description: invoice.description || "DealFlow Pro subscription",
    plan: "pro",
    provider: "stripe",
    providerInvoiceId: invoice.id,
    providerPaymentId: typeof invoice.payment_intent === "string" ? invoice.payment_intent : undefined,
    createdAt: new Date(invoice.created * 1000),
  }));
}

export async function getBillingInfoFromStripe(customerId: string) {
  if (!stripe) return undefined;
  const customer = await stripe.customers.retrieve(customerId);
  if (!customer || customer.deleted) return undefined;
  return {
    fullName: customer.name || undefined,
    email: customer.email || undefined,
    companyName: customer.address?.line1 || undefined,
    country: customer.address?.country || undefined,
    address: customer.address?.line1 || undefined,
    city: customer.address?.city || undefined,
    postalCode: customer.address?.postal_code || undefined,
  };
}

export async function syncStripeInvoice(invoice: any) {
  const customerId = typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id;
  if (!customerId) return;
  const sub = await getSubscriptionByCustomerId(customerId);
  if (!sub) return;
  await createInvoice({
    userId: sub.userId,
    subscriptionId: sub.stripeSubscriptionId ?? null,
    amount: String(invoice.amount_paid / 100),
    currency: invoice.currency.toUpperCase(),
    status: invoice.status === "paid" ? "paid" : invoice.status === "open" ? "pending" : invoice.status === "void" ? "failed" : invoice.status,
    description: invoice.description || "DealFlow Pro subscription",
    plan: "pro",
    provider: "stripe",
    providerInvoiceId: invoice.id,
    providerPaymentId: typeof invoice.payment_intent === "string" ? invoice.payment_intent : null,
  });
}

export async function handleStripeInvoiceEvent(event: Stripe.Event) {
  const invoice = event.data.object as any;
  if (event.type === "invoice.payment_failed") {
    await syncStripeInvoice(invoice);
  } else if (event.type === "invoice.paid" || event.type === "invoice.payment_succeeded") {
    await syncStripeInvoice(invoice);
  }
}