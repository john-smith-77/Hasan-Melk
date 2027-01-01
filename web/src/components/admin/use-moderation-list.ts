"use client";

import { useCallback, useEffect, useState } from "react";

import { apiFetch, extractErrorMessages } from "@/lib/api";
import type { Paginated } from "@/lib/types";

export interface ModerationPage<T, C> extends Paginated<T> {
  counts: C;
}

/**
 * Loads a paginated moderation list (admin panel) filtered by status and page.
 * Returns `data === null` until the first successful response.
 */
export function useModerationList<T, C>(endpoint: string, status: string, page: number, pageSize = 8) {
  const [data, setData] = useState<ModerationPage<T, C> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const params = new URLSearchParams({ status, page_size: String(pageSize) });
        if (page > 1) params.set("page", String(page));
        const result = await apiFetch<ModerationPage<T, C>>(`${endpoint}?${params.toString()}`);
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) setError(extractErrorMessages(err)[0] || "دریافت فهرست ممکن نشد.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [endpoint, status, page, pageSize, reloadKey]);

  return { data, loading, error, reload };
}
