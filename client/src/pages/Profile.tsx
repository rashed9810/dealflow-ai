import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function Profile() {
  const { user, loading, logout } = useAuth();
  const updateProfile = trpc.profile.update.useMutation();
  const [name, setName] = useState("");

  useEffect(() => {
    if (user) setName(localStorage.getItem("dealflow-demo-name") || user.name || "");
  }, [user]);

  if (loading) return <div className="min-h-screen grid place-items-center bg-slate-950 text-sm text-white">Loading profile…</div>;
  if (!user) return <div className="min-h-screen grid place-items-center bg-slate-950 px-6"><div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl"><UserRound className="mx-auto h-8 w-8 text-blue-600" /><h1 className="mt-5 text-2xl font-semibold">Sign in to view your profile</h1><Button onClick={startLogin} className="mt-7 rounded-full bg-slate-950">Continue with DealFlow</Button></div></div>;

  const submit = () => updateProfile.mutate({ name: name.trim() }, {
    onSuccess: () => {
      localStorage.setItem("dealflow-demo-name", name.trim());
      toast.success("Profile updated");
    },
    onError: (error) => toast.error(error.message),
  });

  return <div className="max-w-3xl">
    <div className="flex items-end justify-between gap-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-600">Account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em]">Your profile</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Keep your account details current. Your email is managed by your sign-in provider.</p>
      </div>
      <span className="hidden h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600 sm:grid"><UserRound className="h-5 w-5" /></span>
    </div>
    <div className="mt-8 max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="text-sm font-medium">Full name<Input value={name} onChange={(event) => setName(event.target.value)} className="mt-2" maxLength={120} /></label>
        <label className="text-sm font-medium text-slate-500">Email address<Input value={user.email || "Not provided"} readOnly className="mt-2 bg-slate-50" /></label>
      </div>
      <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-slate-100 pt-6"><Button variant="ghost" onClick={() => setName(localStorage.getItem("dealflow-demo-name") || user.name || "")}>Reset changes</Button><div className="flex gap-3"><Button variant="outline" onClick={() => { void logout(); window.location.href = "/"; }}>Sign out</Button><Button onClick={submit} disabled={updateProfile.isPending || name.length < 2} className="rounded-full bg-blue-600">{updateProfile.isPending ? "Saving…" : "Save profile"}</Button></div></div>
    </div>
    <div className="mt-6 max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 text-sm shadow-sm"><p className="font-semibold">Account information</p><dl className="mt-4 grid gap-4 sm:grid-cols-2"><div><dt className="text-xs text-slate-500">Account ID</dt><dd className="mt-1 font-medium">{user.openId}</dd></div><div><dt className="text-xs text-slate-500">Sign-in method</dt><dd className="mt-1 font-medium capitalize">{user.loginMethod || "Provider"}</dd></div><div><dt className="text-xs text-slate-500">Last signed in</dt><dd className="mt-1 font-medium">{new Date(user.lastSignedIn).toLocaleDateString()}</dd></div><div><dt className="text-xs text-slate-500">Role</dt><dd className="mt-1 font-medium capitalize">{user.role}</dd></div></dl></div>
  </div>;
}
