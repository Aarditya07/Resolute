import Link from "next/link";
import CountUp from "@/components/CountUp";
import GoalCard from "@/components/GoalCard";
import YearGrid from "@/components/YearGrid";
import { goals } from "@/lib/mock";

export default function Dashboard() {
  return (
    <section className="space-y-8 pt-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Your 2027</h1>
          <p className="text-ink/60">Day <CountUp to={41} duration={1.2} /> of <CountUp to={365} duration={1.2} />. You have <CountUp to={2} duration={1.2} /> check-ins left today.</p>
        </div>
        <Link href="/goals/new" className="shrink-0 rounded-full bg-spark px-5 py-2.5 font-semibold text-white">New resolution</Link>
      </div>
      <div className="rounded-2xl bg-white p-5 shadow-sm"><YearGrid /></div>
      <div className="grid gap-4 md:grid-cols-2">
        {goals.map((g) => <GoalCard key={g.id} goal={g} />)}
      </div>
    </section>
  );
}