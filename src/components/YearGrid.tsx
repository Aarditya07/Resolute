import { daysInYear, shiftDate } from "@/lib/progress";

// The landing-page preview retains its illustrative data. Account pages pass actual check-ins.
const cls = { done: "bg-done", missed: "bg-ink/15", future: "bg-ink/5" };
export default function YearGrid({ today = 40, year = 2027, dates }: { today?: number; year?: number; dates?: string[] }) {
  const completed = new Set(dates);
  const status = (i: number) =>
    i > today ? "future" : (dates ? completed.has(shiftDate(`${year}-01-01`,i)) : (i * 7919) % 10 < 7) ? "done" : "missed";
  return (
    <div className="overflow-x-auto pb-2" role="img" aria-label="Daily check-ins for the year so far">
      <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
        {Array.from({ length: daysInYear(year) }, (_, i) => (
          <span key={i} title={shiftDate(`${year}-01-01`,i)}
            className={`h-3 w-3 rounded-sm ${cls[status(i)]} ${i === today ? "ring-2 ring-spark" : ""}`} />
        ))}
      </div>
    </div>
  );
}
