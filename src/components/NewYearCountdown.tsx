"use client";

import { useEffect, useState } from "react";
import CountUp from "@/components/CountUp";

// Time left until 1 January of next year, in the visitor's own time zone
function read(now: Date) {
  const year = now.getFullYear();
  const seconds = Math.max(0, Math.floor((new Date(year + 1, 0, 1).getTime() - now.getTime()) / 1000));
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor((seconds % 86400) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
    newYearDay: now.getMonth() === 0 && now.getDate() === 1,
  };
}

type Left = ReturnType<typeof read>;

function Tile({
  value,
  label,
  ready,
  duration,
  pad = false,
}: {
  value: number;
  label: string;
  ready: boolean;
  duration: number;
  pad?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-white/10 px-2 py-4 sm:p-5">
      <p className="font-display text-4xl font-bold text-sun sm:text-6xl">
        <CountUp to={value} mode="roll" duration={duration} startWhen={ready} prefix={pad && value < 10 ? "0" : ""} />
      </p>
      <p className="mt-1 text-xs uppercase tracking-wide text-white/60 sm:text-sm">{label}</p>
    </div>
  );
}

export default function NewYearCountdown() {
  const [left, setLeft] = useState<Left | null>(null);

  useEffect(() => {
    const tick = () => setLeft(read(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const ready = left !== null;
  const v = left ?? { days: 0, hours: 0, minutes: 0, seconds: 0, newYearDay: false };

  return (
    <section className="rounded-3xl border border-white/15 bg-black/30 p-6 text-center text-white backdrop-blur sm:p-10">
      <h2 className="font-display text-2xl font-bold sm:text-3xl">
        {v.newYearDay ? "Happy New Year!" : "Countdown to the next New Year"}
      </h2>
      <div className="mt-6 grid grid-cols-4 gap-2 sm:gap-4">
        <Tile value={v.days} label="Days" ready={ready} duration={1.6} />
        <Tile value={v.hours} label="Hours" ready={ready} duration={1.6} pad />
        <Tile value={v.minutes} label="Minutes" ready={ready} duration={1.6} pad />
        <Tile value={v.seconds} label="Seconds" ready={ready} duration={0.45} pad />
      </div>
      <p className="mt-6 text-white/70">
        {v.newYearDay
          ? "Time to start on your resolutions."
          : "That is how long you have to decide what your year is about."}
      </p>
    </section>
  );
}