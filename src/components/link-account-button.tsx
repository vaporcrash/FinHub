"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { usePlaidLink, type PlaidLinkOnSuccessMetadata } from "react-plaid-link";

export function LinkAccountButton({ itemId }: { itemId?: string }) {
  const router = useRouter();
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const openedForToken = useRef<string | null>(null);

  const onSuccess = useCallback(
    async (publicToken: string, metadata: PlaidLinkOnSuccessMetadata) => {
      setLoading(true);
      try {
        await fetch("/api/plaid/exchange-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ publicToken, institution: metadata.institution }),
        });
        router.refresh();
      } finally {
        setLoading(false);
        setLinkToken(null);
      }
    },
    [router]
  );

  const onExit = useCallback(() => {
    setLoading(false);
    setLinkToken(null);
  }, []);

  const { open, ready } = usePlaidLink({
    token: linkToken ?? "",
    onSuccess,
    onExit,
  });

  const startLink = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/plaid/create-link-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(itemId ? { itemId } : {}),
      });
      const data = await res.json();
      if (data.linkToken) setLinkToken(data.linkToken);
    } finally {
      setLoading(false);
    }
  };

  // Open exactly once per token, as a side effect (not during render) —
  // calling open() in the render body double-fires under Strict Mode and
  // causes react-plaid-link to embed its script/iframe more than once.
  useEffect(() => {
    if (linkToken && ready && openedForToken.current !== linkToken) {
      openedForToken.current = linkToken;
      open();
    }
  }, [linkToken, ready, open]);

  return (
    <button
      type="button"
      onClick={startLink}
      disabled={loading}
      className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
    >
      {loading ? "Loading..." : itemId ? "Reconnect" : "Link an account"}
    </button>
  );
}
