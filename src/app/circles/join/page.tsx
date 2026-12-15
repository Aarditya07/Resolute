"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { field, labelCls, primaryBtn } from "@/components/ui";

export default function JoinCircle() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  function join(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return setError("Enter the code your friend sent you.");
    router.push("/circles"); // TODO: look up the code on the server
  }

  return (
    <form onSubmit={join} className="mx-auto mt-6 max-w-md space-y-4 rounded-2xl bg-white p-7 shadow-sm">
      <h1 className="font-display text-2xl font-bold">Join a circle</h1>
      <div>
        <label htmlFor="code" className={labelCls}>Invite code</label>
        <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className={field} placeholder="HG-4821" />
        {error && <p role="alert" className="mt-1 text-sm text-spark">{error}</p>}
      </div>
      <button className={primaryBtn}>Join circle</button>
    </form>
  );
}
