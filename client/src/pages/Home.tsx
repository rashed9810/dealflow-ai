import { Button } from "@/components/ui/button";
import { ArrowRight, BellRing, Check, ChevronDown, CircleDollarSign, Clock3, ExternalLink, Menu, Search, ShieldCheck, Sparkles, Target, X } from "lucide-react";
import { Link } from "wouter";
import { sampleLeads } from "@shared/dealflow";
import { useState } from "react";
import { startLogin } from "@/const";

const faqs = [
  ["Where does the opportunity data come from?", "DealFlow monitors public RFPs, tenders, grants, and project notices. Every lead links back to the original source so you can verify the details before applying."],
  ["Is this a lead marketplace?", "No. DealFlow is a research layer for agency founders. It organizes public information and highlights potential fit; you decide which opportunities are worth pursuing."],
  ["Can I change my preferences later?", "Yes. Your niche, keywords, locations, and budget range can be updated from the preferences page at any time."],
];

export default function Home() {
  const [openFaq, setOpenFaq] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-950">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#f8fafc]/90 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-950 text-white shadow-lg shadow-slate-900/10"><Target className="h-4 w-4" /></span>
            <span className="font-semibold tracking-tight">DealFlow <span className="text-blue-600">AI</span></span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-slate-600 md:flex">
            <a href="#how-it-works" className="transition hover:text-slate-950">How it works</a>
            <a href="#opportunities" className="transition hover:text-slate-950">Example leads</a>
            <a href="#pricing" className="transition hover:text-slate-950">Pricing</a>
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <Button variant="ghost" onClick={() => startLogin()} className="text-slate-700">Sign in</Button>
            <Button onClick={() => startLogin()} className="rounded-full bg-slate-950 px-5 hover:bg-blue-600">Start finding leads <ArrowRight className="ml-2 h-4 w-4" /></Button>
          </div>
          <button onClick={() => setMobileOpen(!mobileOpen)} className="rounded-lg p-2 md:hidden" aria-label="Toggle menu">{mobileOpen ? <X /> : <Menu />}</button>
        </div>
        {mobileOpen && <div className="container space-y-3 border-t border-slate-200 py-4 md:hidden"><a onClick={() => setMobileOpen(false)} className="block" href="#how-it-works">How it works</a><a onClick={() => setMobileOpen(false)} className="block" href="#opportunities">Example leads</a><a onClick={() => setMobileOpen(false)} className="block" href="#pricing">Pricing</a><Button className="w-full bg-slate-950" onClick={() => startLogin()}>Start finding leads</Button></div>}
      </header>

      <main>
        <section className="relative overflow-hidden pb-14 pt-12 sm:pb-20 sm:pt-16 lg:pb-28 lg:pt-24">
          <div className="pointer-events-none absolute -right-40 -top-32 h-[32rem] w-[32rem] rounded-full bg-blue-200/40 blur-3xl" />
          <div className="pointer-events-none absolute -left-48 bottom-0 h-96 w-96 rounded-full bg-amber-100/60 blur-3xl" />
          <div className="container relative grid items-center gap-14 lg:grid-cols-[1.03fr_.97fr]">
            <div className="max-w-2xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 shadow-sm"><Sparkles className="h-3.5 w-3.5" /> Built for boutique web design agencies</div>
              <h1 className="text-4xl font-semibold leading-[1.04] tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-7xl">Find the next <span className="text-blue-600">right-fit</span> project first.</h1>
              <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">DealFlow AI turns scattered public RFPs and project notices into a calm, qualified pipeline—so your team spends less time searching and more time making a case.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row"><Button onClick={() => startLogin()} size="lg" className="h-12 rounded-full bg-blue-600 px-6 text-base shadow-xl shadow-blue-600/20 hover:bg-blue-700">Get your first digest <ArrowRight className="ml-2 h-4 w-4" /></Button><a href="#opportunities" className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-6 text-sm font-medium text-slate-700 transition hover:border-slate-400">See example leads <Search className="h-4 w-4" /></a></div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-500"><span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Public sources only</span><span className="flex items-center gap-2"><BellRing className="h-4 w-4 text-emerald-600" /> Daily email digest</span><span className="flex items-center gap-2"><CircleDollarSign className="h-4 w-4 text-emerald-600" /> 7-day trial</span></div>
            </div>
            <div className="relative">
              <div className="absolute -inset-5 rounded-[2rem] bg-blue-100/60 blur-2xl" />
              <div className="relative rounded-[1.75rem] border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-900/10 sm:p-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-5"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-slate-400">Monday, Aug 17</p><h2 className="mt-1 text-xl font-semibold">Your opportunity brief</h2></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">5 new matches</span></div>
                <div className="space-y-3 pt-4">{sampleLeads.slice(0, 3).map((lead) => <div key={lead.id} className="rounded-2xl border border-slate-200 p-4 transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-medium text-blue-600">{lead.organization}</p><h3 className="mt-1 font-semibold leading-snug">{lead.title}</h3></div><div className="rounded-xl bg-blue-50 px-2.5 py-1.5 text-center"><p className="text-[10px] font-semibold uppercase text-blue-500">Fit</p><p className="text-lg font-semibold text-blue-700">{lead.matchScore}%</p></div></div><div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500"><span>{lead.budget}</span><span>•</span><span>Due {lead.deadline}</span></div></div>)}</div>
                <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500"><span>Curated from 42 public sources</span><span className="font-medium text-slate-800">View dashboard <ArrowRight className="ml-1 inline h-3 w-3" /></span></div>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-y border-slate-200 bg-white py-20"><div className="container"><div className="max-w-xl"><p className="text-sm font-semibold uppercase tracking-[.18em] text-blue-600">A better lead routine</p><h2 className="mt-3 text-4xl font-semibold tracking-[-0.04em]">From open tabs to a focused shortlist.</h2></div><div className="mt-12 grid gap-5 md:grid-cols-3"><Feature icon={<Search />} number="01" title="We scan the open web" copy="Public procurement portals, foundations, universities, and corporate RFP pages—checked without bypassing access controls." /><Feature icon={<Sparkles />} number="02" title="AI makes it legible" copy="Each opportunity is summarized into the details an agency founder actually needs: scope, fit, budget, deadline, and requirements." /><Feature icon={<BellRing />} number="03" title="You get the signal" copy="Set your niche and preferences once. Get a daily digest of new opportunities worth a closer look." /></div></div></section>

        <section id="opportunities" className="py-20"><div className="container"><div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="text-sm font-semibold uppercase tracking-[.18em] text-blue-600">Example opportunity feed</p><h2 className="mt-3 text-4xl font-semibold tracking-[-0.04em]">The kind of work you’ll see.</h2></div><p className="max-w-md text-sm leading-6 text-slate-500">Sample data shown for illustration. Every production lead includes a link to the original source for verification.</p></div><div className="mt-10 grid gap-4 lg:grid-cols-2">{sampleLeads.slice(0, 4).map((lead) => <article key={lead.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5"><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-medium text-blue-600">{lead.organization}</p><h3 className="mt-2 text-xl font-semibold tracking-tight">{lead.title}</h3></div><span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"><Target className="h-3 w-3" /> {lead.matchScore}% fit</span></div><p className="mt-4 text-sm leading-6 text-slate-600">{lead.summary}</p><div className="mt-5 flex flex-wrap gap-2">{lead.topics.map((tag) => <span key={tag} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{tag}</span>)}</div><div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500"><span className="flex items-center gap-1"><CircleDollarSign className="h-3.5 w-3.5" /> {lead.budget}</span><span className="flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" /> {lead.deadline}</span><a href={lead.sourceUrl} target="_blank" rel="noreferrer" className="font-medium text-slate-800 hover:text-blue-600">Source <ExternalLink className="ml-1 inline h-3 w-3" /></a></div></article>)}</div></div></section>

        <section className="border-y border-amber-200 bg-amber-50 py-7"><div className="container flex flex-col gap-3 sm:flex-row sm:items-start"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" /><div><p className="text-sm font-semibold text-amber-950">A note on source quality</p><p className="mt-1 max-w-4xl text-sm leading-6 text-amber-900/75">DealFlow AI aggregates publicly available information and may contain omissions or delays. Verify the original source document, eligibility, deadline, and budget before applying. We never bypass paywalls, logins, CAPTCHAs, or other access controls.</p></div></div></section>

        <section id="pricing" className="border-y border-slate-200 bg-slate-950 py-20 text-white"><div className="container grid gap-12 lg:grid-cols-[.9fr_1.1fr] lg:items-center"><div><p className="text-sm font-semibold uppercase tracking-[.18em] text-blue-300">Simple pricing</p><h2 className="mt-3 text-4xl font-semibold tracking-[-0.04em]">One good lead can pay for the year.</h2><p className="mt-5 max-w-md leading-7 text-slate-300">Start with a 7-day trial. Cancel anytime. DealFlow is a research tool, not a promise of eligibility or award.</p></div><div className="rounded-3xl bg-white p-8 text-slate-950 shadow-2xl shadow-blue-950/40 md:p-10"><div className="flex items-start justify-between"><div><p className="text-sm font-semibold text-blue-600">DealFlow Pro</p><p className="mt-2 text-5xl font-semibold tracking-tight">$149<span className="text-base font-normal text-slate-500"> / month</span></p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">7-day trial</span></div><div className="my-8 grid gap-3 sm:grid-cols-2">{["Daily matching digest", "Full lead details", "Save and dismiss leads", "Founder-friendly filters", "Public source links", "Cancel whenever you want"].map((item) => <div key={item} className="flex items-center gap-2 text-sm text-slate-600"><Check className="h-4 w-4 text-emerald-600" /> {item}</div>)}</div><Button onClick={() => startLogin()} className="h-12 w-full rounded-full bg-blue-600 text-base hover:bg-blue-700">Start your free trial <ArrowRight className="ml-2 h-4 w-4" /></Button><p className="mt-4 text-center text-xs text-slate-400">Stripe-hosted checkout · No card data stored by DealFlow</p></div></div></section>

        <section className="bg-white py-20"><div className="container grid gap-12 lg:grid-cols-[.8fr_1.2fr]"><div><p className="text-sm font-semibold uppercase tracking-[.18em] text-blue-600">Questions, answered</p><h2 className="mt-3 text-4xl font-semibold tracking-[-0.04em]">Know what you’re signing up for.</h2></div><div className="divide-y divide-slate-200">{faqs.map(([question, answer], index) => <div key={question} className="py-5"><button onClick={() => setOpenFaq(openFaq === index ? -1 : index)} className="flex w-full items-center justify-between text-left font-semibold"><span>{question}</span><ChevronDown className={`h-5 w-5 text-slate-400 transition ${openFaq === index ? "rotate-180" : ""}`} /></button>{openFaq === index && <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">{answer}</p>}</div>)}</div></div></section>
      </main>
      <footer className="border-t border-slate-200 bg-[#f8fafc] py-8"><div className="container flex flex-col gap-4 text-xs text-slate-500 md:flex-row md:items-center md:justify-between"><p>© 2026 DealFlow AI. Sample opportunities are illustrative.</p><div className="flex gap-5"><Link href="/legal/disclaimer" className="hover:text-slate-900">Disclaimer</Link><a href="#pricing" className="hover:text-slate-900">Pricing</a></div></div></footer>
    </div>
  );
}

function Feature({ icon, number, title, copy }: { icon: React.ReactNode; number: string; title: string; copy: string }) {
  return <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6"><div className="flex items-center justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-blue-600 shadow-sm">{icon}</span><span className="text-xs font-semibold tracking-[.18em] text-slate-400">{number}</span></div><h3 className="mt-8 text-lg font-semibold">{title}</h3><p className="mt-3 text-sm leading-6 text-slate-600">{copy}</p></div>;
}
