export type BangladeshPaymentMethod = {
  id: string;
  name: string;
  type: "mobile_banking" | "card" | "bank_transfer";
  icon: string;
  description: string;
  requiresPhone: boolean;
};

export type BangladeshPaymentRequest = {
  userId: number;
  subscriptionId?: string;
  amount: number;
  currency: string;
  method: string;
  phoneNumber?: string;
  reference?: string;
};

export type BangladeshPaymentResult = {
  success: boolean;
  transactionId?: string;
  providerTransactionId?: string;
  status: "pending" | "completed" | "failed";
  message: string;
};

import { ENV } from "./env";

export const BANGLADESH_METHODS: BangladeshPaymentMethod[] = [
  {
    id: "bkash",
    name: "bKash",
    type: "mobile_banking",
    icon: "bKash",
    description: "Pay securely using your bKash mobile account.",
    requiresPhone: true,
  },
  {
    id: "nagad",
    name: "Nagad",
    type: "mobile_banking",
    icon: "Nagad",
    description: "Pay using your Nagad wallet.",
    requiresPhone: true,
  },
  {
    id: "rocket",
    name: "Rocket",
    type: "mobile_banking",
    icon: "Rocket",
    description: "Pay using your Rocket account.",
    requiresPhone: true,
  },
  {
    id: "bank_transfer",
    name: "Bank Transfer",
    type: "bank_transfer",
    icon: "Bank",
    description: "Pay via direct bank transfer. Reference required.",
    requiresPhone: false,
  },
];

export function getSupportedBangladeshMethods(): BangladeshPaymentMethod[] {
  return BANGLADESH_METHODS;
}

export function validateBangladeshPaymentRequest(input: BangladeshPaymentRequest): { valid: boolean; error?: string } {
  if (!input.userId) return { valid: false, error: "User ID is required." };
  if (!input.amount || input.amount <= 0) return { valid: false, error: "Amount must be greater than zero." };
  if (!input.method) return { valid: false, error: "Payment method is required." };
  const method = BANGLADESH_METHODS.find(m => m.id === input.method);
  if (!method) return { valid: false, error: "Unsupported payment method." };
  if (method.requiresPhone && !input.phoneNumber) {
    return { valid: false, error: "Phone number is required for this payment method." };
  }
  if (method.requiresPhone && !/^01[3-9]\d{8}$/.test(input.phoneNumber ?? "")) {
    return { valid: false, error: "Please enter a valid Bangladeshi mobile number." };
  }
  return { valid: true };
}

export async function createBangladeshPaymentSession(input: BangladeshPaymentRequest): Promise<BangladeshPaymentResult> {
  if (!ENV.bangladeshGatewayUrl || !ENV.bangladeshGatewayKey) {
    return { success: false, status: "failed", message: "Bangladesh payment gateway is not configured. Please contact support or use Stripe Checkout." };
  }
  try {
    const response = await fetch(`${ENV.bangladeshGatewayUrl.replace(/\/$/, "")}/payments`, { method: "POST", headers: { Authorization: `Bearer ${ENV.bangladeshGatewayKey}`, "Content-Type": "application/json" }, body: JSON.stringify(input) });
    const data = await response.json().catch(() => ({})) as { transactionId?: string; providerTransactionId?: string; status?: "pending" | "completed" | "failed"; message?: string };
    if (!response.ok || !data.transactionId) return { success: false, status: "failed", message: data.message || "Bangladesh payment gateway rejected the request." };
    return { success: true, transactionId: data.transactionId, providerTransactionId: data.providerTransactionId, status: data.status ?? "pending", message: data.message || "Payment session created." };
  } catch {
    return { success: false, status: "failed", message: "Bangladesh payment gateway could not be reached." };
  }
}

export async function verifyBangladeshPayment(transactionId: string): Promise<BangladeshPaymentResult> {
  if (!ENV.bangladeshGatewayUrl || !ENV.bangladeshGatewayKey) return { success: false, status: "failed", message: "Bangladesh payment gateway is not configured." };
  try {
    const response = await fetch(`${ENV.bangladeshGatewayUrl.replace(/\/$/, "")}/payments/${encodeURIComponent(transactionId)}`, { headers: { Authorization: `Bearer ${ENV.bangladeshGatewayKey}` } });
    const data = await response.json().catch(() => ({})) as { providerTransactionId?: string; status?: "pending" | "completed" | "failed"; message?: string };
    return { success: response.ok, providerTransactionId: data.providerTransactionId, status: data.status ?? "failed", message: data.message || (response.ok ? "Payment verified." : "Payment verification failed.") };
  } catch {
    return { success: false, status: "failed", message: "Bangladesh payment gateway could not be reached." };
  }
}

export function getBangladeshMethodById(methodId: string): BangladeshPaymentMethod | undefined {
  return BANGLADESH_METHODS.find(m => m.id === methodId);
}
