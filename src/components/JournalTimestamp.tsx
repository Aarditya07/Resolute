"use client";
import { useEffect, useState } from "react";
import { journalTimestamp } from "@/lib/progress";

export default function JournalTimestamp({createdAt,timeZone}:{createdAt:string;timeZone?:string}) {
  const [deviceZone,setDeviceZone]=useState("UTC");
  useEffect(()=>{if(!timeZone)setDeviceZone(Intl.DateTimeFormat().resolvedOptions().timeZone);},[timeZone]);
  return <time dateTime={createdAt} className="block text-xs text-ink/60">{journalTimestamp(createdAt,timeZone??deviceZone)}</time>;
}
