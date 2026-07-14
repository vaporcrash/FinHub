"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DisconnectItemButton({ itemId }: { itemId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const onClick = async () => {
    if (!confirm("Disconnect this institution? This revokes access and removes its data.")) {
      return;
    }
    setLoading(true);
    try {
      await fetch(`/api/plaid/items/${itemId}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="text-sm font-medium text-red-600 hover:underline disabled:opacity-50"
    >
      {loading ? "Removing..." : "Disconnect"}
    </button>
  );
}
