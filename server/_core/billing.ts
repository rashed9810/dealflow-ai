import Stripe from "stripe";
import { getSubscription, getUserByOpenId, upsertSubscription } from "../db";
import { ENV } from "./env";

export const stripe = ENV.stripeSecretKey ? new Stripe(ENV.stripeSecretKey) : null;

export function billingConfig() {
  return {
    configured: Boolean(stripe && ENV.stripePriceIdPro),
    priceId: ENV.stripePriceIdPro,
  };
}

export async function createCheckoutSession(userId: number, email: string | null, openId: string) {
  if (!stripe || !ENV.stripePriceIdPro) throw new Error("Stripe billing is not configured.");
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