"use client";
import MagicBento from "@/components/react-bits/MagicBento";
import { HugeiconsIcon } from "@hugeicons/react";
import { Target01Icon, FireIcon, TickDouble01Icon, Calendar03Icon } from "@hugeicons/core-free-icons";

export default function DashboardOverview({active, streak, streakUnit, completed, remaining}: {active:number;streak:number;streakUnit:string;completed:number;remaining:number}) {
  const stats = [
    {id:"active",label:"Active resolutions",value:active,icon:Target01Icon,color:"#12233F",hint:"Currently in progress"},
    {id:"streak",label:"Best current streak",value:streak,icon:FireIcon,color:"#B77912",hint:streakUnit},
    {id:"completed",label:"Targets reached",value:completed,icon:TickDouble01Icon,color:"#0E9F8E",hint:"Resolutions completed"},
    {id:"due",label:"Check-ins due",value:remaining,icon:Calendar03Icon,color:"#E8467C",hint:remaining?"Keep your momentum":"All caught up"},
  ];
  return <section aria-label="Resolution overview">
    <MagicBento theme="light" columns={4} rowHeight={145} gap={12} radius={18} glowColor="#E8467C" enableTilt={false} enableMagnetism={false} enableStars={false} intro={false}
      className="[--mb-ink:#12233F]" items={stats.map(s=>({id:s.id,content:<div className="flex h-full min-w-0 flex-col justify-between gap-2 text-ink">
        <div className="flex items-center gap-2 text-sm font-medium leading-tight"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-mist" style={{color:s.color}}><HugeiconsIcon icon={s.icon} size={19}/></span>{s.label}</div>
        <div><p className="font-display text-3xl font-bold tabular-nums" style={{color:s.color}}>{s.value}</p><p className="text-xs leading-tight text-ink/60">{s.hint}</p></div>
      </div>}))}/>
  </section>;
}
