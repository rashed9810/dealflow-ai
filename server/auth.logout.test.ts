import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { COOKIE_NAME } from "../shared/const";
import type { TrpcContext } from "./_core/context";
import { upsertBillingInformation } from "./db";
import { isStripeBillingConfigured } from "./_core/billing";

type CookieCall = {
  name: string;
  options: Record<string, unknown>;
};

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext; clearedCookies: CookieCall[] } {
  const clearedCookies: CookieCall[] = [];

  const user: AuthenticatedUser = {
    id: 1,
    openId: "sample-user",
    email: "sample@example.com",
    name: "Sample User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: (name: string, options: Record<string, unknown>) => {
        clearedCookies.push({ name, options });
      },
    } as TrpcContext["res"],
  };

  return { ctx, clearedCookies };
}

describe("auth.logout", () => {
  it("clears the session cookie and reports success", async () => {
    const { ctx, clearedCookies } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.logout();

    expect(result).toEqual({ success: true });
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
    expect(clearedCookies[0]?.options).toMatchObject({
      maxAge: -1,
      secure: true,
      sameSite: "none",
      httpOnly: true,
      path: "/",
    });
  });
});

describe("billing persistence without a configured database", () => {
  it("returns a safe in-memory payload instead of throwing", async () => {
    const prior = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;

    try {
      const result = await upsertBillingInformation({
        userId: 42,
        fullName: "Jane Doe",
        email: "jane@example.com",
      });

      expect(result).toMatchObject({
        userId: 42,
        fullName: "Jane Doe",
        email: "jane@example.com",
      });
    } finally {
      if (prior) process.env.DATABASE_URL = prior;
    }
  });
});

describe("billing configuration guard", () => {
  it("reports Stripe as unconfigured when required env vars are missing", () => {
    const priorSecret = process.env.STRIPE_SECRET_KEY;
    const priorPrice = process.env.STRIPE_PRICE_ID_PRO;
    delete process.env.STRIPE_SECRET_KEY;
    delete process.env.STRIPE_PRICE_ID_PRO;

    try {
      expect(isStripeBillingConfigured()).toBe(false);
    } finally {
      if (priorSecret) process.env.STRIPE_SECRET_KEY = priorSecret;
      if (priorPrice) process.env.STRIPE_PRICE_ID_PRO = priorPrice;
    }
  });
});
