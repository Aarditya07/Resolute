"use client";
import { useState } from "react";

export default function NudgeButton({ name }: { name: string }) {
  const [sent, setSent] = useState(false);
  return (
    <button
      onClick={() => setSent(true)}
      disabled={sent}
      className="rounded-full bg-mist px-3 py-1 text-xs font-semibold disabled:text-ink/50"
    >
      {sent ? `${name} nudged` : "Nudge"}
    </button>
  );
}
