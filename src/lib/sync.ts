import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";
import { decrypt } from "@/lib/crypto";

async function syncAccounts(itemDbId: string, accessToken: string) {
  const { data } = await plaidClient.accountsGet({ access_token: accessToken });

  for (const account of data.accounts) {
    await prisma.finAccount.upsert({
      where: { plaidAccountId: account.account_id },
      create: {
        itemId: itemDbId,
        plaidAccountId: account.account_id,
        name: account.name,
        officialName: account.official_name ?? undefined,
        type: account.type,
        subtype: account.subtype ?? undefined,
        mask: account.mask ?? undefined,
        currentBalance: account.balances.current ?? undefined,
        availableBalance: account.balances.available ?? undefined,
        isoCurrencyCode: account.balances.iso_currency_code ?? undefined,
      },
      update: {
        name: account.name,
        officialName: account.official_name ?? undefined,
        currentBalance: account.balances.current ?? undefined,
        availableBalance: account.balances.available ?? undefined,
        isoCurrencyCode: account.balances.iso_currency_code ?? undefined,
      },
    });
  }

  return data.accounts.map((a) => a.account_id);
}

async function syncTransactions(itemDbId: string, accessToken: string, cursor: string | null) {
  let nextCursor = cursor ?? undefined;
  let hasMore = true;

  const accountsByPlaidId = new Map(
    (await prisma.finAccount.findMany({ where: { itemId: itemDbId } })).map((a) => [
      a.plaidAccountId,
      a.id,
    ])
  );

  while (hasMore) {
    const { data } = await plaidClient.transactionsSync({
      access_token: accessToken,
      cursor: nextCursor,
    });

    for (const tx of [...data.added, ...data.modified]) {
      const accountDbId = accountsByPlaidId.get(tx.account_id);
      if (!accountDbId) continue;

      await prisma.transaction.upsert({
        where: { plaidTransactionId: tx.transaction_id },
        create: {
          accountId: accountDbId,
          plaidTransactionId: tx.transaction_id,
          amount: tx.amount,
          isoCurrencyCode: tx.iso_currency_code ?? undefined,
          date: new Date(tx.date),
          name: tx.name,
          merchantName: tx.merchant_name ?? undefined,
          category: tx.personal_finance_category?.primary ?? undefined,
          pending: tx.pending,
        },
        update: {
          amount: tx.amount,
          name: tx.name,
          merchantName: tx.merchant_name ?? undefined,
          category: tx.personal_finance_category?.primary ?? undefined,
          pending: tx.pending,
        },
      });
    }

    for (const removed of data.removed) {
      if (!removed.transaction_id) continue;
      await prisma.transaction
        .delete({ where: { plaidTransactionId: removed.transaction_id } })
        .catch(() => undefined);
    }

    nextCursor = data.next_cursor;
    hasMore = data.has_more;
  }

  return nextCursor ?? null;
}

async function syncInvestments(itemDbId: string, accessToken: string) {
  let holdingsData;
  try {
    ({ data: holdingsData } = await plaidClient.investmentsHoldingsGet({
      access_token: accessToken,
    }));
  } catch {
    // Item has no investment accounts / product not enabled — not an error.
    return;
  }

  const accountsByPlaidId = new Map(
    (await prisma.finAccount.findMany({ where: { itemId: itemDbId } })).map((a) => [
      a.plaidAccountId,
      a.id,
    ])
  );
  const securitiesById = new Map(holdingsData.securities.map((s) => [s.security_id, s]));

  for (const holding of holdingsData.holdings) {
    const accountDbId = accountsByPlaidId.get(holding.account_id);
    if (!accountDbId) continue;
    const security = securitiesById.get(holding.security_id);

    await prisma.holding.upsert({
      where: {
        accountId_plaidSecurityId: {
          accountId: accountDbId,
          plaidSecurityId: holding.security_id,
        },
      },
      create: {
        accountId: accountDbId,
        plaidSecurityId: holding.security_id,
        securityName: security?.name ?? undefined,
        tickerSymbol: security?.ticker_symbol ?? undefined,
        quantity: holding.quantity,
        institutionPrice: holding.institution_price ?? undefined,
        institutionValue: holding.institution_value ?? undefined,
        costBasis: holding.cost_basis ?? undefined,
        isoCurrencyCode: holding.iso_currency_code ?? undefined,
      },
      update: {
        quantity: holding.quantity,
        institutionPrice: holding.institution_price ?? undefined,
        institutionValue: holding.institution_value ?? undefined,
        costBasis: holding.cost_basis ?? undefined,
      },
    });
  }
}

// Pulls fresh accounts, transactions (incremental via cursor), and
// investment holdings for a single Plaid Item, all scoped to that item's
// own decrypted access_token.
export async function syncItem(itemDbId: string) {
  const item = await prisma.item.findUniqueOrThrow({ where: { id: itemDbId } });
  const accessToken = decrypt(item.accessTokenCiphertext);

  try {
    await syncAccounts(itemDbId, accessToken);
    const newCursor = await syncTransactions(itemDbId, accessToken, item.transactionsCursor);
    await syncInvestments(itemDbId, accessToken);

    await prisma.item.update({
      where: { id: itemDbId },
      data: { transactionsCursor: newCursor, lastSyncedAt: new Date(), status: "active" },
    });
  } catch (error) {
    await prisma.item.update({
      where: { id: itemDbId },
      data: { status: "error" },
    });
    throw error;
  }
}

export async function syncAllItemsForUser(userId: string) {
  const items = await prisma.item.findMany({ where: { userId } });
  const results = await Promise.allSettled(items.map((item) => syncItem(item.id)));
  return results.map((result, i) => ({
    itemId: items[i].id,
    ok: result.status === "fulfilled",
  }));
}
