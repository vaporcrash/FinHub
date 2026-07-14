import "server-only";
import { prisma } from "@/lib/prisma";

const LIABILITY_TYPES = new Set(["credit", "loan"]);

export async function getItemsWithAccounts(userId: string) {
  return prisma.item.findMany({
    where: { userId },
    include: { accounts: true },
    orderBy: { createdAt: "asc" },
  });
}

export async function getNetWorthSummary(userId: string) {
  const accounts = await prisma.finAccount.findMany({
    where: { item: { userId } },
  });

  let assets = 0;
  let liabilities = 0;
  for (const account of accounts) {
    const balance = account.currentBalance ?? 0;
    if (LIABILITY_TYPES.has(account.type)) {
      liabilities += balance;
    } else {
      assets += balance;
    }
  }

  return { assets, liabilities, netWorth: assets - liabilities, accounts };
}

export async function getTransactions(
  userId: string,
  { category, limit = 100 }: { category?: string; limit?: number } = {}
) {
  return prisma.transaction.findMany({
    where: {
      account: { item: { userId } },
      ...(category ? { category } : {}),
    },
    include: { account: true },
    orderBy: { date: "desc" },
    take: limit,
  });
}

export async function getDistinctCategories(userId: string) {
  const rows = await prisma.transaction.findMany({
    where: { account: { item: { userId } }, category: { not: null } },
    select: { category: true },
    distinct: ["category"],
  });
  return rows.map((r) => r.category as string).sort();
}

export async function getSpendingByCategory(userId: string, monthsBack = 1) {
  const since = new Date();
  since.setMonth(since.getMonth() - monthsBack);

  const transactions = await prisma.transaction.findMany({
    where: {
      account: { item: { userId } },
      date: { gte: since },
      pending: false,
      amount: { gt: 0 }, // Plaid convention: positive = money out
    },
    select: { amount: true, category: true },
  });

  const totals = new Map<string, number>();
  for (const tx of transactions) {
    const key = tx.category ?? "Uncategorized";
    totals.set(key, (totals.get(key) ?? 0) + tx.amount);
  }

  return Array.from(totals, ([category, amount]) => ({ category, amount })).sort(
    (a, b) => b.amount - a.amount
  );
}

export async function getMonthlySpendingTrend(userId: string, months = 6) {
  const since = new Date();
  since.setMonth(since.getMonth() - months);
  since.setDate(1);

  const transactions = await prisma.transaction.findMany({
    where: {
      account: { item: { userId } },
      date: { gte: since },
      pending: false,
      amount: { gt: 0 },
    },
    select: { amount: true, date: true },
  });

  const totals = new Map<string, number>();
  for (const tx of transactions) {
    const key = `${tx.date.getFullYear()}-${String(tx.date.getMonth() + 1).padStart(2, "0")}`;
    totals.set(key, (totals.get(key) ?? 0) + tx.amount);
  }

  const result: { month: string; amount: number }[] = [];
  const cursor = new Date(since);
  const now = new Date();
  while (cursor <= now) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
    result.push({ month: key, amount: totals.get(key) ?? 0 });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return result;
}

export async function getHoldings(userId: string) {
  return prisma.holding.findMany({
    where: { account: { item: { userId } } },
    include: { account: true },
    orderBy: { institutionValue: "desc" },
  });
}

export async function getInvestmentSummary(userId: string) {
  const holdings = await getHoldings(userId);
  const value = holdings.reduce((sum, h) => sum + (h.institutionValue ?? 0), 0);
  const costBasis = holdings.reduce((sum, h) => sum + (h.costBasis ?? 0), 0);
  return { holdings, value, costBasis, gain: value - costBasis };
}
