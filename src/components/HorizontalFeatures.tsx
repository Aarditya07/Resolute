"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import CountUp from "@/components/CountUp";
import YearGrid from "@/components/YearGrid";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

const card =
  "flex h-[62svh] shrink-0 flex-col justify-between rounded-3xl bg-white p-7 shadow-sm lg:p-10";

const panels: { title: string; text: string; visual: ReactNode }[] = [
  {
    title: "Set your resolutions",
    text: "Turn “get fit” or “read more” into real goals, each with a target, an end date, and a daily or weekly check-in.",
    visual: (
      <div className="flex flex-wrap gap-2">
        {["Read 20 books", "Run 3 times a week", "Solve 1 DSA problem daily"].map((g) => (
          <span key={g} className="rounded-full bg-mist px-4 py-2 text-sm font-medium">{g}</span>
        ))}
      </div>
    ),
  },
  {
    title: "Check in and write it down",
    text: "Tap once when you do the thing. Add a short note on how it went, and watch your streak and progress build up.",
    visual: (
      <div className="space-y-3">
        <span className="inline-block rounded-full bg-done px-5 py-2 text-sm font-semibold text-white">Done today</span>
        <p className="rounded-xl bg-mist p-3 text-sm">Finished chapter 3. Reading before bed works better than in the morning.</p>
      </div>
    ),
  },
  {
    title: "Do it with friends",
    text: "Join a circle, take on the same challenge together, share your progress, and nudge each other when someone goes quiet.",
    visual: (
      <div className="flex items-center">
        {["R", "K", "M", "Y"].map((c, i) => (
          <span
            key={c}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-ink font-semibold text-white ring-2 ring-white"
            style={{ marginLeft: i ? "-0.5rem" : 0 }}
          >
            {c}
          </span>
        ))}
        <span className="ml-4 rounded-full bg-mist px-4 py-2 text-sm font-medium">Nudge Meera</span>
      </div>
    ),
  },
];

export default function HorizontalFeatures() {
  const rootRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    const bar = barRef.current;
    if (!root || !track) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      root.style.overflowX = "hidden"; // the page scroll drives the sideways motion
      const distance = () => Math.max(0, track.scrollWidth - root.clientWidth);
      const tween = gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: () => "+=" + distance(),
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (bar) bar.style.transform = `scaleX(${self.progress})`;
          },
        },
      });
      return () => {
        root.style.overflowX = "";
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });

    // Re-measure when the page above changes height (fonts, headline, etc.)
    let timer = 0;
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    });
    observer.observe(document.body);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      mm.revert();
    };
  }, []);

  return (
    <div className="ml-[calc(50%_-_50vw)] mt-16 w-screen">
      <section ref={rootRef} className="relative h-[100svh] overflow-x-auto" aria-label="What Resolute does">
        <div ref={trackRef} className="flex h-full w-max items-center gap-6 px-[7vw]">
          <div className={`${card} w-[88vw] lg:w-[66vw]`}>
            <div>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">Your whole year at a glance</h2>
              <p className="mt-3 text-lg text-ink/70">
                Every check-in fills one square. Watch the year turn from grey to teal.
              </p>
            </div>
            <YearGrid />
            <p className="text-sm font-medium text-ink/60">
              <CountUp to={365} duration={1.6} /> days, one square each.
            </p>
          </div>

          {panels.map((p) => (
            <div key={p.title} className={`${card} w-[82vw] sm:w-[52vw] lg:w-[36vw]`}>
              <h2 className="font-display text-3xl font-bold sm:text-4xl">{p.title}</h2>
              <p className="text-lg text-ink/70">{p.text}</p>
              {p.visual}
            </div>
          ))}
        </div>

        <div className="absolute bottom-8 left-[7vw] right-[7vw] h-1 rounded bg-white/20">
          <div ref={barRef} className="h-full origin-left rounded bg-sun" style={{ transform: "scaleX(0)" }} />
        </div>
      </section>
    </div>
  );
}