import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight, Banknote, CalendarDays, CheckCircle2, CircleDollarSign, Clock, CreditCard, ExternalLink, FileText, Globe, Mail, MapPin, Phone, Plus, RefreshCw, Shield, Trash2, XCircle, Building2, Hash, AlertTriangle, UserRound } from "lucide-react";
import { useMemo, useState, useEffect } from "react";
import { toast } from "sonner";

const PLAN_PRICE = 149;
const PLAN_CURRENCY = "USD";

function PageIntro({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return (
    <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-600">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em]">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{copy}</p>
      </div>
    </div>
  );
}

function SectionHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-600">{eyebrow}</p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      {action}
    </div>
  );
}

function StatusBadge({ status }: { status?: string }) {
  if (!status) return <Badge variant="secondary">Not subscribed</Badge>;
  const map: Record<string, string> = {
    active: "bg-emerald-50 text-emerald-700 hover:bg-emerald-50",
    trialing: "bg-blue-50 text-blue-700 hover:bg-blue-50",
    past_due: "bg-amber-50 text-amber-700 hover:bg-amber-50",
    canceled: "bg-slate-100 text-slate-600 hover:bg-slate-100",
    cancelled: "bg-slate-100 text-slate-600 hover:bg-slate-100",
    incomplete: "bg-red-50 text-red-700 hover:bg-red-50",
    incomplete_expired: "bg-red-50 text-red-700 hover:bg-red-50",
    unpaid: "bg-red-50 text-red-700 hover:bg-red-50",
  };
  return <Badge className={map[status] ?? "bg-slate-100 text-slate-600 hover:bg-slate-100"}>{status}</Badge>;
}

function PaymentMethodIcon({ type, brand }: { type?: string; brand?: string }) {
  if (brand === "visa") return <div className="flex h-8 w-12 items-center justify-center rounded-md bg-blue-50 text-xs font-bold text-blue-700">VISA</div>;
  if (brand === "mastercard") return <div className="flex h-8 w-12 items-center justify-center rounded-md bg-red-50 text-xs font-bold text-red-700">MC</div>;
  if (type === "bkash") return <div className="flex h-8 w-12 items-center justify-center rounded-md bg-pink-50 text-xs font-bold text-pink-700">bK</div>;
  if (type === "nagad") return <div className="flex h-8 w-12 items-center justify-center rounded-md bg-orange-50 text-xs font-bold text-orange-700">NG</div>;
  if (type === "rocket") return <div className="flex h-8 w-12 items-center justify-center rounded-md bg-purple-50 text-xs font-bold text-purple-700">RK</div>;
  return <CreditCard className="h-5 w-5 text-slate-400" />;
}

function InvoiceStatusBadge({ status }: { status?: string }) {
  if (!status) return null;
  const s = status.toLowerCase();
  if (s === "paid") return <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50"><CheckCircle2 className="mr-1 h-3 w-3" /> Paid</Badge>;
  if (s === "pending") return <Badge className="bg-amber-50 text-amber-700 hover:bg-amber-50"><Clock className="mr-1 h-3 w-3" /> Pending</Badge>;
  if (s === "failed") return <Badge className="bg-red-50 text-red-700 hover:bg-red-50"><XCircle className="mr-1 h-3 w-3" /> Failed</Badge>;
  if (s === "refunded") return <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-100"><RefreshCw className="mr-1 h-3 w-3" /> Refunded</Badge>;
  return <Badge variant="secondary">{status}</Badge>;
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

  const subscription = subscriptionQuery.data;
  const status = subscription?.status ?? statusQuery.data?.status ?? "none";
  const isActive = status === "active" || status === "trialing";
  const isPastDue = status === "past_due" || status === "incomplete" || status === "incomplete_expired" || status === "unpaid";
  const isCanceled = status === "canceled" || status === "cancelled";
  const isTrialing = status === "trialing";
  const configured = statusQuery.data?.configured ?? false;

  const paymentMethods = paymentMethodsQuery.data ?? [];
  const invoices = invoicesQuery.data ?? [];
  const billingInfo: any = billingInfoQuery.data ?? {};
  const bdMethods = bdMethodsQuery.data ?? [];
  const bdTransactions = bdTransactionsQuery.data ?? [];
  const exchangeRate = exchangeRateQuery.data;

  const trialRemainingDays = useMemo(() => {
    if (!subscription?.currentPeriodEnd || !isTrialing) return null;
    const end = new Date(subscription.currentPeriodEnd);
    const now = new Date();
    const diff = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
    return diff;
  }, [subscription?.currentPeriodEnd, isTrialing]);

  const bdtApprox = useMemo(() => {
    if (!exchangeRate?.rate) return null;
    return PLAN_PRICE * exchangeRate.rate;
  }, [exchangeRate?.rate]);

  const nextBillingDate = useMemo(() => {
    if (!subscription?.currentPeriodEnd) return null;
    return new Date(subscription.currentPeriodEnd).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  }, [subscription?.currentPeriodEnd]);

  const handleCheckout = () => {
    checkoutMutation.mutate(undefined, {
      onSuccess: (result) => { if (result.url) window.location.href = result.url; },
      onError: (error) => toast.error(error.message),
    });
  };

  const handlePortal = () => {
    portalMutation.mutate(undefined, {
      onSuccess: (result) => { if (result.url) window.location.href = result.url; },
      onError: (error) => toast.error(error.message),
    });
  };

  const handleCancel = () => {
    cancelMutation.mutate(undefined, {
      onSuccess: () => { toast.success("Subscription will cancel at the end of the billing period."); setShowCancelDialog(false); utils.billing.subscription.invalidate(); },
      onError: (error) => toast.error(error.message),
    });
  };

  const handleResume = () => {
    resumeMutation.mutate(undefined, {
      onSuccess: () => { toast.success("Subscription resumed."); setShowCancelDialog(false); utils.billing.subscription.invalidate(); },
      onError: (error) => toast.error(error.message),
    });
  };

  const handleUpdateBilling = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const get = (k: string) => (fd.get(k) as string | null) || undefined;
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
        onSuccess: () => { toast.success("Billing information updated."); setShowBillingDialog(false); utils.billing.billingInformation.invalidate(); },
        onError: (error) => toast.error(error.message),
      }
    );
  };

  const handleCreateBdPayment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    createBdMutation.mutate(
      {
        amount: PLAN_PRICE,
        method: bdMethod,
        phoneNumber: bdPhone || undefined,
        reference: bdReference || undefined,
      },
      {
        onSuccess: (result) => {
          if (result.success) {
            toast.success("Payment initiated. Please complete the payment on your device.");
            setBdMethod("");
            setBdPhone("");
            setBdReference("");
            utils.billing.bdTransactions.invalidate();
            utils.billing.invoices.invalidate();
          } else {
            toast.error(result.message || "Payment initiation failed.");
          }
        },
        onError: (error) => toast.error(error.message),
      }
    );
  };

  return (
    <>
      <PageIntro eyebrow="Billing" title="Billing & subscription." copy="Manage your DealFlow Pro subscription, payment methods, and billing details." />
      {isPastDue && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div className="flex-1">
              <h3 className="font-semibold text-red-900">Payment failed</h3>
              <p className="mt-1 text-sm leading-6 text-red-700">Your latest payment could not be processed. Please update your payment method to keep your DealFlow Pro subscription active.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button onClick={handlePortal} disabled={portalMutation.isPending} className="rounded-full bg-red-600 hover:bg-red-700">{portalMutation.isPending ? "Opening…" : "Update payment method"}</Button>
                <Button onClick={() => window.location.reload()} variant="outline" className="rounded-full"><RefreshCw className="mr-2 h-4 w-4" /> Retry payment</Button>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-base font-semibold text-blue-600">DealFlow Pro</CardTitle>
                <p className="mt-2 text-3xl font-semibold tracking-tight">
                  {PLAN_CURRENCY}${PLAN_PRICE} <span className="text-sm font-normal text-slate-500">/ month</span>
                </p>
              </div>
              <StatusBadge status={status} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">Plan</p>
                <p className="mt-1 text-sm font-medium">DealFlow Pro</p>
              </div>
              {nextBillingDate && (
                <div>
                  <p className="text-xs text-slate-500">Next billing date</p>
                  <p className="mt-1 text-sm font-medium">{nextBillingDate}</p>
                </div>
              )}
              {trialRemainingDays !== null && (
                <div>
                  <p className="text-xs text-slate-500">Trial remaining</p>
                  <div className="mt-1 flex items-center gap-2">
                    <Progress value={Math.max(0, Math.min(100, (trialRemainingDays / 7) * 100))} className="h-1.5 w-24" />
                    <span className="text-sm font-medium">{trialRemainingDays} days</span>
                  </div>
                </div>
              )}
              {bdtApprox && (
                <div>
                  <p className="text-xs text-slate-500">Approximate BDT equivalent</p>
                  <p className="mt-1 text-sm font-medium">৳{bdtApprox.toLocaleString("en-BD", { maximumFractionDigits: 0 })} / month</p>
                  <p className="mt-0.5 text-xs text-slate-400">Estimated based on current exchange rate</p>
                </div>
              )}
            </div>
          </CardContent>
          <CardFooter className="flex flex-wrap gap-2 border-t border-slate-100">
            {!isActive && !isCanceled && (
              <Button onClick={handleCheckout} disabled={checkoutMutation.isPending || statusQuery.isLoading || !configured} className="rounded-full bg-blue-600">
                {checkoutMutation.isPending ? "Opening…" : "Start Pro trial"} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            )}
            {isActive && (
              <Button onClick={handlePortal} disabled={portalMutation.isPending} className="rounded-full bg-slate-950">
                {portalMutation.isPending ? "Opening…" : "Manage billing"} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            )}
            {isCanceled && (
              <Button onClick={handleCheckout} disabled={checkoutMutation.isPending || !configured} className="rounded-full bg-blue-600">
                {checkoutMutation.isPending ? "Opening…" : "Resubscribe"} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            )}
            {isActive && !isTrialing && (
              <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="rounded-full">Cancel subscription</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cancel subscription?</AlertDialogTitle>
                    <AlertDialogDescription>Your DealFlow Pro access will continue until the end of your current billing period. You can resume before then.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep subscription</AlertDialogCancel>
                    <AlertDialogAction onClick={handleCancel} className="bg-red-600 hover:bg-red-700">Cancel subscription</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            {isCanceled && subscription?.cancelAtPeriodEnd && (
              <Button onClick={handleResume} disabled={resumeMutation.isPending} className="rounded-full bg-blue-600">
                {resumeMutation.isPending ? "Resuming…" : "Resume subscription"} <RefreshCw className="ml-2 h-4 w-4" />
              </Button>
            )}
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <SectionHeader eyebrow="Payment method" title="Payment method" description="Manage how you pay for your subscription." />
          </CardHeader>
          <CardContent>
            {paymentMethodsQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-10 w-32" />
              </div>
            ) : paymentMethods.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <CreditCard className="h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm text-slate-500">No payment methods on file.</p>
                <p className="text-xs text-slate-400">Complete checkout to add a payment method.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {paymentMethods.map((pm) => (
                  <div key={pm.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3">
                    <div className="flex items-center gap-3">
                      <PaymentMethodIcon type={pm.type ?? undefined} brand={pm.brand ?? undefined} />
                      <div>
                        <p className="text-sm font-medium capitalize">{pm.brand || pm.type || "Card"} {pm.last4 ? `••${pm.last4}` : ""}</p>
                        <p className="text-xs text-slate-500">{pm.provider} {pm.expMonth && pm.expYear ? `· Expires ${pm.expMonth}/${pm.expYear}` : ""}</p>
                      </div>
                    </div>
                    {pm.isDefault && <Badge variant="secondary" className="text-xs">Default</Badge>}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
          <CardFooter className="border-t border-slate-100">
            <Button onClick={handlePortal} disabled={portalMutation.isPending} variant="outline" className="rounded-full">
              {portalMutation.isPending ? "Opening…" : "Update payment method"} <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <SectionHeader eyebrow="Pay from Bangladesh" title="Pay from Bangladesh" description="Pay locally using supported Bangladeshi payment methods." action={exchangeRateQuery.isLoading ? <Skeleton className="h-8 w-32" /> : bdtApprox ? <Badge variant="secondary">৳{bdtApprox.toLocaleString("en-BD", { maximumFractionDigits: 0 })}</Badge> : <Badge variant="secondary">Rate unavailable</Badge>} />
          </CardHeader>
          <CardContent>
            {!configured && (
              <div className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-700">Stripe is not configured. International checkout is unavailable.</div>
            )}
            <form onSubmit={handleCreateBdPayment} className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Payment method</Label>
                <Select value={bdMethod} onValueChange={setBdMethod} required>
                  <SelectTrigger className="mt-2">
                    <SelectValue placeholder="Select a method" />
                  </SelectTrigger>
                  <SelectContent>
                    {bdMethods.map((m) => (
                      <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {bdMethod && (
                  <p className="mt-1 text-xs text-slate-500">{bdMethods.find(m => m.id === bdMethod)?.description}</p>
                )}
              </div>
              {bdMethod && bdMethods.find(m => m.id === bdMethod)?.requiresPhone && (
                <div>
                  <Label className="text-sm font-medium">Mobile number</Label>
                  <Input className="mt-2" placeholder="01XXXXXXXXX" value={bdPhone} onChange={(e) => setBdPhone(e.target.value)} required />
                  <p className="mt-1 text-xs text-slate-400">Enter your Bangladeshi mobile number.</p>
                </div>
              )}
              <div>
                <Label className="text-sm font-medium">Reference (optional)</Label>
                <Input className="mt-2" placeholder="Transaction reference" value={bdReference} onChange={(e) => setBdReference(e.target.value)} />
              </div>
                  <Button type="submit" disabled={createBdMutation.isPending || !bdMethod} className="w-full rounded-full bg-blue-600">
                    {createBdMutation.isPending ? "Processing…" : `Pay ৳${bdtApprox ? bdtApprox.toLocaleString("en-BD", { maximumFractionDigits: 0 }) : "XX,XXX"} with ${bdMethods.find(m => m.id === bdMethod)?.name ?? "selected method"}`}
                  </Button>
                  <p className="text-xs text-slate-400">Bangladesh payment gateway is not yet configured. This action will return an error until a gateway is connected.</p>
                </form>
                {bdTransactions.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-sm font-medium">Recent Bangladesh transactions</h4>
                    <div className="mt-3 space-y-2">
                      {bdTransactions.slice(0, 5).map((tx: any) => (
                    <div key={tx.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3 text-sm">
                      <div>
                        <p className="font-medium capitalize">{tx.method} · {tx.currency} {tx.amount.toLocaleString()}</p>
                        <p className="text-xs text-slate-500">{new Date(tx.createdAt).toLocaleString()}</p>
                      </div>
                      <InvoiceStatusBadge status={tx.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <SectionHeader eyebrow="Billing history" title="Billing history" description="View your invoices and payment receipts." />
          </CardHeader>
          <CardContent>
            {invoicesQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : invoices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <FileText className="h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm text-slate-500">No invoices yet.</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Invoice</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((inv: any) => (
                    <TableRow key={inv.id}>
                      <TableCell className="whitespace-nowrap">{new Date(inv.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="max-w-xs truncate">{inv.description || "DealFlow Pro subscription"}</TableCell>
                      <TableCell className="capitalize">{inv.plan}</TableCell>
                      <TableCell>{inv.currency} {inv.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                      <TableCell><InvoiceStatusBadge status={inv.status} /></TableCell>
                      <TableCell className="text-right">
                        {inv.providerInvoiceId ? (
                          <Button variant="ghost" size="sm" className="h-8 rounded-full" onClick={() => window.open(`https://dashboard.stripe.com/invoices/${inv.providerInvoiceId}`, "_blank")}>
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <SectionHeader eyebrow="Billing information" title="Billing information" description="Your billing address and tax details." action={
              <Dialog open={showBillingDialog} onOpenChange={setShowBillingDialog}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="rounded-full">Edit</Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Edit billing information</DialogTitle>
                    <DialogDescription>Update your billing address and tax ID. This information is used for invoicing.</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleUpdateBilling} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <Label className="text-sm font-medium">Full name</Label>
                        <Input className="mt-2" name="fullName" defaultValue={String(billingInfo?.fullName ?? "")} />
                      </div>
                      <div>
                        <Label className="text-sm font-medium">Email</Label>
                        <Input className="mt-2" type="email" name="email" defaultValue={String(billingInfo?.email ?? user?.email ?? "")} />
                      </div>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Company name</Label>
                      <Input className="mt-2" name="companyName" defaultValue={String(billingInfo?.companyName ?? "")} />
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Country</Label>
                      <Input className="mt-2" name="country" defaultValue={String(billingInfo?.country ?? "")} />
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Address</Label>
                      <Textarea className="mt-2" name="address" defaultValue={String(billingInfo?.address ?? "")} rows={2} />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <Label className="text-sm font-medium">City</Label>
                        <Input className="mt-2" name="city" defaultValue={String(billingInfo?.city ?? "")} />
                      </div>
                      <div>
                        <Label className="text-sm font-medium">Postal code</Label>
                        <Input className="mt-2" name="postalCode" defaultValue={String(billingInfo?.postalCode ?? "")} />
                      </div>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Tax ID / TIN</Label>
                      <Input className="mt-2" name="taxId" defaultValue={String(billingInfo?.taxId ?? "")} placeholder="Optional for Bangladesh users" />
                    </div>
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setShowBillingDialog(false)} className="rounded-full">Cancel</Button>
                      <Button type="submit" disabled={updateBillingMutation.isPending} className="rounded-full">{updateBillingMutation.isPending ? "Saving…" : "Save changes"}</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            } />
          </CardHeader>
          <CardContent>
          {billingInfoQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-5 w-64" />
              <Skeleton className="h-5 w-32" />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                { label: "Full name", value: billingInfo?.fullName, icon: UserRound },
                { label: "Email", value: billingInfo?.email, icon: Mail },
                { label: "Company", value: billingInfo?.companyName, icon: Building2 },
                { label: "Country", value: billingInfo?.country, icon: Globe },
                { label: "Address", value: billingInfo?.address, icon: MapPin },
                { label: "City", value: billingInfo?.city, icon: MapPin },
                { label: "Postal code", value: billingInfo?.postalCode, icon: Hash },
                { label: "Tax ID / TIN", value: billingInfo?.taxId, icon: Hash },
              ] as Array<{ label: string; value: string | null | undefined; icon: any }>).map((item) => (
                <div key={item.label} className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">{item.label}</p>
                  <p className="mt-1 text-sm font-medium">{item.value || "—"}</p>
                </div>
              ))}
            </div>
          )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 border-blue-50 bg-blue-50/50">
          <CardHeader>
            <SectionHeader eyebrow="Security" title="How we keep billing secure" description="Your payment data is never stored on our servers." />
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex gap-3">
                <Shield className="h-5 w-5 shrink-0 text-blue-600" />
                <div>
                  <p className="text-sm font-medium">No card storage</p>
                  <p className="mt-1 text-xs text-slate-500">We never store raw card numbers, CVV, or sensitive credentials.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <Globe className="h-5 w-5 shrink-0 text-blue-600" />
                <div>
                  <p className="text-sm font-medium">Verified payments</p>
                  <p className="mt-1 text-xs text-slate-500">All payment status is verified server-side through Stripe and webhooks.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <LockIcon className="h-5 w-5 shrink-0 text-blue-600" />
                <div>
                  <p className="text-sm font-medium">Encrypted connections</p>
                  <p className="mt-1 text-xs text-slate-500">All billing operations use TLS and authenticated backend endpoints.</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function LockIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}
