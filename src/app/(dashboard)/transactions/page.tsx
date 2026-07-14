import Link from "next/link";
import { requireSession } from "@/lib/require-session";
import { getDistinctCategories, getTransactions } from "@/lib/data";
import { formatCurrency } from "@/lib/format";

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const session = await requireSession();
  if (!session) return null;

  const { category } = await searchParams;
  const [transactions, categories] = await Promise.all([
    getTransactions(session.user.id, { category }),
    getDistinctCategories(session.user.id),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Transactions</h1>

      <div className="flex flex-wrap gap-2">
        <FilterChip href="/transactions" active={!category} label="All" />
        {categories.map((c) => (
          <FilterChip key={c} href={`/transactions?category=${encodeURIComponent(c)}`} active={category === c} label={formatCategory(c)} />
        ))}
      </div>

      {transactions.length === 0 ? (
        <p className="text-sm text-[color:var(--ink-muted)]">No transactions yet. Link an account and sync to see activity here.</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-left text-xs uppercase text-[color:var(--ink-muted)] dark:border-zinc-800">
                <th className="px-4 py-2 font-medium">Date</th>
                <th className="px-4 py-2 font-medium">Description</th>
                <th className="px-4 py-2 font-medium">Account</th>
                <th className="px-4 py-2 font-medium">Category</th>
                <th className="px-4 py-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                  <td className="whitespace-nowrap px-4 py-3 text-[color:var(--ink-muted)]">
                    {new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(tx.date)}
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {tx.merchantName ?? tx.name}
                    {tx.pending && (
                      <span className="ml-2 rounded-full bg-[color:var(--status-warning)]/15 px-2 py-0.5 text-xs text-[color:var(--status-warning)]">
                        pending
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[color:var(--ink-muted)]">{tx.account.name}</td>
                  <td className="px-4 py-3 text-[color:var(--ink-muted)]">
                    {tx.category ? formatCategory(tx.category) : "—"}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatCurrency(-tx.amount, tx.isoCurrencyCode ?? "USD")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function FilterChip({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-3 py-1 text-xs font-medium ${
        active
          ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
          : "border-zinc-300 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
      }`}
    >
      {label}
    </Link>
  );
}

function formatCategory(category: string) {
  return category
    .toLowerCase()
    .split("_")
    .map((w) => w[0]?.toUpperCase() + w.slice(1))
    .join(" ");
}
