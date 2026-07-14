import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";
import { decrypt } from "@/lib/crypto";
import { requireSession } from "@/lib/require-session";

export async function DELETE(
  _request: Request,
  ctx: RouteContext<"/api/plaid/items/[itemId]">
) {
  const session = await requireSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { itemId } = await ctx.params;
  const item = await prisma.item.findFirst({
    where: { id: itemId, userId: session.user.id },
  });
  if (!item) return Response.json({ error: "Item not found" }, { status: 404 });

  // Revoke the access_token at Plaid, not just delete our local copy —
  // otherwise the token stays valid indefinitely on Plaid's side.
  try {
    await plaidClient.itemRemove({ access_token: decrypt(item.accessTokenCiphertext) });
  } catch (error) {
    console.error("Plaid itemRemove failed", error);
  }

  await prisma.item.delete({ where: { id: item.id } });
  return Response.json({ ok: true });
}
