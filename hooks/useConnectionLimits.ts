"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ConnectionLimits } from "@/lib/types";

async function request<T>(init: RequestInit | undefined, fallbackError: string): Promise<T> {
  const res = await fetch("/api/connection-limits", init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? fallbackError);
  return data as T;
}

export function useConnectionLimits() {
  return useQuery<ConnectionLimits>({
    queryKey: ["connection-limits"],
    queryFn: () => request<ConnectionLimits>(undefined, "Failed to fetch connection limits"),
  });
}

export function useSetConnectionLimits() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (limits: ConnectionLimits) =>
      request(
        { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(limits) },
        "Failed to save connection limits"
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["connection-limits"] }),
  });
}
