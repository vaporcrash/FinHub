import { requireSession } from "@/lib/require-session";
import { rateLimit } from "@/lib/rate-limit";
import { syncAllItemsForUser } from "@/lib/sync";

export async function POST() {
  const session = await requireSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  if (!rateLimit(`sync:${session.user.id}`, 6, 60 * 1000)) {
    return Response.json({ error: "Too many sync requests" }, { status: 429 });
  }

  const results = await syncAllItemsForUser(session.user.id);
  return Response.json({ results });
}
