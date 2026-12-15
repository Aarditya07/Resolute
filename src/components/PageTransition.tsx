"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import MorphSlider, { type MorphItem } from "@/components/MorphSlider";

const HOME_ONLY = false; // true = only play when leaving the home page
const FADE = 300; // ms for the curtain to fade in and out
const MORPH_AT = 250; // ms before the melt starts
const PUSH_AT = 400; // ms before the next page loads under the curtain
const MIN_COVER = 1300; // ms the curtain stays up before it may lift
const GIVE_UP = 6000; // ms safety net if the next page never arrives

// MorphSlider morphs between images, so we paint two New Year style images on the fly.
function makeArt(stops: [string, string, string], seed: number) {
  const w = 1280;
  const h = 800;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d")!;
  const rand = (n: number) => {
    const x = Math.sin(seed * 97.1 + n * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };

  const base = g.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, stops[0]);
  base.addColorStop(1, stops[1]);
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);

  for (let i = 0; i < 6; i++) {
    const x = rand(i * 3) * w;
    const y = rand(i * 3 + 1) * h;
    const r = 160 + rand(i * 3 + 2) * 340;
    const glow = g.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, stops[2] + "bb");
    glow.addColorStop(1, stops[2] + "00");
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 160; i++) {
    g.globalAlpha = 0.25 + rand(100 + i) * 0.6;
    g.fillStyle = i % 4 === 0 ? stops[2] : "#ffffff";
    g.beginPath();
    g.arc(rand(200 + i) * w, rand(400 + i) * h, 1 + rand(600 + i) * 2.6, 0, Math.PI * 2);
    g.fill();
  }
  return canvas.toDataURL("image/jpeg", 0.9);
}

export default function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const [art, setArt] = useState<MorphItem[] | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const [ready, setReady] = useState(false);
  const overlay = useRef<HTMLDivElement>(null);
  const artRef = useRef<MorphItem[] | null>(null);
  const timers = useRef<number[]>([]);
  const busy = useRef(false);

  // Paint the two images shortly after load (skipped if WebGL isn't available)
  useEffect(() => {
    const id = window.setTimeout(() => {
      const probe = document.createElement("canvas");
      if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return;
      const items = [
        { image: makeArt(["#0A1226", "#1B2A5A", "#F5B83D"], 1) },
        { image: makeArt(["#12233F", "#3B1236", "#E8467C"], 2) },
      ];
      artRef.current = items;
      setArt(items);
    }, 800);
    return () => window.clearTimeout(id);
  }, []);

  const finish = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setShown(false);
    timers.current.push(
      window.setTimeout(() => {
        setTarget(null);
        busy.current = false;
      }, FADE + 50)
    );
  }, []);

  const run = useCallback(
    (href: string) => {
      busy.current = true;
      setReady(false);
      setShown(false);
      setTarget(href);
      const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
      requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      at(MORPH_AT, () =>
        overlay.current?.querySelector<HTMLButtonElement>('button[aria-label="Next slide"]')?.click()
      );
      at(PUSH_AT, () => router.push(href));
      at(MIN_COVER, () => setReady(true));
      at(GIVE_UP, finish);
    },
    [router, finish]
  );

  // Lift the curtain once the new page is here and the melt has finished
  useEffect(() => {
    if (!target || !ready) return;
    if (pathname === target.split(/[?#]/)[0]) finish();
  }, [pathname, target, ready, finish]);

  // Catch clicks on internal links (all <Link>s in the app)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      if (a.target === "_blank" || a.hasAttribute("download")) return;
      if (href.split(/[?#]/)[0] === window.location.pathname) return;
      if (HOME_ONLY && window.location.pathname !== "/") return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (busy.current) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (!artRef.current) return; // images not ready, use normal navigation
      e.preventDefault();
      e.stopPropagation();
      run(href);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [run]);

  if (!target || !art) return null;

  return (
    <div
      ref={overlay}
      aria-hidden
      className={`fixed inset-0 z-[60] bg-[#0A1226] transition-opacity duration-300 [&_button]:hidden ${
        shown ? "opacity-100" : "opacity-0"
      }`}
    >
      <MorphSlider
        items={art}
        transition="melt"
        duration={0.9}
        radius={0}
        overlayColor="#0A1226"
        showCaptions={false}
        showIndicators={false}
      />
    </div>
  );
}