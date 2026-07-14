import { CountryCode, Products } from "plaid";
import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";
import { decrypt } from "@/lib/crypto";
import { requireSession } from "@/lib/require-session";
import { rateLimit } from "@/lib/rate-limit";

// Creates a Plaid Link token. If `itemId` is provided, the token is created
// in "update mode" (scoped to the existing access_token) so the user can
// re-authenticate a connection that Plaid flagged as needing relink —
// no new access_token is issued in that case, Plaid just refreshes consent.
export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  if (!rateLimit(`link-token:${session.user.id}`, 20, 60 * 1000)) {
    return Response.json({ error: "Too many requests" }, { status: 429 });
  }

  const body = await request.json().catch(() => ({}));
  const itemId: string | undefined = body?.itemId;

  let accessToken: string | undefined;
  if (itemId) {
    const item = await prisma.item.findFirst({
      where: { id: itemId, userId: session.user.id },
    });
    if (!item) {
      return Response.json({ error: "Item not found" }, { status: 404 });
    }
    accessToken = decrypt(item.accessTokenCiphertext);
  }

  try {
    const response = await plaidClient.linkTokenCreate({
      user: { client_user_id: session.user.id },
      client_name: "Finance Dashboard",
      language: "en",
      country_codes: [CountryCode.Us],
      products: accessToken ? undefined : [Products.Transactions, Products.Investments],
      access_token: accessToken,
    });
    return Response.json({ linkToken: response.data.link_token });
  } catch (error) {
    console.error("Plaid create-link-token failed", error);
    return Response.json({ error: "Failed to create link token" }, { status: 502 });
  }
}
