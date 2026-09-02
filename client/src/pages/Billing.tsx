import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  ArrowRight,
  Banknote,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  Globe,
  Hash,
  Info,
  Mail,
  MapPin,
  Pencil,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  UserRound,
  Wallet,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const PLAN_PRICE = 149;
const PLAN_CURRENCY = "USD";
const PLAN_TRIAL_DAYS = 7;

function cn(...classes: Array<string | undefined | false | null>): string {
  return classes.filter(Boolean).join(" ");
}

function formatMoney(amount: number | string, currency: string): string {
  const value = typeof amount === "string" ? Number(amount) : amount;
  const num = Number.isFinite(value) ? value : 0;
  const safeCurrency = (currency || "USD").toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: safeCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${safeCurrency} ${num.toFixed(2)}`;
  }
}

function formatDate(value: Date | string | null | undefined, options?: Intl.DateTimeFormatOptions): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, options ?? { year: "numeric", month: "short", day: "numeric" });
}

function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

type StatusKind = never; // legacy placeholder removed

function statusLabel(status: string | undefined | null): string {
  if (!status || status === "none") return "Inactive";
  const map: Record<string, string> = {
    active: "Active",
    trialing: "Trial",
    past_due: "Past due",
    incomplete: "Incomplete",
    incomplete_expired: "Expired",
    unpaid: "Unpaid",
    canceled: "Cancelled",
    cancelled: "Cancelled",
  };
  return map[status] ?? status;
}

function statusTone(status: string | undefined | null): string {
  const map: Record<string, string> = {
    active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    trialing: "bg-blue-50 text-blue-700 ring-blue-200",
    past_due: "bg-amber-50 text-amber-700 ring-amber-200",
    incomplete: "bg-amber-50 text-amber-700 ring-amber-200",
    incomplete_expired: "bg-red-50 text-red-700 ring-red-200",
    unpaid: "bg-red-50 text-red-700 ring-red-200",
    canceled: "bg-slate-100 text-slate-600 ring-slate-200",
    cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  return map[status ?? ""] ?? "bg-slate-100 text-slate-600 ring-slate-200";
}

function invoiceStatusTone(status: string | undefined | null): string {
  const s = (status ?? "").toLowerCase();
  if (s === "paid") return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (s === "pending" || s === "open") return "bg-amber-50 text-amber-700 ring-amber-200";
  if (s === "failed" || s === "void" || s === "uncollectible") return "bg-red-50 text-red-700 ring-red-200";
  if (s === "refunded") return "bg-slate-100 text-slate-600 ring-slate-200";
  return "bg-slate-100 text-slate-600 ring-slate-200";
}

function PageHeader({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-blue-600">{eyebrow}</p>
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-slate-950 sm:text-[32px]">{title}</h1>
      <p className="max-w-2xl text-[15px] leading-6 text-slate-500">{copy}</p>
    </div>
  );
}

function SectionCard({
  title,
  description,
  eyebrow,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("rounded-2xl border border-slate-200 bg-white shadow-sm", className)}>
      <header className="flex flex-col gap-4 border-b border-slate-100 p-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {eyebrow && <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-blue-600">{eyebrow}</p>}
          <h2 className="mt-1 text-[17px] font-semibold leading-snug tracking-[-0.01em] text-slate-950">{title}</h2>
          {description && <p className="mt-1 text-sm leading-5 text-slate-500">{description}</p>}
        </div>
        {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
      </header>
      <div className={cn("p-6", bodyClassName)}>{children}</div>
    </section>
  );
}

function StatusPill({ status }: { status: string | undefined | null }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset", statusTone(status))}>
      <span className={cn("h-1.5 w-1.5 rounded-full", status === "active" ? "bg-emerald-500" : status === "trialing" ? "bg-blue-500" : status === "past_due" || status === "incomplete" ? "bg-amber-500" : status === "incomplete_expired" || status === "unpaid" ? "bg-red-500" : "bg-slate-400")} />
      {statusLabel(status)}
    </span>
  );
}

function InvoiceStatusPill({ status }: { status: string | undefined | null }) {
  const s = (status ?? "").toLowerCase();
  const Icon = s === "paid" ? CheckCircle2 : s === "pending" || s === "open" ? Clock : s === "refunded" ? RefreshCw : XCircle;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset", invoiceStatusTone(status))}>
      <Icon className="h-3 w-3" />
      {s ? s.charAt(0).toUpperCase() + s.slice(1) : "—"}
    </span>
  );
}

function CardBrand({ brand }: { brand?: string | null }) {
  const b = (brand ?? "").toLowerCase();
  if (b === "visa") {
    return <div className="flex h-9 w-14 items-center justify-center rounded-md bg-[#1a1f71] text-[10px] font-bold tracking-wider text-white">VISA</div>;
  }
  if (b === "mastercard") {
    return (
      <div className="flex h-9 w-14 items-center justify-center gap-0.5 rounded-md bg-slate-950">
        <span className="h-4 w-4 rounded-full bg-red-500" />
        <span className="-ml-2 h-4 w-4 rounded-full bg-amber-400" />
      </div>
    );
  }
  if (b === "amex" || b === "american_express") {
    return <div className="flex h-9 w-14 items-center justify-center rounded-md bg-[#006fcf] text-[10px] font-bold tracking-wider text-white">AMEX</div>;
  }
  return (
    <div className="flex h-9 w-14 items-center justify-center rounded-md bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500">
      <CreditCard className="h-4 w-4" />
    </div>
  );
}

function MobileWalletBadge({ type }: { type: string }) {
  const t = type.toLowerCase();
  if (t === "bkash") {
    return <div className="flex h-9 w-14 items-center justify-center rounded-md bg-[#e2136e] text-[10px] font-bold tracking-wider text-white">bK</div>;
  }
  if (t === "nagad") {
    return <div className="flex h-9 w-14 items-center justify-center rounded-md bg-[#f26522] text-[10px] font-bold tracking-wider text-white">NG</div>;
  }
  if (t === "rocket") {
    return <div className="flex h-9 w-14 items-center justify-center rounded-md bg-[#8b1d8f] text-[10px] font-bold tracking-wider text-white">RK</div>;
  }
  if (t === "bank" || t === "bank_transfer") {
    return <div className="flex h-9 w-14 items-center justify-center rounded-md bg-slate-100 text-slate-600"><Banknote className="h-4 w-4" /></div>;
  }
  return <div className="flex h-9 w-14 items-center justify-center rounded-md bg-slate-100 text-slate-600"><CreditCard className="h-4 w-4" /></div>;
}

function SkeletonBlock({ className }: { className?: string }) {
  return <Skeleton className={cn("bg-slate-200/70", className)} />;
}

function StatTile({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 px-4 py-3.5">
      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{label}</p>
      <div className="mt-1.5 text-[15px] font-semibold leading-snug text-slate-950">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}
    </div>
  );
}

export default function Billing() {
  const { user } = useAuth();
  const utils = trpc.useUtils();

  const statusQuery = trpc.billing.status.useQuery();
  const subscriptionQuery = trpc.billing.subscription.useQuery();
  const paymentMethodsQuery = trpc.billing.paymentMethods.useQuery();
  const invoicesQuery = trpc.billing.invoices.useQuery();
  const billingInfoQuery = trpc.billing.billingInformation.useQuery();
  const bdMethodsQuery = trpc.billing.bdMethods.useQuery();
  const bdTransactionsQuery = trpc.billing.bdTransactions.useQuery();
  const exchangeRateQuery = trpc.billing.exchangeRate.useQuery();

  const checkoutMutation = trpc.billing.checkout.useMutation();
  const portalMutation = trpc.billing.portal.useMutation();
  const cancelMutation = trpc.billing.cancel.useMutation();
  const resumeMutation = trpc.billing.resume.useMutation();
  const updateBillingMutation = trpc.billing.updateBillingInformation.useMutation();
  const createBdMutation = trpc.billing.createBangladeshPayment.useMutation();

  const [showBillingDialog, setShowBillingDialog] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [bdMethod, setBdMethod] = useState("");
  const [bdPhone, setBdPhone] = useState("");
  const [bdReference, setBdReference] = useState("");

  const subscription: any = subscriptionQuery.data;
  const status: string = subscription?.status ?? statusQuery.data?.status ?? "none";
  const isActive = status === "active";
  const isTrialing = status === "trialing";
  const isPastDue = status === "past_due" || status === "incomplete" || status === "incomplete_expired" || status === "unpaid";
  const isCanceled = status === "canceled" || status === "cancelled";
  const configured = statusQuery.data?.configured ?? false;

  const paymentMethods: any[] = paymentMethodsQuery.data ?? [];
  const invoices: any[] = invoicesQuery.data ?? [];
  const billingInfo: any = billingInfoQuery.data ?? {};
  const bdMethods: any[] = bdMethodsQuery.data ?? [];
  const bdTransactions: any[] = bdTransactionsQuery.data ?? [];
  const exchangeRate: any = exchangeRateQuery.data;

  const trialRemainingDays = useMemo(() => {
    if (!isTrialing) return null;
    const end = subscription?.currentPeriodEnd ? new Date(subscription.currentPeriodEnd) : null;
    if (!end) return null;
    const diff = Math.max(0, Math.ceil((end.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
    return diff;
  }, [subscription?.currentPeriodEnd, isTrialing]);

  const bdtAmount = useMemo(() => {
    if (exchangeRate?.rate && typeof exchangeRate.rate === "number") {
      return Math.round(PLAN_PRICE * exchangeRate.rate);
    }
    return null;
  }, [exchangeRate?.rate]);

  const nextBillingDate = useMemo(() => {
    if (!subscription?.currentPeriodEnd) return null;
    return formatDate(subscription.currentPeriodEnd);
  }, [subscription?.currentPeriodEnd]);

  const trialProgressPct = trialRemainingDays != null ? Math.max(0, Math.min(100, (trialRemainingDays / PLAN_TRIAL_DAYS) * 100)) : 0;

  const handleCheckout = () => {
    if (!configured) {
      toast.error("Stripe billing is not configured. Set STRIPE_SECRET_KEY and STRIPE_PRICE_ID_PRO to enable checkout.");
      return;
    }

    checkoutMutation.mutate(undefined, {
      onSuccess: (result) => { if (result.url) window.location.href = result.url; },
      onError: (error) => toast.error(error.message || "Unable to start checkout."),
    });
  };

  const handlePortal = () => {
    if (!configured) {
      toast.error("Stripe billing is not configured. Add the billing environment variables to enable the portal.");
      return;
    }

    portalMutation.mutate(undefined, {
      onSuccess: (result) => { if (result.url) window.location.href = result.url; },
      onError: (error) => toast.error(error.message || "Unable to open billing portal."),
    });
  };

  const handleCancel = () => {
    cancelMutation.mutate(undefined, {
      onSuccess: () => { toast.success("Subscription will end at the end of your current period."); setShowCancelDialog(false); utils.billing.subscription.invalidate(); utils.billing.status.invalidate(); },
      onError: (error) => toast.error(error.message || "Unable to cancel subscription."),
    });
  };

  const handleResume = () => {
    resumeMutation.mutate(undefined, {
      onSuccess: () => { toast.success("Subscription resumed."); utils.billing.subscription.invalidate(); utils.billing.status.invalidate(); },
      onError: (error) => toast.error(error.message || "Unable to resume subscription."),
    });
  };

  const handleUpdateBilling = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const get = (k: string) => {
      const v = (fd.get(k) as string | null) ?? "";
      return v.trim() ? v.trim() : undefined;
    };
    updateBillingMutation.mutate(
      {
        fullName: get("fullName"),
        email: get("email"),
        companyName: get("companyName"),
        country: get("country"),
        address: get("address"),
        city: get("city"),
        postalCode: get("postalCode"),
        taxId: get("taxId"),
      },
      {
        onSuccess: () => { toast.success("Billing information saved."); setShowBillingDialog(false); utils.billing.billingInformation.invalidate(); },
        onError: (error) => toast.error(error.message || "Unable to save billing information."),
      }
    );
  };

  const handleCreateBdPayment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const amount = bdtAmount ?? PLAN_PRICE;
    createBdMutation.mutate(
      {
        amount,
        method: bdMethod,
        phoneNumber: bdPhone.trim() || undefined,
        reference: bdReference.trim() || undefined,
      },
      {
        onSuccess: (result) => {
          if (result.success) {
            toast.success("Payment initiated. Complete the transaction on your device.");
            setBdMethod("");
            setBdPhone("");
            setBdReference("");
            utils.billing.bdTransactions.invalidate();
            utils.billing.invoices.invalidate();
          } else {
            toast.error(result.message || "Payment initiation failed.");
          }
        },
        onError: (error) => toast.error(error.message || "Unable to initiate payment."),
      }
    );
  };

  const selectedBdMethod = bdMethods.find((m: any) => m.id === bdMethod);
  const requiresPhone = selectedBdMethod?.requiresPhone === true;

  return (
    <TooltipProvider delayDuration={150}>
      <div className="mx-auto flex max-w-6xl flex-col gap-6 pb-12">
        <PageHeader
          eyebrow="Billing"
          title="Subscription & billing"
          copy="Manage your DealFlow Pro plan, payment methods, and billing details in one place."
        />

        {isPastDue && (
          <div className="overflow-hidden rounded-2xl border border-red-200 bg-red-50/80 shadow-sm">
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:gap-5 sm:p-6">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-red-100 text-red-600">
                <TriangleAlert className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-[15px] font-semibold text-red-900">Payment failed</h3>
                <p className="mt-1 text-sm leading-5 text-red-700">Your most recent payment could not be processed. Update your payment method to keep your DealFlow Pro subscription active.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button onClick={handlePortal} disabled={portalMutation.isPending || !configured} className="rounded-full bg-red-600 px-5 text-white hover:bg-red-700">
                    {portalMutation.isPending ? "Opening…" : "Update payment method"}
                  </Button>
                  <Button onClick={() => window.location.reload()} variant="outline" className="rounded-full border-red-200 bg-white text-red-700 hover:bg-red-50">
                    <RefreshCw className="mr-2 h-4 w-4" /> Retry payment
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <SectionCard
            className="lg:col-span-2"
            eyebrow="Current plan"
            title="DealFlow Pro"
            description="Full access to the opportunity feed, AI matching, and daily digest."
            action={<StatusPill status={status} />}
          >
            <div className="flex flex-col gap-6">
              <div className="flex flex-wrap items-baseline gap-3">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[40px] font-semibold leading-none tracking-[-0.03em] text-slate-950">${PLAN_PRICE}</span>
                  <span className="text-sm font-medium text-slate-500">/ month</span>
                </div>
                {bdtAmount && (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
                    <span className="text-slate-400">≈</span>
                    <span>৳{bdtAmount.toLocaleString("en-IN")} / month</span>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button type="button" className="text-slate-400 transition-colors hover:text-slate-600" aria-label="Exchange rate info">
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs text-xs">
                        Estimated based on the current exchange rate. The amount charged by your local payment provider may differ slightly.
                      </TooltipContent>
                    </Tooltip>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <StatTile
                  label="Billing cycle"
                  value={isTrialing ? "Trial period" : isActive ? "Monthly" : "—"}
                  sub={isTrialing ? "Renews automatically after trial" : isActive ? "Renews every month" : "Subscribe to start"}
                />
                <StatTile
                  label="Next charge"
                  value={nextBillingDate ?? "—"}
                  sub={isCanceled ? "No further charges scheduled" : nextBillingDate ? "Auto-charged to your card" : "—"}
                />
                {isTrialing && trialRemainingDays != null && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 sm:col-span-2">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wider text-blue-700">Trial</p>
                        <p className="mt-1 text-[15px] font-semibold text-blue-900">{trialRemainingDays} {trialRemainingDays === 1 ? "day" : "days"} remaining</p>
                      </div>
                      <div className="text-right text-xs font-medium text-blue-700">{Math.round(trialProgressPct)}%</div>
                    </div>
                    <Progress value={trialProgressPct} className="mt-2.5 h-1.5 bg-blue-100" />
                  </div>
                )}
                {subscription?.cancelAtPeriodEnd && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 sm:col-span-2">
                    <div className="flex items-start gap-3">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <div>
                        <p className="text-sm font-semibold text-amber-900">Cancellation scheduled</p>
                        <p className="mt-0.5 text-xs text-amber-700">Your access continues until {nextBillingDate ?? "the end of the current period"}. You can resume before then.</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <Separator className="bg-slate-100" />

              <div className="flex flex-wrap items-center gap-2">
                {!isActive && !isCanceled && (
                  <Button onClick={handleCheckout} disabled={checkoutMutation.isPending || statusQuery.isLoading || !configured} className="rounded-full bg-slate-950 px-5 text-white hover:bg-blue-600">
                    {checkoutMutation.isPending ? "Opening checkout…" : "Start Pro trial"}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                )}
                {isActive && (
                  <Button onClick={handlePortal} disabled={portalMutation.isPending} className="rounded-full bg-slate-950 px-5 text-white hover:bg-slate-800">
                    {portalMutation.isPending ? "Opening…" : "Manage subscription"}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                )}
                {isCanceled && (
                  <Button onClick={handleCheckout} disabled={checkoutMutation.isPending || !configured} className="rounded-full bg-blue-600 px-5 text-white hover:bg-blue-700">
                    {checkoutMutation.isPending ? "Opening…" : "Resubscribe to Pro"}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                )}
                {isActive && !isTrialing && !isCanceled && (
                  <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" className="rounded-full border-slate-200 text-slate-700 hover:bg-slate-50">Cancel subscription</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="rounded-2xl sm:max-w-md">
                      <AlertDialogHeader>
                        <AlertDialogTitle className="text-[18px]">Cancel DealFlow Pro?</AlertDialogTitle>
                        <AlertDialogDescription className="text-sm leading-5 text-slate-500">
                          Your access will continue until the end of your current billing period ({nextBillingDate ?? "—"}). You can resume before then to keep your subscription active.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter className="gap-2 sm:gap-2">
                        <AlertDialogCancel className="rounded-full">Keep subscription</AlertDialogCancel>
                        <AlertDialogAction onClick={handleCancel} className="rounded-full bg-red-600 hover:bg-red-700">
                          {cancelMutation.isPending ? "Cancelling…" : "Cancel subscription"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
                {isCanceled && subscription?.cancelAtPeriodEnd && (
                  <Button onClick={handleResume} disabled={resumeMutation.isPending} className="rounded-full bg-blue-600 px-5 text-white hover:bg-blue-700">
                    {resumeMutation.isPending ? "Resuming…" : "Resume subscription"}
                    <RefreshCw className="ml-2 h-4 w-4" />
                  </Button>
                )}
                {!configured && (
                  <p className="text-xs text-slate-500">Stripe is not configured in this environment. Set STRIPE_SECRET_KEY and STRIPE_PRICE_ID_PRO to enable checkout.</p>
                )}
              </div>
            </div>
          </SectionCard>

          <SectionCard
            eyebrow="Plan summary"
            title="What's included"
            description="Every paid plan ships with the full feature set."
          >
            <ul className="space-y-3">
              {[
                { icon: Sparkles, text: "AI-ranked opportunity feed" },
                { icon: Globe, text: "Public-source monitoring" },
                { icon: Mail, text: "Daily email digest" },
                { icon: Settings2, text: "Tunable match preferences" },
                { icon: ShieldCheck, text: "Secure Stripe checkout" },
              ].map((item) => (
                <li key={item.text} className="flex items-start gap-3 text-sm">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-blue-50 text-blue-600">
                    <item.icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-slate-700">{item.text}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Due today</span>
                <span className="font-semibold text-slate-950">
                  {isActive || isTrialing ? `${PLAN_CURRENCY}$0.00` : `${PLAN_CURRENCY}$${PLAN_PRICE}.00`}
                </span>
              </div>
              {isTrialing && (
                <p className="mt-1 text-xs text-slate-500">You're on a free {PLAN_TRIAL_DAYS}-day trial. We'll only charge after the trial ends.</p>
              )}
            </div>
          </SectionCard>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SectionCard
            eyebrow="Payment method"
            title="Saved payment methods"
            description="Manage the cards and accounts used to pay for DealFlow Pro."
            action={
              <Button onClick={handlePortal} disabled={portalMutation.isPending || !configured} variant="outline" className="rounded-full border-slate-200 text-slate-700 hover:bg-slate-50">
                {portalMutation.isPending ? "Opening…" : "Manage in Stripe"}
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            }
          >
            {paymentMethodsQuery.isLoading ? (
              <div className="space-y-3">
                <SkeletonBlock className="h-16 w-full rounded-xl" />
                <SkeletonBlock className="h-16 w-full rounded-xl" />
              </div>
            ) : paymentMethods.length === 0 ? (
              <EmptyState
                icon={<Wallet className="h-6 w-6" />}
                title="No payment method on file"
                description="Add a card during checkout to start your Pro subscription. Your card details are stored securely by Stripe — never on our servers."
                action={
                  <Button onClick={handlePortal} disabled={portalMutation.isPending || !configured} className="rounded-full bg-slate-950 px-4 text-white hover:bg-slate-800">
                    Add payment method
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {paymentMethods.map((pm: any, idx: number) => (
                  <li key={pm.id ?? idx} className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0">
                    {pm.type === "card" ? <CardBrand brand={pm.brand} /> : <MobileWalletBadge type={pm.type} />}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-950">
                          {pm.type === "card"
                            ? `${pm.brand ? pm.brand.charAt(0).toUpperCase() + pm.brand.slice(1) : "Card"} ${pm.last4 ? `•••• ${pm.last4}` : ""}`
                            : pm.type
                              ? pm.type.charAt(0).toUpperCase() + pm.type.slice(1)
                              : "Payment method"}
                        </p>
                        {pm.isDefault && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {pm.provider === "stripe" ? "Stripe" : pm.provider}
                        {pm.expMonth && pm.expYear ? ` · Expires ${String(pm.expMonth).padStart(2, "0")}/${pm.expYear}` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard
            eyebrow="Pay from Bangladesh"
            title="Local payment methods"
            description="Pay with bKash, Nagad, Rocket, or bank transfer. Powered by a local gateway once configured."
            action={
              bdtAmount ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  ৳{bdtAmount.toLocaleString("en-IN")}
                </span>
              ) : exchangeRateQuery.isLoading ? (
                <SkeletonBlock className="h-6 w-20 rounded-full" />
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500 ring-1 ring-inset ring-slate-200">
                  Rate unavailable
                </span>
              )
            }
          >
            <form onSubmit={handleCreateBdPayment} className="space-y-4">
              <div>
                <Label htmlFor="bd-method" className="text-sm font-medium text-slate-700">Payment method</Label>
                <div className="mt-2">
                  <Select value={bdMethod} onValueChange={setBdMethod}>
                    <SelectTrigger id="bd-method" className="h-11 rounded-xl">
                      <SelectValue placeholder="Choose a method" />
                    </SelectTrigger>
                    <SelectContent>
                      {bdMethods.length === 0 ? (
                        <div className="px-2 py-3 text-sm text-slate-500">Loading…</div>
                      ) : (
                        bdMethods.map((m: any) => (
                          <SelectItem key={m.id} value={m.id} className="py-2.5">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-medium">{m.name}</span>
                              <span className="text-xs text-slate-500">{m.description}</span>
                            </div>
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                {selectedBdMethod && (
                  <p className="mt-2 text-xs text-slate-500">{selectedBdMethod.description}</p>
                )}
              </div>

              {requiresPhone && (
                <div>
                  <Label htmlFor="bd-phone" className="text-sm font-medium text-slate-700">Mobile number</Label>
                  <Input
                    id="bd-phone"
                    type="tel"
                    inputMode="numeric"
                    placeholder="01XXXXXXXXX"
                    value={bdPhone}
                    onChange={(e) => setBdPhone(e.target.value)}
                    className="mt-2 h-11 rounded-xl"
                    required
                  />
                  <p className="mt-1.5 text-xs text-slate-500">Enter your Bangladeshi mobile number. We never store this on our servers.</p>
                </div>
              )}

              <div>
                <Label htmlFor="bd-reference" className="text-sm font-medium text-slate-700">
                  Reference <span className="text-slate-400">(optional)</span>
                </Label>
                <Input
                  id="bd-reference"
                  placeholder="e.g. transaction note"
                  value={bdReference}
                  onChange={(e) => setBdReference(e.target.value)}
                  className="mt-2 h-11 rounded-xl"
                />
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                <div className="flex items-start gap-3">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div className="text-xs leading-5 text-amber-800">
                    <p className="font-semibold text-amber-900">Gateway not yet connected</p>
                    <p className="mt-0.5">Local Bangladesh payments are wired to a pluggable gateway. The amount above is an estimate; the final charge comes from the payment provider.</p>
                  </div>
                </div>
              </div>

              <Button type="submit" disabled={createBdMutation.isPending || !bdMethod} className="h-11 w-full rounded-full bg-blue-600 text-white hover:bg-blue-700">
                {createBdMutation.isPending ? (
                  "Processing…"
                ) : (
                  <span className="inline-flex items-center gap-2">
                    {bdtAmount ? (
                      <span>Pay ৳{bdtAmount.toLocaleString("en-IN")} with {selectedBdMethod?.name ?? "selected method"}</span>
                    ) : (
                      <span>Continue with {selectedBdMethod?.name ?? "selected method"}</span>
                    )}
                    <ChevronRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </form>

            {bdTransactions.length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Recent transactions</p>
                <ul className="mt-3 space-y-2">
                  {bdTransactions.slice(0, 5).map((tx: any) => (
                    <li key={tx.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/50 px-3.5 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium capitalize text-slate-900">{tx.method} · {formatMoney(Number(tx.amount), tx.currency || "BDT")}</p>
                        <p className="text-xs text-slate-500">{formatDateTime(tx.createdAt)}</p>
                      </div>
                      <InvoiceStatusPill status={tx.status} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </SectionCard>
        </div>

        <SectionCard
          eyebrow="Billing history"
          title="Invoices & receipts"
          description="All your past charges, in one place. Open any invoice in your provider's dashboard."
          action={
            invoices.length > 0 ? (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                {invoices.length} {invoices.length === 1 ? "invoice" : "invoices"}
              </span>
            ) : null
          }
          bodyClassName="p-0"
        >
          {invoicesQuery.isLoading ? (
            <div className="space-y-2 p-6">
              <SkeletonBlock className="h-12 w-full rounded-xl" />
              <SkeletonBlock className="h-12 w-full rounded-xl" />
              <SkeletonBlock className="h-12 w-full rounded-xl" />
            </div>
          ) : invoices.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="No invoices yet"
              description="Once your first payment is processed, invoices will appear here for download."
              className="m-6"
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="h-11 px-6 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Date</TableHead>
                    <TableHead className="h-11 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Description</TableHead>
                    <TableHead className="h-11 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Plan</TableHead>
                    <TableHead className="h-11 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">Amount</TableHead>
                    <TableHead className="h-11 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Status</TableHead>
                    <TableHead className="h-11 w-16 px-6 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">Receipt</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((inv: any) => (
                    <TableRow key={inv.id} className="hover:bg-slate-50/60">
                      <TableCell className="whitespace-nowrap px-6 py-3.5 text-sm text-slate-700">
                        {formatDate(inv.createdAt)}
                      </TableCell>
                      <TableCell className="max-w-[280px] truncate py-3.5 text-sm font-medium text-slate-900">
                        {inv.description || "DealFlow Pro subscription"}
                      </TableCell>
                      <TableCell className="py-3.5">
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700">
                          {inv.plan || "Pro"}
                        </span>
                      </TableCell>
                      <TableCell className="py-3.5 text-right text-sm font-semibold tabular-nums text-slate-950">
                        {formatMoney(Number(inv.amount ?? 0), inv.currency || "USD")}
                      </TableCell>
                      <TableCell className="py-3.5">
                        <InvoiceStatusPill status={inv.status} />
                      </TableCell>
                      <TableCell className="px-6 py-3.5 text-right">
                        {inv.providerInvoiceId ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <a
                                href={`https://dashboard.stripe.com/invoices/${inv.providerInvoiceId}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                                aria-label="Open invoice in Stripe"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            </TooltipTrigger>
                            <TooltipContent>Open in Stripe</TooltipContent>
                          </Tooltip>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </SectionCard>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <SectionCard
            className="lg:col-span-2"
            eyebrow="Billing information"
            title="Billing details"
            description="We use this information on invoices and tax documents."
            action={
              <Dialog open={showBillingDialog} onOpenChange={setShowBillingDialog}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="h-9 rounded-full border-slate-200 px-4 text-slate-700 hover:bg-slate-50">
                    <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-xl rounded-2xl p-0">
                  <DialogHeader className="border-b border-slate-100 px-6 py-5">
                    <DialogTitle className="text-[18px]">Edit billing information</DialogTitle>
                    <DialogDescription className="text-sm">
                      Update your billing address and tax ID. Saved details are used on future invoices.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleUpdateBilling} className="space-y-4 px-6 py-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="fullName" className="text-sm font-medium text-slate-700">Full name</Label>
                        <Input id="fullName" name="fullName" defaultValue={String(billingInfo?.fullName ?? "")} className="mt-1.5 h-10 rounded-lg" />
                      </div>
                      <div>
                        <Label htmlFor="email" className="text-sm font-medium text-slate-700">Email</Label>
                        <Input id="email" name="email" type="email" defaultValue={String(billingInfo?.email ?? user?.email ?? "")} className="mt-1.5 h-10 rounded-lg" />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="companyName" className="text-sm font-medium text-slate-700">Company name</Label>
                      <Input id="companyName" name="companyName" defaultValue={String(billingInfo?.companyName ?? "")} className="mt-1.5 h-10 rounded-lg" />
                    </div>
                    <div>
                      <Label htmlFor="country" className="text-sm font-medium text-slate-700">Country</Label>
                      <Input id="country" name="country" defaultValue={String(billingInfo?.country ?? "")} className="mt-1.5 h-10 rounded-lg" />
                    </div>
                    <div>
                      <Label htmlFor="address" className="text-sm font-medium text-slate-700">Address</Label>
                      <Textarea id="address" name="address" defaultValue={String(billingInfo?.address ?? "")} rows={2} className="mt-1.5 rounded-lg" />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="city" className="text-sm font-medium text-slate-700">City</Label>
                        <Input id="city" name="city" defaultValue={String(billingInfo?.city ?? "")} className="mt-1.5 h-10 rounded-lg" />
                      </div>
                      <div>
                        <Label htmlFor="postalCode" className="text-sm font-medium text-slate-700">Postal code</Label>
                        <Input id="postalCode" name="postalCode" defaultValue={String(billingInfo?.postalCode ?? "")} className="mt-1.5 h-10 rounded-lg" />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="taxId" className="text-sm font-medium text-slate-700">Tax ID / TIN</Label>
                      <Input id="taxId" name="taxId" defaultValue={String(billingInfo?.taxId ?? "")} placeholder="Optional for Bangladesh users" className="mt-1.5 h-10 rounded-lg" />
                      <p className="mt-1.5 text-xs text-slate-500">Required for some jurisdictions. Bangladesh users can leave blank.</p>
                    </div>
                    <DialogFooter className="-mx-6 mt-2 border-t border-slate-100 bg-slate-50/50 px-6 py-4">
                      <Button type="button" variant="outline" onClick={() => setShowBillingDialog(false)} className="rounded-full">Cancel</Button>
                      <Button type="submit" disabled={updateBillingMutation.isPending} className="rounded-full bg-slate-950 text-white hover:bg-slate-800">
                        {updateBillingMutation.isPending ? "Saving…" : "Save changes"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            }
          >
            {billingInfoQuery.isLoading ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonBlock key={i} className="h-16 w-full rounded-xl" />
                ))}
              </div>
            ) : (
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {([
                  { label: "Full name", value: billingInfo?.fullName, icon: UserRound },
                  { label: "Email", value: billingInfo?.email ?? user?.email, icon: Mail },
                  { label: "Company", value: billingInfo?.companyName, icon: Building2 },
                  { label: "Country", value: billingInfo?.country, icon: Globe },
                  { label: "Address", value: billingInfo?.address, icon: MapPin },
                  { label: "City", value: billingInfo?.city, icon: MapPin },
                  { label: "Postal code", value: billingInfo?.postalCode, icon: Hash },
                  { label: "Tax ID / TIN", value: billingInfo?.taxId, icon: Hash },
                ] as Array<{ label: string; value: string | null | undefined; icon: any }>).map((item) => (
                  <div key={item.label} className="rounded-xl border border-slate-200/80 bg-slate-50/40 px-4 py-3">
                    <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      <item.icon className="h-3 w-3" />
                      {item.label}
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-slate-900">{item.value || <span className="text-slate-400">—</span>}</dd>
                  </div>
                ))}
              </dl>
            )}
          </SectionCard>

          <SectionCard
            eyebrow="Security"
            title="How we keep billing secure"
            description="Built on industry-standard security practices."
          >
            <ul className="space-y-4">
              {[
                { icon: ShieldCheck, title: "No card storage", desc: "Card numbers, CVV, and sensitive credentials are stored only by Stripe. Never on our servers." },
                { icon: RefreshCw, title: "Verified by Stripe", desc: "All payment and subscription state is verified server-side via signed webhooks." },
                { icon: Hash, title: "Signed & encrypted", desc: "Billing endpoints are authenticated, and all traffic uses TLS end-to-end." },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600">
                    <item.icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-0.5 text-xs leading-5 text-slate-500">{item.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>
    </TooltipProvider>
  );
}

function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/30 px-6 py-10 text-center", className)}>
      <div className="grid h-12 w-12 place-items-center rounded-full bg-white text-slate-400 ring-1 ring-slate-200">{icon}</div>
      <h3 className="mt-4 text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}



