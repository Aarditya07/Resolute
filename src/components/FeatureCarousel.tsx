"use client";

import { useEffect, useState, type ReactNode } from "react";
import Carousel from "@/components/Carousel";
import CountUp from "@/components/CountUp";

function Body({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col justify-between gap-4 p-6">
      <div>
        <h3 className="font-display text-2xl font-bold leading-tight">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-white/65">{text}</p>
      </div>
      {children}
    </div>
  );
}

// A small year of squares: teal = checked in, grey = missed, faint = still to come
function MiniYear() {
  return (
    <div className="grid auto-cols-fr grid-flow-col grid-rows-7 gap-1">
      {Array.from({ length: 84 }, (_, i) => (
        <span
          key={i}
          className={`aspect-square rounded-sm ${
            i > 58 ? "bg-white/10" : (i * 7919) % 10 < 7 ? "bg-done" : "bg-white/20"
          }`}
        />
      ))}
    </div>
  );
}

const ITEMS = [
  <Body
    key="year"
    title="Your whole year at a glance"
    text="Every check-in fills one square. Watch the year turn from grey to teal."
  >
    <div className="space-y-3">
      <MiniYear />
      <p className="text-sm text-white/65">
        <CountUp to={365} duration={1.6} /> days, one square each.
      </p>
    </div>
  </Body>,
  <Body
    key="set"
    title="Set your resolutions"
    text="Turn “get fit” or “read more” into real goals, each with a target, an end date, and a daily or weekly check-in."
  >
    <div className="flex flex-wrap gap-2">
      {["Read 20 books", "Run 3 times a week", "Solve 1 DSA problem daily"].map((g) => (
        <span key={g} className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium">{g}</span>
      ))}
    </div>
  </Body>,
  <Body
    key="check"
    title="Check in and write it down"
    text="Tap once when you do the thing. Add a short note on how it went, and watch your streak and progress build up."
  >
    <div className="space-y-2">
      <span className="inline-block rounded-full bg-done px-4 py-1.5 text-xs font-semibold text-white">Done today</span>
      <p className="rounded-xl bg-white/10 p-3 text-xs leading-relaxed">
        Finished chapter 3. Reading before bed works better than in the morning.
      </p>
    </div>
  </Body>,
  <Body
    key="remind"
    title="Get reminded before you slip"
    text="A daily nudge at the time you choose, a heads-up when a streak is at risk, and a weekly summary of how you did."
  >
    <p className="rounded-xl bg-white/10 p-3 text-xs leading-relaxed">
      <span className="font-semibold">Resolute</span>
      <br />
      Time to check in. Your streak is on the line.
    </p>
  </Body>,
  <Body
    key="friends"
    title="Do it with friends"
    text="Join a circle, take on the same challenge together, share your progress, and nudge each other when someone goes quiet."
  >
    <div className="flex items-center">
      {["R", "K", "M", "Y"].map((c, i) => (
        <span
          key={c}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-sun font-semibold text-ink ring-2 ring-[#27242f]"
          style={{ marginLeft: i ? "-0.5rem" : 0 }}
        >
          {c}
        </span>
      ))}
      <span className="ml-4 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium">Nudge Meera</span>
    </div>
  </Body>,
];

export default function FeatureCarousel() {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return (
    <section className="mt-24" aria-label="What Resolute does">
      <h2 className="text-center font-display text-3xl font-bold text-white sm:text-4xl">
        Everything you need to keep going
      </h2>
      <div className="mt-10">
        <Carousel
          items={ITEMS}
          baseWidth={720}
          aspectRatio={compact ? 0.8 : 1.15}
          peek={compact ? 28 : 120}
          gap={16}
          radius={24}
          frame={false}
          effect="scale"
          indicator="dots"
          arrows
          loop
          autoplay
          autoplayDelay={5000}
          pauseOnHover
          theme="dark"
          className="mx-auto"
        />
      </div>
    </section>
  );
}