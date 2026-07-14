import { requireSession } from "@/lib/require-session";
import { getInvestmentSummary } from "@/lib/data";
import { formatCurrency } from "@/lib/format";
import { HoldingsChart } from "@/components/charts/holdings-chart";

export default async function InvestmentsPage() {
  const session = await requireSession();
  if (!session) return null;

  const { holdings, value, gain } = await getInvestmentSummary(session.user.id);
  const gainPct = value - gain !== 0 ? gain / (value - gain) : 0;

  const chartData = holdings
    .slice(0, 10)
    .map((h) => ({
      label: h.tickerSymbol ?? h.securityName ?? "Unknown",
      value: h.institutionValue ?? 0,
    }));

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">Investments</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
          <p className="text-sm text-[color:var(--ink-muted)]">Portfolio value</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{formatCurrency(value)}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
          <p className="text-sm text-[color:var(--ink-muted)]">Unrealized gain/loss</p>
          <p
            className="mt-1 text-2xl font-semibold tabular-nums"
            style={{ color: gain >= 0 ? "var(--status-good)" : "var(--status-critical)" }}
          >
            {formatCurrency(gain)} ({(gainPct * 100).toFixed(1)}%)
          </p>
        </div>
      </div>

      {holdings.length === 0 ? (
        <p className="text-sm text-[color:var(--ink-muted)]">
          No investment holdings yet. Link a brokerage account and sync to see performance here.
        </p>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-medium">Top holdings</h2>
            <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
              <HoldingsChart data={chartData} />
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-medium">All holdings</h2>
            <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 text-left text-xs uppercase text-[color:var(--ink-muted)] dark:border-zinc-800">
                    <th className="px-4 py-2 font-medium">Security</th>
                    <th className="px-4 py-2 font-medium">Account</th>
                    <th className="px-4 py-2 text-right font-medium">Qty</th>
                    <th className="px-4 py-2 text-right font-medium">Price</th>
                    <th className="px-4 py-2 text-right font-medium">Value</th>
                    <th className="px-4 py-2 text-right font-medium">Gain/Loss</th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((h) => {
                    const holdingGain = (h.institutionValue ?? 0) - (h.costBasis ?? 0);
                    return (
                      <tr key={h.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                        <td className="px-4 py-3 font-medium">
                          {h.tickerSymbol ?? h.securityName ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-[color:var(--ink-muted)]">{h.account.name}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{h.quantity}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatCurrency(h.institutionPrice ?? 0, h.isoCurrencyCode ?? "USD")}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatCurrency(h.institutionValue ?? 0, h.isoCurrencyCode ?? "USD")}
                        </td>
                        <td
                          className="px-4 py-3 text-right tabular-nums"
                          style={{ color: holdingGain >= 0 ? "var(--status-good)" : "var(--status-critical)" }}
                        >
                          {formatCurrency(holdingGain, h.isoCurrencyCode ?? "USD")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
