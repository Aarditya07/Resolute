"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { field, labelCls, primaryBtn } from "@/components/ui";

export default function NewCircle() {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const [pending, setPending] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Give your circle a name so friends know what they are joining.");
    setPending(true); setError("");
    try {
      const { data, error } = await createClient().from("circles").insert({name:name.trim()}).select("invite_code").single();
      if (error || !data) throw error ?? new Error("Circle not created");
      setCode(data.invite_code);
    } catch { setError("Could not create a circle. Please try again."); }
    finally { setPending(false); }
  }

  return (
    <section className="mx-auto mt-6 max-w-md rounded-2xl bg-white p-7 shadow-sm">
      <h1 className="font-display text-2xl font-bold">Create a circle</h1>
      {!code ? (
        <form onSubmit={create} className="mt-4 space-y-4">
          <div>
            <label htmlFor="name" className={labelCls}>Circle name</label>
            <input id="name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder="Hostel gang" />
            {error && <p role="alert" className="mt-1 text-sm text-spark">{error}</p>}
          </div>
          <button disabled={pending} className={primaryBtn+" disabled:opacity-50"}>{pending ? "Creating…" : "Create circle"}</button>
        </form>
      ) : (
        <div className="mt-4 space-y-4">
          <p>Your circle is ready. Send this code to your friends:</p>
          <p className="rounded-lg bg-mist px-3 py-3 text-center break-all text-base font-bold tracking-wide">{code}</p>
          <div className="flex items-center gap-4">
            <button onClick={async () => { try { await navigator.clipboard.writeText(code); setCopied(true); } catch { setError("Could not copy. Select and copy the code manually."); } }} className={primaryBtn}>
              {copied ? "Copied" : "Copy code"}
            </button>
            <Link href="/circles" className="text-sm font-medium">Go to circle</Link>
          </div>{error && <p role="alert" className="text-sm text-spark">{error}</p>}
        </div>
      )}
    </section>
  );
}
