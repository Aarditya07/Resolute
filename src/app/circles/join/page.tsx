"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { field, labelCls, primaryBtn } from "@/components/ui";

export default function JoinCircle() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const [pending, setPending] = useState(false);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return setError("Enter the code your friend sent you.");
    setPending(true); setError("");
    try {
      const {data,error} = await createClient().rpc("join_circle",{invite:code.trim()});
      if(error || !data) throw error ?? new Error("Invalid code");
      router.push(`/circles?circle=${data}`);router.refresh();
    } catch {setError("Could not join. Check the invite code and try again.");}
    finally {setPending(false);}
  }

  return (
    <form onSubmit={join} className="mx-auto mt-6 max-w-md space-y-4 rounded-2xl bg-white p-7 shadow-sm">
      <h1 className="font-display text-2xl font-bold">Join a circle</h1>
      <div>
        <label htmlFor="code" className={labelCls}>Invite code</label>
        <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className={field} placeholder="Paste invite code" required maxLength={64} />
        {error && <p role="alert" className="mt-1 text-sm text-spark">{error}</p>}
      </div>
      <button disabled={pending} className={primaryBtn+" disabled:opacity-50"}>{pending ? "Joining…" : "Join circle"}</button>
    </form>
  );
}
