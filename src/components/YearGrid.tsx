// One square per day of the year. Teal = checked in, grey = missed, pink ring = today.
const cls = { done: "bg-done", missed: "bg-ink/15", future: "bg-ink/5" };

export default function YearGrid({ today = 40 }: { today?: number }) {
  const status = (i: number) =>
    i > today ? "future" : (i * 7919) % 10 < 7 ? "done" : "missed"; // fake data for now

  return (
    <div className="overflow-x-auto pb-2" role="img" aria-label="Daily check-ins for the year so far">
      <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
        {Array.from({ length: 365 }, (_, i) => (
          <span
            key={i}
            className={`h-3 w-3 rounded-sm ${cls[status(i)]} ${i === today ? "ring-2 ring-spark" : ""}`}
          />
        ))}
      </div>
    </div>
  );
}
