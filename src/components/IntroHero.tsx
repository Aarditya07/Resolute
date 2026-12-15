"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import CircularText from "@/components/CircularText";
import CRTWarp from "@/components/CRTWarp";
import StrokeText from "@/components/StrokeText";

type Phase = "intro" | "burst" | "hero";

const KEY = "resolute-intro";
const STEPS = 12; // how many speed levels the scroll passes through
const COLORS = ["#F5B83D", "#E8467C", "#0E9F8E", "#ffffff"];
const PIECES = Array.from({ length: 32 }, (_, i) => {
  const angle = (i / 32) * Math.PI * 2 + (i % 3) * 0.12;
  return {
    x: Math.cos(angle),
    y: Math.sin(angle),
    reach: 0.28 + (((i * 37) % 10) / 10) * 0.3,
    color: COLORS[i % 4],
    spin: (i % 2 ? 1 : -1) * (180 + i * 11),
  };
});

const seen = () => {
  try {
    return !!sessionStorage.getItem(KEY);
  } catch {
    return false;
  }
};

export default function IntroHero() {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("intro");
  const [level, setLevel] = useState(0);
  const [size, setSize] = useState(320);
  const [headSize, setHeadSize] = useState(56);
  const progress = useRef(0);
  const locked = phase !== "hero";

  // Big circle that fits the screen
  useEffect(() => {
    const update = () => {
      setSize(Math.min(Math.min(window.innerWidth, window.innerHeight) * 0.92, 820));
      const room = Math.min(window.innerWidth - 40, 984); // width of the text column
      setHeadSize(Math.max(34, Math.min(110, Math.floor(room / 8.8))));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Skip the intro for reduced-motion users and for repeat visits in the same tab
  useEffect(() => {
    if (reduce || seen()) setPhase("hero");
  }, [reduce]);

  // Keep the page itself from scrolling for the whole intro AND the burst,
  // so a swipe that is still coasting can't scroll the page underneath.
  useEffect(() => {
    if (!locked) return;
    const html = document.documentElement;
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    window.scrollTo(0, 0);
    const stop = (e: Event) => e.preventDefault();
    window.addEventListener("wheel", stop, { passive: false });
    window.addEventListener("touchmove", stop, { passive: false });
    return () => {
      html.style.overflow = "";
      document.body.style.overflow = "";
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      window.scrollTo(0, 0); // always start the hero at the top
    };
  }, [locked]);

  // Scroll, swipe or arrow keys push the progress up
  useEffect(() => {
    if (phase !== "intro") return;

    const push = (amount: number) => {
      progress.current = Math.min(1, Math.max(0, progress.current + amount));
      setLevel(Math.round(progress.current * STEPS));
      if (progress.current >= 1) setPhase("burst");
    };
    let startY = 0;
    const onWheel = (e: WheelEvent) => push(e.deltaY / 1000);
    const onTouchStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0].clientY;
      push((startY - y) / 600);
      startY = y;
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("button")) return;
      if (["ArrowDown", "PageDown", " "].includes(e.key)) {
        e.preventDefault();
        push(0.12);
      }
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
    };
  }, [phase]);

  // After the burst, reveal the hero
  useEffect(() => {
    if (phase === "intro") return;
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    if (phase !== "burst") return;
    const t = setTimeout(() => setPhase("hero"), 1000);
    return () => clearTimeout(t);
  }, [phase]);

  const burst = phase === "burst";
  const headline = {
    strokeColor: "#F5B83D",
    fillColor: "#ffffff",
    strokeWidth: 1.6,
    fontSize: headSize,
    fontWeight: 800,
    fontFamily: "var(--font-display)",
    letterSpacing: -Math.round(headSize * 0.03),
    drawDuration: 1.4,
    shadow: true,
    className: "[&>svg]:mx-0", // keep the text left-aligned
  };
  const reveal = (delay: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: phase === "hero" ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
    transition: { duration: reduce ? 0 : 0.7, delay: reduce ? 0 : delay, ease: "easeOut" as const },
  });

  return (
    <>
      {/* Full-screen CRT background behind the whole page */}
      <div className="fixed inset-0 -z-10 bg-[#0A1226]" aria-hidden>
        {phase !== "intro" && (
          <CRTWarp
            color="#F5B83D"
            backgroundColor="#0A1226"
            brightness={0.85}
            dpr={1.25}
            fps={40}
            changeOnClick={false}
          />
        )}
      </div>
      <div className="fixed inset-0 -z-10 bg-black/40" aria-hidden />

      <AnimatePresence>
        {phase !== "hero" && (
          <motion.div
            key="intro"
            exit={{ opacity: 0, transition: { duration: 0.6 } }}
            role="dialog"
            aria-label="Intro"
            className="fixed inset-0 z-50 flex touch-none items-center justify-center overflow-hidden bg-black"
          >
            <button
              onClick={() => setPhase("hero")}
              className="absolute right-5 top-5 z-10 rounded-full border border-white/30 px-4 py-1.5 text-sm font-medium text-white"
            >
              Skip intro
            </button>

            <motion.div
              animate={burst ? { scale: 3.5, opacity: 0 } : { scale: 1 + level * 0.01, opacity: 1 }}
              transition={burst ? { duration: 0.8, ease: "easeIn" } : { duration: 0.2 }}
            >
              <CircularText
                text="new year? "
                repeat={3}
                size={size}
                fontSize={Math.round(size * 0.11)}
                fontWeight={800}
                color="#F5B83D"
                spinDuration={16 * 0.75 ** level}
                className="pointer-events-none font-display"
              />
            </motion.div>

            {burst && (
              <>
                <motion.div
                  className="absolute rounded-full"
                  style={{
                    width: size,
                    height: size,
                    background: "radial-gradient(circle, #F5B83D 0%, rgba(245,184,61,0) 65%)",
                  }}
                  initial={{ scale: 0, opacity: 0.9 }}
                  animate={{ scale: 3, opacity: 0 }}
                  transition={{ duration: 0.9, ease: "easeOut" }}
                />
                {PIECES.map((p, i) => (
                  <motion.span
                    key={i}
                    className="absolute h-3.5 w-2 rounded-sm"
                    style={{ background: p.color }}
                    initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
                    animate={{
                      x: p.x * p.reach * size * 1.6,
                      y: p.y * p.reach * size * 1.6,
                      opacity: 0,
                      rotate: p.spin,
                    }}
                    transition={{ duration: 0.9, ease: "easeOut" }}
                  />
                ))}
              </>
            )}

            {!burst && <p className="absolute bottom-8 text-sm text-white/60">Scroll or swipe to begin</p>}
          </motion.div>
        )}
      </AnimatePresence>

      <section className="flex min-h-[calc(100svh-1.5rem)] flex-col justify-center py-16">
        <h1 className="sr-only">New year, new resolution.</h1>
        <div aria-hidden className="flex flex-col gap-1">
          {phase === "hero" && (
            <>
              <StrokeText text="New year," {...headline} />
              <StrokeText text="new resolution." {...headline} />
            </>
          )}
        </div>
        <motion.p {...reveal(1.8)} className="mt-5 max-w-xl text-lg text-white/80">
          Resolute helps you set your goals for the year, reminds you to check in every day, tracks your progress, and
          lets you do it together with friends.
        </motion.p>
        <motion.div {...reveal(2.1)} className="mt-8">
          <Link
            href="/login"
            className="block rounded-full bg-sun px-8 py-4 text-center text-lg font-semibold text-ink sm:inline-block"
          >
            Sign in to get started
          </Link>
          <p className="mt-3 text-sm text-white/70">New here? Signing in creates your account.</p>
        </motion.div>
      </section>
    </>
  );
}