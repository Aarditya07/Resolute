import Link from "next/link";
import { notFound } from "next/navigation";
import CountUp from "@/components/CountUp";
import YearGrid from "@/components/YearGrid";
import { goals, journal } from "@/lib/mock";

export default function GoalPage({ params }: { params: { id: string } }) {
  const goal = goals.find((g) => g.id === params.id);
  if (!goal) notFound();
  const pct = Math.round((goal.done / goal.total) * 100);

  const stats = [
    { label: "Current streak", value: <><CountUp to={goal.streak} /> days</> },
    { label: "Completed", value: <><CountUp to={goal.done} /> of <CountUp to={goal.total} /></> },
    { label: "Of your target", value: <><CountUp to={pct} />%</> },
  ];

  return (
    <section className="space-y-6 pt-6">
      <Link href="/dashboard" className="text-sm font-medium text-ink/60">Back to my goals</Link>
      <div>
        <h1 className="font-display text-3xl font-bold">{goal.title}</h1>
        <p className="text-ink/60">{goal.target}</p>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="font-display text-2xl font-bold">{s.value}</p>
            <p className="text-sm text-ink/60">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-sm"><YearGrid /></div>

      <div>
        <h2 className="font-display text-xl font-semibold">Journal</h2>
        <ol className="mt-3 space-y-4 border-l-2 border-ink/15 pl-5">
          {journal.map((j) => (
            <li key={j.date}>
              <p className="text-sm text-ink/60">{j.date}, feeling {j.mood.toLowerCase()}</p>
              <p>{j.note}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}