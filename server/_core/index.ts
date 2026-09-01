import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { stripe, syncStripeSubscription, resolveWebhookUserId, handleStripeInvoiceEvent } from "./billing";
import { ENV } from "./env";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  app.post("/api/billing/webhook", express.raw({ type: "application/json" }), async (req, res) => {
    if (!stripe || !ENV.stripeWebhookSecret) {
      res.status(503).json({ error: "Stripe billing is not configured." });
      return;
    }
    try {
      const event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"] as string, ENV.stripeWebhookSecret);
      if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
        const subscription = event.data.object;
        await syncStripeSubscription(subscription, await resolveWebhookUserId(subscription));
      } else if (event.type === "invoice.paid" || event.type === "invoice.payment_succeeded" || event.type === "invoice.payment_failed") {
        await handleStripeInvoiceEvent(event);
      }
      res.json({ received: true });
    } catch (error) {
      console.error("[Billing] Webhook failed", error);
      res.status(400).json({ error: "Invalid Stripe webhook." });
    }
  });
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.use((req, res, next) => {
    const requestOrigin = req.headers.origin;
    const configuredOrigin = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
    const allowedOrigin = requestOrigin?.replace(/\/$/, "") === configuredOrigin
      ? requestOrigin
      : configuredOrigin;
    res.header("Access-Control-Allow-Origin", allowedOrigin);
    res.header("Access-Control-Allow-Credentials", "true");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
    next();
  });
  app.get("/", (_req, res) => {
    res.json({ ok: true, service: "dealflow-api" });
  });
  registerStorageProxy(app);
  registerOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Backend running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
