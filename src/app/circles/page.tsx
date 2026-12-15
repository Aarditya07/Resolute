import Link from "next/link";
import CountUp from "@/components/CountUp";
import NudgeButton from "@/components/NudgeButton";
import { board, circle, feed, sharedGoal } from "@/lib/mock";

export default function Circles() {
  return (
    <section className="pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">{circle.name}</h1>
          <p className="text-ink/60">{circle.members.join(", ")}</p>
        </div>
        <div className="flex gap-2 text-sm font-semibold">
          <Link href="/circles/join" className="rounded-full border-2 border-ink/20 px-4 py-2">Join a circle</Link>
          <Link href="/circles/new" className="rounded-full bg-ink px-4 py-2 text-white">Create a circle</Link>
        </div>
      </div>

      <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-display text-xl font-semibold">{sharedGoal.title}</h2>
        <p className="text-sm text-ink/60">Everyone in the circle is doing this together. {sharedGoal.ends}.</p>
        <ul className="mt-4 space-y-3">
          {sharedGoal.members.map((m) => (
            <li key={m.name}>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{m.name}</span>
                <span className="flex items-center gap-3">
                  <CountUp to={m.done} duration={1.2} /> of <CountUp to={sharedGoal.total} duration={1.2} />
                  {m.name !== "You" && m.done < 15 && <NudgeButton name={m.name} />}
                </span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-ink/10">
                <div className="h-full rounded-full bg-done" style={{ width: `${(m.done / sharedGoal.total) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[2fr_1fr]">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold">Latest check-ins</h2>
          {feed.map((f, i) => (
            <article key={i} className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-sm"><b>{f.who}</b> checked in on {f.goal} <span className="text-ink/50">· {f.when}</span></p>
              <p className="mt-1">{f.note}</p>
              <div className="mt-3 flex gap-2 text-sm">
                <button className="rounded-full bg-mist px-3 py-1">Cheer</button>
                <button className="rounded-full bg-mist px-3 py-1">Comment</button>
              </div>
            </article>
          ))}
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <h2 className="font-display text-lg font-semibold">Streaks</h2>
            <ol className="mt-2 space-y-1 text-sm">
              {board.map((b) => (
                <li key={b.name} className="flex justify-between"><span>{b.name}</span><b><CountUp to={b.streak} duration={1.2} /> days</b></li>
              ))}
            </ol>
          </div>
          <div className="rounded-2xl bg-ink p-4 text-white">
            <h2 className="font-display text-lg font-semibold">Invite a friend</h2>
            <p className="mt-1 text-sm text-white/70">Share this code to add them to the circle.</p>
            <p className="mt-2 rounded-lg bg-white/10 px-3 py-2 text-center font-semibold tracking-wide">{circle.code}</p>
          </div>
        </aside>
      </div>
    </section>
  );
}