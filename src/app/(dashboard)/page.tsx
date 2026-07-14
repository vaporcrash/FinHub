import { requireSession } from "@/lib/require-session";
import { getItemsWithAccounts, getNetWorthSummary } from "@/lib/data";
import { formatCurrency } from "@/lib/format";
import { LinkAccountButton } from "@/components/link-account-button";
import { SyncButton } from "@/components/sync-button";
import { DisconnectItemButton } from "@/components/disconnect-item-button";

const STATUS_STYLES: Record<string, string> = {
  active: "bg-[color:var(--status-good)]/15 text-[color:var(--status-good)]",
  requires_relink: "bg-[color:var(--status-warning)]/15 text-[color:var(--status-warning)]",
  error: "bg-[color:var(--status-critical)]/15 text-[color:var(--status-critical)]",
};

export default async function OverviewPage() {
  const session = await requireSession();
  if (!session) return null;
  const userId = session.user.id;

  const [{ assets, liabilities, netWorth, accounts }, items] = await Promise.all([
    getNetWorthSummary(userId),
    getItemsWithAccounts(userId),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Overview</h1>
        <div className="flex gap-2">
          <SyncButton />
          <LinkAccountButton />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="Net worth" value={netWorth} />
        <StatTile label="Assets" value={assets} />
        <StatTile label="Liabilities" value={-liabilities} />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Accounts</h2>
        {accounts.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-sm">
              <tbody>
                {accounts.map((account) => (
                  <tr
                    key={account.id}
                    className="border-b border-zinc-100 last:border-0 dark:border-zinc-800"
                  >
                    <td className="px-4 py-3 font-medium">{account.name}</td>
                    <td className="px-4 py-3 text-[color:var(--ink-muted)]">
                      {account.subtype ?? account.type}
                      {account.mask ? ` ••${account.mask}` : ""}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(account.currentBalance ?? 0, account.isoCurrencyCode ?? "USD")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Linked institutions</h2>
        {items.length === 0 ? (
          <p className="text-sm text-[color:var(--ink-muted)]">No institutions linked yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
              >
                <div className="flex items-center gap-3">
                  <span className="font-medium">{item.institutionName ?? "Unknown institution"}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      STATUS_STYLES[item.status] ?? ""
                    }`}
                  >
                    {item.status.replace("_", " ")}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  {item.status === "requires_relink" && <LinkAccountButton itemId={item.id} />}
                  <DisconnectItemButton itemId={item.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <p className="text-sm text-[color:var(--ink-muted)]">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{formatCurrency(value)}</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-sm text-[color:var(--ink-muted)] dark:border-zinc-700">
      No accounts linked yet. Click &ldquo;Link an account&rdquo; to connect your first bank via Plaid.
    </div>
  );
}
