"use client";
import { useState } from "react";
import Link from "next/link";
import { field, labelCls, primaryBtn } from "@/components/ui";

export default function NewCircle() {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Give your circle a name so friends know what they are joining.");
    setError("");
    setCode(`${name.trim().slice(0, 2).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`); // TODO: create on server
  }

  return (
    <section className="mx-auto mt-6 max-w-md rounded-2xl bg-white p-7 shadow-sm">
      <h1 className="font-display text-2xl font-bold">Create a circle</h1>
      {!code ? (
        <form onSubmit={create} className="mt-4 space-y-4">
          <div>
            <label htmlFor="name" className={labelCls}>Circle name</label>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder="Hostel gang" />
            {error && <p role="alert" className="mt-1 text-sm text-spark">{error}</p>}
          </div>
          <button className={primaryBtn}>Create circle</button>
        </form>
      ) : (
        <div className="mt-4 space-y-4">
          <p>Your circle is ready. Send this code to your friends:</p>
          <p className="rounded-lg bg-mist px-3 py-3 text-center text-xl font-bold tracking-wide">{code}</p>
          <div className="flex items-center gap-4">
            <button onClick={() => { navigator.clipboard.writeText(code); setCopied(true); }} className={primaryBtn}>
              {copied ? "Copied" : "Copy code"}
            </button>
            <Link href="/circles" className="text-sm font-medium">Go to circle</Link>
          </div>
        </div>
      )}
    </section>
  );
}
