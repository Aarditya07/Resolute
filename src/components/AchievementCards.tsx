"use client";
import { useEffect, useState } from "react";
import {useReducedMotion} from "motion/react";
import HoloCard from "@/components/react-bits/HoloCard";
import type { getAchievements } from "@/lib/progress";

type Achievement = ReturnType<typeof getAchievements>[number];
/** Original Resolute artwork, painted locally; never fetched from a third-party server. */
function cardArt(a:Achievement, earned:boolean) {
  const canvas=document.createElement("canvas");canvas.width=504;canvas.height=704;
  const ctx=canvas.getContext("2d");if(!ctx)return "";
  const bg=ctx.createLinearGradient(0,0,504,704);bg.addColorStop(0,"#12233F");bg.addColorStop(1,"#091323");ctx.fillStyle=bg;ctx.fillRect(0,0,504,704);
  const accent=earned?a.color:"#7E8A9B";
  ctx.strokeStyle=accent;ctx.lineWidth=3;ctx.strokeRect(22,22,460,660);ctx.globalAlpha=.18;
  for(let i=0;i<15;i++){ctx.beginPath();ctx.ellipse(252,290,42+i*14,54+i*15,Math.PI/5,0,Math.PI*2);ctx.stroke();}
  ctx.globalAlpha=1;ctx.fillStyle=accent;ctx.textAlign="center";ctx.font="bold 24px sans-serif";ctx.fillText("RESOLUTE",252,78);
  ctx.beginPath();ctx.arc(252,285,108,0,Math.PI*2);ctx.fillStyle="#12233F";ctx.fill();ctx.strokeStyle=accent;ctx.lineWidth=5;ctx.stroke();
  // A four-point compass star with a smaller centre diamond.
  ctx.fillStyle=accent;ctx.beginPath();[[252,175],[274,262],[355,285],[274,308],[252,395],[230,308],[149,285],[230,262]].forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
  ctx.fillStyle="#EAF2FA";ctx.font="bold 42px sans-serif";ctx.fillText(a.title,252,488,445);
  ctx.fillStyle=accent;ctx.font="bold 22px sans-serif";ctx.fillText(earned?"ACHIEVEMENT UNLOCKED":"LOCKED",252,552);
  ctx.fillStyle="#D9E4F2";ctx.font="24px sans-serif";ctx.fillText(a.description,252,615,430);
  return canvas.toDataURL("image/png");
}
function Milestone({achievement:a}: {achievement:Achievement}) {
  const earned=a.progress>=a.target;
  const reduce=useReducedMotion();
  const [image,setImage]=useState("");
  useEffect(()=>{setImage(cardArt(a,earned));},[a.color,a.description,a.title,earned,a]);
  return <li className="min-w-0 rounded-2xl bg-white p-3 shadow-sm sm:p-4">
    <div className="mx-auto max-w-[170px]">
      {image?<HoloCard image={image} alt={`${a.title} — ${earned?"unlocked":"locked"}`} preset={a.id==="thirty-days"?"gold":"stars"} foilColor={a.color} intensity={earned ? .55 : .15} edgeSparkle={earned ? .7 : 0} idle={false} width={170} radius={12} tiltMax={reduce?0:earned?12:5} shadow={false}/>:<div className="aspect-[63/88] w-full rounded-xl bg-ink" aria-hidden="true"/>}
    </div>
    <h3 className="mt-3 font-display text-sm font-bold sm:text-base">{a.title}</h3>
    <p className="mt-1 text-xs leading-snug text-ink/60">{a.description}</p>
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-label={a.title+" progress"} aria-valuemin={0} aria-valuemax={a.target} aria-valuenow={Math.min(a.progress,a.target)}><div className="h-full rounded-full" style={{width:`${Math.min(100,a.progress/a.target*100)}%`,background:earned?a.color:"#9CAABC"}}/></div>
    <p className="mt-1 text-xs font-medium" style={{color:earned?"#087E70":"#526176"}}>{earned?"Unlocked":`${Math.min(a.progress,a.target)} / ${a.target}`}</p>
  </li>;
}
export default function AchievementCards({achievements}:{achievements:Achievement[]}) {
  return <section aria-label="Achievements" className="space-y-3">
    <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-display text-xl font-bold">Achievements</h2><p className="text-sm text-ink/60">{achievements.filter(a=>a.progress>=a.target).length} of {achievements.length} unlocked</p></div>
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">{achievements.map(a=><Milestone key={a.id} achievement={a}/>)}</ul>
    <p className="text-xs text-ink/60">Milestones reflect your saved check-ins and best historical streaks.</p>
  </section>;
}
