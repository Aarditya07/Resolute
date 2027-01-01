import GoalForm from "@/components/GoalForm";
import { context, myCircles } from "@/lib/data";
export const dynamic = "force-dynamic";
export default async function NewGoal() {
  const ctx = await context();
  return <GoalForm today={ctx.today} circles={await myCircles(ctx)} />;
}
