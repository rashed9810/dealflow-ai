import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Workspace from "./pages/Workspace";
import { startLogin } from "./const";

function Router() {
  return <Switch>
    <Route path="/" component={Home} />
    <Route path="/pricing" component={Home} />
    <Route path="/legal/disclaimer" component={Disclaimer} />
    <Route path="/signin" component={SignIn} />
    <Route path="/signup" component={SignIn} />
    <Route path="/dashboard" component={() => <Workspace view="dashboard" />} />
    <Route path="/leads" component={() => <Workspace view="leads" />} />
    <Route path="/leads/:id" component={() => <Workspace view="detail" />} />
    <Route path="/settings/preferences" component={() => <Workspace view="preferences" />} />
    <Route path="/settings/profile" component={() => <Workspace view="profile" />} />
    <Route path="/settings/billing" component={() => <Workspace view="billing" />} />
    <Route path="/admin" component={() => <Workspace view="admin" />} />
    <Route path="/admin/sources" component={() => <Workspace view="admin" />} />
    <Route path="/admin/leads" component={() => <Workspace view="admin" />} />
    <Route path="/admin/scrapes" component={() => <Workspace view="admin" />} />
    <Route path="/404" component={NotFound} />
    <Route component={NotFound} />
  </Switch>;
}

function SignIn() {
  return <div className="min-h-screen grid place-items-center bg-slate-950 px-6"><div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl"><div className="mb-8 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white">DF</span><span className="text-lg font-semibold">DealFlow AI</span></div><h1 className="text-3xl font-semibold tracking-tight">Your next lead is closer.</h1><p className="mt-3 text-sm leading-6 text-slate-500">Authentication is wired to the project’s secure account flow. Continue to enter the opportunity workspace.</p><button onClick={startLogin} className="mt-8 h-12 w-full rounded-full bg-slate-950 text-sm font-semibold text-white transition hover:bg-blue-600">Continue with DealFlow <span className="ml-2">→</span></button><a href="/" className="mt-5 block text-center text-sm text-slate-500 hover:text-slate-900">Back to homepage</a></div></div>;
}

function Disclaimer() {
  return <div className="min-h-screen bg-slate-50 px-6 py-16"><div className="mx-auto max-w-3xl rounded-3xl bg-white p-8 shadow-sm md:p-12"><a href="/" className="text-sm font-semibold text-blue-600">← DealFlow AI</a><h1 className="mt-8 text-4xl font-semibold tracking-tight">Public-source disclaimer</h1><p className="mt-6 leading-8 text-slate-600">DealFlow AI aggregates publicly available information from third-party sources and uses automated systems to organize and summarize it. Information may be incomplete, delayed, or inaccurate. Always review the original source document, confirm eligibility, and perform your own due diligence before applying or making a business decision.</p><p className="mt-5 leading-8 text-slate-600">DealFlow AI does not guarantee that an opportunity is accurate, complete, available, or suitable for your agency. We do not bypass paywalls, logins, CAPTCHAs, or other access controls.</p></div></div>;
}

function App() {
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><TooltipProvider><Toaster /><Router /></TooltipProvider></ThemeProvider></ErrorBoundary>;
}

export default App;
