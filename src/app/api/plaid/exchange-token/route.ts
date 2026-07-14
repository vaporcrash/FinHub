import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";
import { encrypt } from "@/lib/crypto";
import { requireSession } from "@/lib/require-session";
import { rateLimit } from "@/lib/rate-limit";
import { syncItem } from "@/lib/sync";

export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  if (!rateLimit(`exchange:${session.user.id}`, 10, 60 * 1000)) {
    return Response.json({ error: "Too many requests" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const publicToken: string | undefined = body?.publicToken;
  const institutionId: string | undefined = body?.institution?.institution_id;
  const institutionName: string | undefined = body?.institution?.name;

  if (!publicToken) {
    return Response.json({ error: "Missing publicToken" }, { status: 400 });
  }

  try {
    const exchange = await plaidClient.itemPublicTokenExchange({
      public_token: publicToken,
    });

    const item = await prisma.item.create({
      data: {
        userId: session.user.id,
        plaidItemId: exchange.data.item_id,
        // Plaid access_token is never returned to the client or stored in
        // plaintext — it's encrypted (AES-256-GCM) before it touches the DB.
        accessTokenCiphertext: encrypt(exchange.data.access_token),
        institutionId,
        institutionName,
      },
    });

    await syncItem(item.id);

    return Response.json({ ok: true, itemId: item.id });
  } catch (error) {
    console.error("Plaid exchange-token failed", error);
    return Response.json({ error: "Failed to link account" }, { status: 502 });
  }
}
