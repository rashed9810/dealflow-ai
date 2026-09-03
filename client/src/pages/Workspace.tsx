import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, ArrowRight, Bell, BookOpen, CalendarDays, Check, ChevronRight, CircleDollarSign, ExternalLink, Filter, LayoutDashboard, ListFilter, Menu, Search, Settings2, Sparkles, UserRound, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { sampleLeads } from "@shared/dealflow";
import { useMemo, useState, useEffect } from "react";
import { toast } from "sonner";
import Profile from "@/pages/Profile";
import Billing from "@/pages/Billing";

type View = "dashboard" | "leads" | "detail" | "preferences" | "billing" | "profile" | "admin";

export default function Workspace({ view }: { view: View }) {
  const { user, loading } = useAuth();
  const subscription = trpc.billing.status.useQuery(undefined, { enabled: Boolean(user) });
  const leadsQuery = trpc.leads.list.useQuery(undefined, { enabled: Boolean(user) });
  const [location] = useLocation();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [notify, setNotify] = useState(true);
  const [filter, setFilter] = useState("All leads");

  const leadStateMutation = trpc.leadState.toggle.useMutation();
  const leadDetailQuery = trpc.leads.getById.useQuery(
    { id: location.split("/").pop() ?? "" },
    { enabled: Boolean(user) && view === "detail" && location.startsWith("/leads/") }
  );

  const currentLead = location.startsWith("/leads/")
    ? (() => {
        const id = location.split("/").pop();
        const stored = id ? leadDetailQuery.data : null;
        if (stored && "title" in stored) {
          const dbLead = stored as any;
          return {
            id: String(dbLead.id),
            title: dbLead.title,
            organization: dbLead.organization,
            location: dbLead.location ?? "",
            source: dbLead.source ?? "Database source",
            sourceUrl: dbLead.sourceUrl,
            budget: dbLead.budgetText ?? dbLead.budget,
            deadline: dbLead.deadline ? new Date(dbLead.deadline).toLocaleDateString() : "",
            summary: dbLead.summary ?? dbLead.rawExcerpt ?? "",
            requirements: Array.isArray(dbLead.requirements) ? dbLead.requirements : [],
            topics: Array.isArray(dbLead.matchTopics) ? dbLead.matchTopics : [],
            matchScore: dbLead.confidence ? Math.round((dbLead.confidence as number) * 100) : 0,
            status: dbLead.status,
          } as typeof sampleLeads[number];
        }
        return sampleLeads.find((lead) => lead.id === id) ?? sampleLeads[0];
      })()
    : sampleLeads[0];

  const leads = useMemo(() => {
    if (!leadsQuery.data) return sampleLeads.filter((lead) => lead.status === "approved");
    return leadsQuery.data.map((lead: any) => ({
      id: `lead-${lead.id}`,
      title: lead.title,
      organization: lead.organization,
      location: lead.location ?? "",
      source: "Database source",
      sourceUrl: lead.sourceUrl,
      budget: lead.budgetText ?? "Budget not specified",
      deadline: lead.deadline ? new Date(lead.deadline).toLocaleDateString() : "Not specified",
      summary: lead.summary ?? lead.rawExcerpt ?? "",
      requirements: Array.isArray(lead.requirements) ? lead.requirements : [],
      topics: Array.isArray(lead.matchTopics) ? lead.matchTopics : [],
      matchScore: lead.confidence ? Math.round(Number(lead.confidence) * 100) : 0,
      status: lead.status,
    }));
  }, [leadsQuery.data]);

  const filtered = useMemo(() => {
    return leads.filter((lead) => {
      const statusMatch = filter === "All leads" || lead.status === "approved";
      const searchMatch = `${lead.title} ${lead.organization} ${lead.topics.join(" ")}`.toLowerCase().includes(query.toLowerCase());
      return statusMatch && searchMatch;
    });
  }, [filter, leads, query]);

  const toggleSaved = (id: string) => {
    const willSave = !saved.includes(id);
    const numericId = Number(id.replace(/^lead-/, ""));
    if (Number.isInteger(numericId) && numericId > 0) {
      leadStateMutation.mutate(
        { leadId: id, field: "saved", value: willSave },
        {
          onSuccess: () => {
            setSaved((items) => (willSave ? [...items, id] : items.filter((item) => item !== id)));
            toast.success(willSave ? "Lead saved" : "Lead unsaved");
          },
          onError: () => toast.error("Could not save lead state"),
        }
      );
    } else {
      setSaved((items) => (willSave ? [...items, id] : items.filter((item) => item !== id)));
    }
  };

  const toggleDismissed = (id: string) => {
    const numericId = Number(id.replace(/^lead-/, ""));
    if (Number.isInteger(numericId) && numericId > 0) {
      leadStateMutation.mutate(
        { leadId: id, field: "dismissed", value: true },
        {
          onSuccess: () => {
            setDismissed((items) => [...items, id]);
            toast.success("Lead dismissed");
          },
          onError: () => toast.error("Could not dismiss lead"),
        }
      );
    } else {
      setDismissed((items) => [...items, id]);
    }
  };

  if (loading) return <div className="min-h-screen grid place-items-center bg-slate-950 text-sm text-white">Loading workspace…</div>;
  if (!user) return <AccessGate />;
  if (view === "admin" && user.role !== "admin") return <RoleGate />;
  const entitled = user.role === "admin" || subscription.data?.status === "active" || subscription.data?.status === "trialing";
  if (["dashboard", "leads", "detail"].includes(view) && !entitled) return <PaywallGate />;

  return (
    <div className="min-h-screen bg-[#f7f9fc] text-slate-950">
      <aside className={`fixed inset-y-0 left-0 z-40 w-72 border-r border-slate-200 bg-slate-950 px-5 py-6 text-white transition-transform lg:translate-x-0 ${mobileMenu ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 text-sm font-bold">DF</span>
            <span className="font-semibold tracking-tight">DealFlow <span className="text-blue-400">AI</span></span>
          </Link>
          <button className="lg:hidden" onClick={() => setMobileMenu(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-10 text-[10px] font-semibold uppercase tracking-[.2em] text-slate-500">Workspace</div>
        <nav className="mt-3 space-y-1">
          {[["/dashboard", LayoutDashboard, "Overview"], ["/leads", BookOpen, "Opportunity feed"], ["/settings/preferences", Settings2, "Preferences"], ["/settings/billing", CircleDollarSign, "Billing"]].map(([href, Icon, label]) => (
            <Link onClick={() => setMobileMenu(false)} key={href as string} href={href as string} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${location === href ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}>
              <Icon className="h-4 w-4" />
              {label as string}
            </Link>
          ))}
        </nav>
        <div className="mt-10 text-[10px] font-semibold uppercase tracking-[.2em] text-slate-500">Admin</div>
        <nav className="mt-3">
          <Link onClick={() => setMobileMenu(false)} href="/admin" className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${view === "admin" ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}>
            <ListFilter className="h-4 w-4" />
            Review console
          </Link>
        </nav>
      </aside>
      <main className="lg:ml-72 p-6">
        {view === "profile" && <Profile />}
        {view === "dashboard" && <Dashboard saved={saved} filtered={filtered} toggleSaved={toggleSaved} />}
        {view === "leads" && <Leads query={query} setQuery={setQuery} filter={filter} setFilter={setFilter} filtered={filtered} saved={saved} toggleSaved={toggleSaved} />}
        {view === "detail" && <Detail lead={currentLead} saved={saved} toggleSaved={toggleSaved} dismissed={dismissed} toggleDismissed={toggleDismissed} />}
        {view === "preferences" && <Preferences notify={notify} setNotify={setNotify} />}
        {view === "billing" && <Billing />}
        {view === "admin" && <Admin />}
      </main>
    </div>
  );
}

function PageIntro({ eyebrow, title, copy, action }: { eyebrow: string; title: string; copy: string; action?: React.ReactNode }) { return <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-600">{eyebrow}</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em]">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{copy}</p></div>{action}</div>; }

function Stats() { return <div className="mt-8 grid gap-4 sm:grid-cols-3"><Stat label="New this week" value="12" detail="+4 from last week" color="blue" /><Stat label="Strong matches" value="7" detail="58% of new leads" color="emerald" /><Stat label="Saved for review" value="3" detail="2 deadlines this month" color="amber" /></div>; }
function Stat({ label, value, detail, color }: { label: string; value: string; detail: string; color: string }) { return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{label}</span><span className={`h-2 w-2 rounded-full bg-${color}-500`} /></div><p className="mt-4 text-3xl font-semibold tracking-tight">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div>; }

function LeadCard({ lead, saved, toggleSaved }: { lead: typeof sampleLeads[number]; saved: string[]; toggleSaved: (id: string) => void }) { return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold text-blue-600">{lead.organization}</p><Link href={`/leads/${lead.id}`} className="mt-1 block text-lg font-semibold leading-snug tracking-tight hover:text-blue-600">{lead.title}</Link></div><span className="rounded-xl bg-blue-50 px-2.5 py-1.5 text-center"><span className="block text-[9px] font-semibold uppercase text-blue-500">Fit</span><span className="text-lg font-semibold text-blue-700">{lead.matchScore}%</span></span></div><p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">{lead.summary}</p><div className="mt-4 flex flex-wrap gap-2">{lead.topics.map((topic) => <Badge key={topic} variant="secondary" className="rounded-full font-normal">{topic}</Badge>)}</div><div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500"><span className="flex items-center gap-1"><CircleDollarSign className="h-3.5 w-3.5" />{lead.budget}</span><span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />Due {lead.deadline}</span><button onClick={() => toggleSaved(lead.id)} className={`rounded-full px-3 py-1.5 font-medium ${saved.includes(lead.id) ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600"}`}>{saved.includes(lead.id) ? "Saved" : "Save"}</button></div></div>; }

function Dashboard({ saved, filtered, toggleSaved }: { saved: string[]; filtered: typeof sampleLeads; toggleSaved: (id: string) => void }) { return <><PageIntro eyebrow="Monday, Aug 17" title="Good morning, Jordan." copy="Here are the public opportunities most aligned with your web design practice." action={<Button asChild className="rounded-full bg-slate-950"><Link href="/leads">Explore all leads <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>} /><Stats /><div className="mt-10 flex items-center justify-between"><div><h2 className="text-xl font-semibold tracking-tight">Your strongest matches</h2><p className="mt-1 text-sm text-slate-500">Ranked by your current preferences.</p></div><Link href="/settings/preferences" className="text-sm font-medium text-blue-600">Tune preferences <ChevronRight className="ml-1 inline h-4 w-4" /></Link></div><div className="mt-5 grid gap-4 lg:grid-cols-2">{filtered.slice(0, 4).map((lead) => <LeadCard key={lead.id} lead={lead} saved={saved} toggleSaved={toggleSaved} />)}</div><div className="mt-10 rounded-2xl border border-blue-100 bg-blue-50 p-6"><div className="flex gap-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-blue-600"><Bell className="h-5 w-5" /></span><div><h3 className="font-semibold">Your daily brief is on</h3><p className="mt-1 text-sm leading-6 text-slate-600">You'll receive an email when new approved opportunities match your profile. Update the schedule in preferences.</p></div></div></div></>; }

function Leads({ query, setQuery, filter, setFilter, filtered, saved, toggleSaved }: { query: string; setQuery: (v: string) => void; filter: string; setFilter: (v: string) => void; filtered: typeof sampleLeads; saved: string[]; toggleSaved: (id: string) => void }) { return <><PageIntro eyebrow="Opportunity feed" title="Find your next project." copy="Browse AI-summarized public opportunities, then open the original source before you apply." action={<Button variant="outline" className="rounded-full"><Filter className="mr-2 h-4 w-4" /> Filters</Button>} /><div className="mt-8 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row"><div className="relative flex-1"><SearchIcon /><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title, organization, or topic" className="border-0 pl-9 shadow-none focus-visible:ring-0" /></div><select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600"><option>All leads</option><option>approved</option></select></div><div className="mt-6 flex items-center justify-between text-sm text-slate-500"><span>{filtered.length} opportunities shown</span><span className="flex items-center gap-1"><Sparkles className="h-4 w-4 text-blue-600" /> AI-ranked for your profile</span></div><div className="mt-4 grid gap-4 lg:grid-cols-2">{filtered.map((lead) => <LeadCard key={lead.id} lead={lead} saved={saved} toggleSaved={toggleSaved} />)}</div></>; }
function SearchIcon() { return <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />; }

function AccessGate() { return <div className="min-h-screen grid place-items-center bg-slate-950 px-6"><div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-blue-600 font-bold text-white">DF</span><h1 className="mt-6 text-2xl font-semibold tracking-tight">Sign in to view your workspace</h1><p className="mt-3 text-sm leading-6 text-slate-500">Your opportunity feed, saved leads, preferences, and billing details are private to your account.</p><button onClick={startLogin} className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-full bg-slate-950 text-sm font-semibold text-white hover:bg-blue-600">Continue with DealFlow <ArrowRight className="ml-2 h-4 w-4" /></button><a href="/" className="mt-4 block text-sm text-slate-500 hover:text-slate-900">Back to homepage</a></div></div>; }

function PaywallGate() { return <div className="min-h-screen grid place-items-center bg-slate-950 px-6"><div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600"><CircleDollarSign className="mx-auto h-6 w-6" /></span><h1 className="mt-6 text-2xl font-semibold tracking-tight">Unlock your opportunity feed</h1><p className="mt-3 text-sm leading-6 text-slate-500">A Pro subscription is required to view full lead details and matching results. Start a 7-day trial to continue.</p><Link href="/settings/billing" className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700">View Pro plan <ArrowRight className="ml-2 h-4 w-4" /></Link><Link href="/" className="mt-4 block text-sm text-slate-500 hover:text-slate-900">Back to homepage</Link></div></div>; }
function RoleGate() { return <div className="min-h-screen grid place-items-center bg-slate-950 px-6"><div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-700"><Settings2 className="mx-auto h-6 w-6" /></span><h1 className="mt-6 text-2xl font-semibold tracking-tight">Admin access required</h1><p className="mt-3 text-sm leading-6 text-slate-500">This review console is restricted to users with the admin role.</p><Link href="/" className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-full bg-slate-950 text-sm font-semibold text-white hover:bg-blue-600">Back to homepage</Link></div></div>; }

function Detail({ lead, saved, toggleSaved, dismissed, toggleDismissed }: { lead: typeof sampleLeads[number]; saved: string[]; toggleSaved: (id: string) => void; dismissed: string[]; toggleDismissed: (id: string) => void }) {
  const isDismissed = dismissed.includes(lead.id);
  if (isDismissed) return <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm"><X className="mx-auto h-8 w-8 text-slate-400" /><h1 className="mt-4 text-2xl font-semibold">Opportunity dismissed</h1><p className="mt-2 text-sm text-slate-500">We'll keep it out of your strongest matches.</p><Link href="/leads" className="mt-6 inline-flex text-sm font-medium text-blue-600">Return to feed <ArrowRight className="ml-1 h-4 w-4" /></Link></div>;
  return <div className="mx-auto max-w-4xl"><Link href="/leads" className="text-sm font-medium text-slate-500 hover:text-slate-900"><ArrowLeft className="mr-2 inline h-4 w-4" /> Back to opportunity feed</Link><div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-10"><div className="flex flex-col justify-between gap-6 md:flex-row"><div><p className="text-sm font-semibold text-blue-600">{lead.organization}</p><h1 className="mt-2 max-w-2xl text-3xl font-semibold tracking-[-0.04em] md:text-4xl">{lead.title}</h1><p className="mt-4 text-sm text-slate-500">{lead.location} · Sourced from {lead.source}</p></div><div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><span className="text-xs font-semibold uppercase">Fit score</span><span className="text-3xl font-semibold">{lead.matchScore}%</span></div></div><div className="mt-10 grid gap-4 sm:grid-cols-3"><DetailStat label="Estimated budget" value={lead.budget} /><DetailStat label="Application deadline" value={lead.deadline} /><DetailStat label="Opportunity status" value={lead.status === "approved" ? "Approved" : "Under review"} /></div><div className="mt-10 grid gap-10 md:grid-cols-[1.3fr_.7fr]"><div><h2 className="text-lg font-semibold">AI summary</h2><p className="mt-3 text-sm leading-6 text-slate-600">{lead.summary}</p></div><div className="space-y-4"><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Source</p><a href={lead.sourceUrl} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700">Verify original <ExternalLink className="h-3.5 w-3.5" /></a></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Requirements</p><ul className="mt-2 list-inside list-disc text-sm text-slate-700">{lead.requirements.map((req) => <li key={req}>{req}</li>)}</ul></div><div className="flex gap-2"><Button size="sm" onClick={() => toggleSaved(lead.id)} className={`rounded-full ${saved.includes(lead.id) ? "bg-blue-50 text-blue-700" : "bg-slate-950 text-white"}`}>{saved.includes(lead.id) ? "Saved" : "Save lead"}</Button><Button size="sm" variant="outline" onClick={() => toggleDismissed(lead.id)} className="rounded-full">Dismiss</Button></div></div></div></div></div>;
}

function DetailStat({ label, value }: { label: string; value: string }) { return <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-sm font-semibold">{value}</p></div>; }

function Preferences({ notify, setNotify }: { notify: boolean; setNotify: (v: boolean) => void }) {
  const save = trpc.preferences.update.useMutation();
  const pref = trpc.preferences.get.useQuery(undefined).data;
  const utils = trpc.useUtils();
  const [niche, setNiche] = useState("Boutique web design agencies");
  const [locations, setLocations] = useState("United States, Canada, United Kingdom");
  const [keywords, setKeywords] = useState("web design, accessibility, brand, CMS, digital experience");

  useEffect(() => {
    if (pref) {
      setNiche(pref.niche ?? "Boutique web design agencies");
      setLocations((pref.locations as string[])?.join(", ") ?? "United States, Canada, United Kingdom");
      setKeywords((pref.keywords as string[])?.join(", ") ?? "web design, accessibility, brand, CMS, digital experience");
      setNotify(pref.notifyEnabled ?? true);
    }
  }, [pref]);

  const submit = () => save.mutate({ niche, locations: locations.split(",").map((item) => item.trim()).filter(Boolean), keywords: keywords.split(",").map((item) => item.trim()).filter(Boolean), notifyEnabled: notify }, { onSuccess: () => { toast.success("Preferences saved"); utils.preferences.get.invalidate(); }, onError: () => toast.error("Could not save preferences") });
  return <><PageIntro eyebrow="Preferences" title="Tune your signal." copy="These settings shape your matching score and daily digest." action={<Button onClick={submit} disabled={save.isPending} className="rounded-full bg-blue-600">{save.isPending ? "Saving…" : "Save preferences"}</Button>} /><div className="mt-8 max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"><div className="grid gap-6 md:grid-cols-2"><label className="text-sm font-medium">Primary niche<Input className="mt-2 text-sm md:text-base" value={niche} onChange={(event) => setNiche(event.target.value)} /></label><label className="text-sm font-medium">Preferred locations<Input className="mt-2 text-sm md:text-base" value={locations} onChange={(event) => setLocations(event.target.value)} /></label></div><label className="mt-6 block text-sm font-medium">Keywords<Input className="mt-2 text-sm md:text-base" value={keywords} onChange={(event) => setKeywords(event.target.value)} /><span className="mt-1 block text-xs font-normal text-slate-400">Separate keywords with commas.</span></label><div className="mt-8 border-t border-slate-100 pt-6"><div className="flex items-center justify-between"><div><p className="text-sm font-semibold">Daily email digest</p><p className="mt-1 text-sm leading-6 text-slate-500">You'll receive an email when new approved opportunities match your profile.</p></div><Switch checked={notify} onCheckedChange={setNotify} /></div></div></div></>;
}

function Admin() {
  const [location] = useLocation();
  const [running, setRunning] = useState(false);
  const [reviewed, setReviewed] = useState<Record<string, "approved" | "rejected">>({});
  const [newSourceName, setNewSourceName] = useState("");
  const [newSourceUrl, setNewSourceUrl] = useState("");
  const utils = trpc.useUtils();
  const section = location.includes("sources") ? "sources" : location.includes("scrapes") ? "scrapes" : "review";
  const sourcesQuery = trpc.admin.sources.useQuery();
  const runsQuery = trpc.admin.scrapeRuns.useQuery();
  const pendingLeadsQuery = trpc.admin.pendingLeads.useQuery();
  const reviewMutation = trpc.admin.reviewLead.useMutation();
  const runScrapeMutation = trpc.admin.runScrape.useMutation();
  const updateSourceMutation = trpc.admin.updateSource.useMutation();
  const createSourceMutation = trpc.admin.createSource.useMutation();
  const sources = sourcesQuery.data?.length
    ? sourcesQuery.data.map((source) => [source.id, source.name, source.url, source.active ? "Active" : "Paused", source.lastScraped ?? "Never"])
    : [
        ["source-1", "Foundation RFP Center", "https://example.com/foundation", "Active", "Today, 08:12"],
        ["source-2", "Open Procurement Monitor", "https://example.com/procurement", "Active", "Today, 08:08"],
        ["source-3", "Regional Bid Notices", "https://example.com/bids", "Paused", "Aug 14, 2026"],
      ];
  const runs = runsQuery.data?.length
    ? runsQuery.data.map((run) => [run.source, run.status, `${run.found} leads`, new Date(run.started).toLocaleString()])
    : [
        ["Foundation RFP Center", "Completed", "14 leads", "Today, 08:12"],
        ["Open Procurement Monitor", "Completed", "9 leads", "Today, 08:08"],
        ["Regional Bid Notices", "Failed", "Timeout", "Aug 14, 2026"],
      ];
  const reviewQueue = pendingLeadsQuery.data?.length
    ? pendingLeadsQuery.data.map((lead) => ({ id: String(lead.id), organization: lead.organization, title: lead.title, source: "sourceId" in lead && lead.sourceId ? `Source #${lead.sourceId}` : "Database source" }))
    : sampleLeads.filter((lead) => lead.status === "pending").map((lead) => ({ id: lead.id, organization: lead.organization, title: lead.title, source: "Sample source" }));
  const submitReview = (leadId: string, status: "approved" | "rejected") => {
    reviewMutation.mutate({ leadId, status }, { onSuccess: () => { setReviewed((current) => ({ ...current, [leadId]: status })); toast.success(`Lead ${status}`); utils.admin.pendingLeads.invalidate(); }, onError: (error) => toast.error(error.message) });
  };
  const toggleSource = (sourceId: string, active: boolean) => {
    updateSourceMutation.mutate({ sourceId, active: !active }, {
      onSuccess: () => { utils.admin.sources.invalidate(); toast.success(active ? "Source paused" : "Source activated"); },
      onError: (error) => toast.error(error.message),
    });
  };
  const submitSource = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    createSourceMutation.mutate({ name: newSourceName, url: newSourceUrl, sourceType: "web" }, {
      onSuccess: () => { setNewSourceName(""); setNewSourceUrl(""); utils.admin.sources.invalidate(); toast.success("Source added"); },
      onError: (error) => toast.error(error.message),
    });
  };
  return (
    <>
      <PageIntro eyebrow="Admin console" title="Review the pipeline." copy="Approve, reject, and monitor public opportunity sources before they reach subscribers." action={<Button onClick={() => { setRunning(true); runScrapeMutation.mutate({}, { onSuccess: () => { utils.admin.scrapeRuns.invalidate(); utils.admin.sources.invalidate(); }, onSettled: () => setRunning(false) }); }} className="rounded-full bg-blue-600">{running || runScrapeMutation.isPending ? "Scraping sources…" : "Run all sources"}</Button>} />
      <div className="mt-6 flex flex-wrap gap-2">
        {[["/admin", "Lead review"], ["/admin/sources", "Sources"], ["/admin/scrapes", "Scrape runs"]].map(([href, label]) => (
          <Link key={href} href={href} className={`rounded-full px-4 py-2 text-sm font-medium ${section === (label === "Sources" ? "sources" : label === "Scrape runs" ? "scrapes" : "review") ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600"}`}>{label}</Link>
        ))}
      </div>
      {section === "sources" ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <div><h2 className="font-semibold">Configured sources</h2><p className="mt-1 text-xs text-slate-500">Public pages monitored by the first-release adapters.</p></div>
            <form onSubmit={submitSource} className="flex flex-wrap gap-2 sm:justify-end">
              <Input value={newSourceName} onChange={(event) => setNewSourceName(event.target.value)} placeholder="Source name" required className="h-9 w-36 text-xs" />
              <Input type="url" value={newSourceUrl} onChange={(event) => setNewSourceUrl(event.target.value)} placeholder="https://example.com" required className="h-9 w-44 text-xs" />
              <Button size="sm" type="submit" disabled={createSourceMutation.isPending} className="rounded-full bg-slate-950">{createSourceMutation.isPending ? "Adding…" : "Add source"}</Button>
            </form>
          </div>
          <div className="divide-y divide-slate-100">
            {sources.map(([id, name, url, status, last]) => (
              <div key={String(id)} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="font-medium">{name}</p><p className="mt-1 text-xs text-slate-500">{url}</p></div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 sm:gap-5">
                  <span className={`rounded-full px-2.5 py-1 ${status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{status}</span>
                  <span className="break-words">Last checked {last}</span>
                  <Button variant="outline" size="sm" disabled={!sourcesQuery.data?.some((source) => String(source.id) === String(id)) || updateSourceMutation.isPending} onClick={() => toggleSource(String(id), status === "Active")} className="rounded-full">{status === "Active" ? "Pause" : "Activate"}</Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : section === "scrapes" ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5"><h2 className="font-semibold">Scrape run history</h2><p className="mt-1 text-xs text-slate-500">Bounded, reviewable fetch jobs. Failed sources stay isolated.</p></div>
          <div className="divide-y divide-slate-100">
            {runs.map(([source, status, found, time]) => (
              <div key={source} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="font-medium">{source}</p><p className="mt-1 text-xs text-slate-500">{time}</p></div>
                <div className="flex flex-wrap items-center gap-3 text-xs sm:gap-5">
                  <span className={`${status === "Failed" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"} rounded-full px-2.5 py-1`}>{status}</span>
                  <span className="text-slate-500">{found}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <div><h2 className="font-semibold">Pending review</h2><p className="mt-1 text-xs text-slate-500">{reviewQueue.length} leads awaiting human review.</p></div>
          </div>
          <div className="divide-y divide-slate-100">
            {reviewQueue.map((lead) => (
              <div key={lead.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="font-medium">{lead.organization}</p><p className="mt-1 text-xs text-slate-500">{lead.title}</p></div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => submitReview(lead.id, "approved")} className="rounded-full bg-emerald-600 text-white hover:bg-emerald-700">Approve</Button>
                  <Button size="sm" variant="outline" onClick={() => submitReview(lead.id, "rejected")} className="rounded-full">Reject</Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
