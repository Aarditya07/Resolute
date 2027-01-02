"use client";
import { useEffect, useState } from "react";
import { journalTimestamp } from "@/lib/progress";

export default function JournalTimestamp({createdAt,timeZone}:{createdAt:string;timeZone?:string}) {
  // ICU timezone abbreviations can differ between the server and a browser.
  // Hydrate a deterministic UTC value, then render the user's local format.
  const [mounted,setMounted]=useState(false);
  useEffect(()=>setMounted(true),[]);
  const label=mounted?journalTimestamp(createdAt,timeZone??Intl.DateTimeFormat().resolvedOptions().timeZone):new Date(createdAt).toISOString().slice(0,16).replace("T"," ")+" UTC";
  return <time dateTime={createdAt} className="block text-xs text-ink/60">{label}</time>;
}
