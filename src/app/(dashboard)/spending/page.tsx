import { requireSession } from "@/lib/require-session";
import { getMonthlySpendingTrend, getSpendingByCategory } from "@/lib/data";
import { SpendingByCategoryChart } from "@/components/charts/spending-by-category-chart";
import { MonthlyTrendChart } from "@/components/charts/monthly-trend-chart";

export default async function SpendingPage() {
  const session = await requireSession();
  if (!session) return null;

  const [byCategory, trend] = await Promise.all([
    getSpendingByCategory(session.user.id, 1),
    getMonthlySpendingTrend(session.user.id, 6),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">Spending</h1>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Last 6 months</h2>
        {trend.every((d) => d.amount === 0) ? (
          <EmptyState />
        ) : (
          <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
            <MonthlyTrendChart data={trend} />
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">By category (last 30 days)</h2>
        {byCategory.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
            <SpendingByCategoryChart data={byCategory} />
          </div>
        )}
      </section>
    </div>
  );
}

function EmptyState() {
  return (
    <p className="text-sm text-[color:var(--ink-muted)]">
      No spending data yet. Link an account and sync to see trends here.
    </p>
  );
}
