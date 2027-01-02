"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const Lanyard = dynamic(() => import("@/components/react-bits/Lanyard"), { ssr: false });
const developer = {
  name: "Aaryan Aditya",
  email: "aaryanaditya217@gmail.com",
  instagram: "@aareyean",
  linkedin: "https://www.linkedin.com/in/aaryan-aditya-9a9234395",
  github: "https://github.com/Aarditya07",
};

/** Custom artwork on both faces of the actual 3D badge, without a photo or logo. */
function paintDeveloperFace(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  ctx.scale(width / 1024, height / 1440);
  ctx.fillStyle = "#12233F";
  ctx.fillRect(0, 0, 1024, 1440);
  ctx.fillStyle = "#F5B83D";
  ctx.fillRect(74, 191, 92, 13);
  ctx.fillStyle = "#F5B83D";
  ctx.font = "600 48px Arial, sans-serif";
  ctx.fillText("Developed by", 74, 270);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 130px Arial, sans-serif";
  ctx.fillText("Aaryan", 68, 404);
  ctx.fillText("Aditya", 68, 530);
  ctx.strokeStyle = "#66758D";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(74, 590);
  ctx.lineTo(950, 590);
  ctx.stroke();
  const contact = (label: string, lines: string[], top: number) => {
    ctx.fillStyle = "#F5B83D";
    ctx.font = "bold 38px Arial, sans-serif";
    ctx.fillText(label, 74, top);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "500 49px Arial, sans-serif";
    lines.forEach((line, index) => {
      ctx.fillText(line, 74, top + 59 + 54 * index, 876);
    });
  };
  contact("EMAIL", [developer.email], 668);
  contact("INSTAGRAM", [developer.instagram], 824);
  contact("LINKEDIN", ["https://www.linkedin.com/in/", "aaryan-aditya-9a9234395"], 980);
  contact("GITHUB", ["github.com/Aarditya07"], 1190);
  ctx.restore();
}

/** Always-visible static badge for reduced-motion, loading and no-WebGL devices. */
function StaticBadge() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col items-center overflow-hidden">
      <div className="h-[16%] w-8 bg-ink shadow-inner" />
      <div className="relative h-3 w-10 rounded-sm border border-[#8d96a6] bg-gradient-to-b from-white to-[#657181]" />
      <div className="h-5 w-5 rounded-full border-4 border-[#aab2be]" />
      <div className="relative -mt-1 flex aspect-[1.6/2.25] h-[67%] max-w-[80%] flex-col rounded-[14px] border border-white/20 bg-ink px-[5%] pb-3 pt-7 text-white shadow-[0_14px_35px_rgba(18,35,63,.25)]">
        <div className="absolute left-1/2 top-2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-mist/80" />
        <div className="mb-2 h-0.5 w-5 bg-sun" />
        <p className="text-[10px] font-semibold text-sun sm:text-xs">Developed by</p>
        <p className="font-display text-2xl font-black leading-none tracking-tight sm:text-3xl">Aaryan<br/>Aditya</p>
        <div className="mt-2 space-y-1.5 border-t border-white/25 pt-2 text-[10px] leading-tight sm:text-[11px]">
          <p><span className="block text-[9px] font-bold text-sun">EMAIL</span>{developer.email}</p>
          <p><span className="block text-[9px] font-bold text-sun">INSTAGRAM</span>{developer.instagram}</p>
          <p><span className="block text-[9px] font-bold text-sun">LINKEDIN</span>https://www.linkedin.com/in/<br/>aaryan-aditya-9a9234395</p>
          <p><span className="block text-[9px] font-bold text-sun">GITHUB</span>github.com/Aarditya07</p>
        </div>
      </div>
    </div>
  );
}

export default function DeveloperLanyard() {
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let nearby = false;
    const update = () => {
      const enabled = nearby && !media.matches;
      setActive(enabled);
      if (!enabled) setReady(false);
    };
    const observer = new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      update();
    }, { rootMargin: "250px" });
    observer.observe(element);
    media.addEventListener("change", update);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", update);
    };
  }, []);

  return (
    <footer aria-label="Developer credits" className="mt-16 overflow-hidden rounded-3xl border border-ink/10 bg-white/80 sm:mt-24">
      <div className="grid items-center md:grid-cols-[1fr_1fr]">
        <div ref={stage} className="relative h-[390px] w-full overflow-hidden bg-gradient-to-b from-mist via-mist/70 to-transparent sm:h-[450px] md:order-2 md:bg-gradient-to-l" aria-hidden="true">
          {!ready && <StaticBadge />}
          {active && (
            <div className={`absolute inset-0 ${ready ? "opacity-100" : "opacity-0"}`}>
              <Lanyard
                drawFace={paintDeveloperFace}
                onReady={setReady}
                cardColor="#12233F"
                strapColor="#12233F"
                strapWidth={0.8}
                finish="matte"
                metal="silver"
                size={0.68}
                strapLength={0.27}
                cornerRadius={0.27}
                damping={0.7}
                breeze={0}
                intro={false}
              />
            </div>
          )}
        </div>
        <div className="px-7 pb-9 pt-2 sm:px-10 md:order-1 md:py-12">
          <p className="text-sm font-semibold text-ink/60">Developed by</p>
          <h2 className="mt-1 font-display text-4xl font-bold tracking-tight text-ink">Aaryan Aditya</h2>
          <dl className="mt-7 space-y-4 text-sm sm:text-base">
            <div>
              <dt className="text-xs font-semibold text-ink/60">Email</dt>
              <dd><a className="break-all font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:text-spark" href={`mailto:${developer.email}`}>{developer.email}</a></dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink/60">Instagram</dt>
              <dd><a className="font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:text-spark" href="https://www.instagram.com/aareyean/" target="_blank" rel="noopener noreferrer">{developer.instagram}</a></dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink/60">LinkedIn</dt>
              <dd><a className="break-all font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:text-spark" href={developer.linkedin} target="_blank" rel="noopener noreferrer">aaryan-aditya-9a9234395</a></dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-ink/60">GitHub</dt>
              <dd><a className="break-all font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:text-spark" href={developer.github} target="_blank" rel="noopener noreferrer">Aarditya07</a></dd>
            </div>
          </dl>
          {ready && <p className="mt-7 text-xs text-ink/50">Drag the badge or tap it to flip.</p>}
        </div>
      </div>
    </footer>
  );
}
