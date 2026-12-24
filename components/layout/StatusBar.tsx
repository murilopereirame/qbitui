"use client";

import { Globe, Network, ShieldAlert, ShieldCheck, ShieldQuestion, ShieldX } from "lucide-react";
import { useTransfer } from "@/hooks/useTransfer";
import { cn, getConnectionStatus, getExternalIPs, type ConnectionTone } from "@/lib/utils";

const TONES: Record<ConnectionTone, { icon: typeof ShieldCheck; className: string }> = {
  positive: { icon: ShieldCheck, className: "text-positive" },
  warning: { icon: ShieldAlert, className: "text-warning" },
  negative: { icon: ShieldX, className: "text-negative" },
  unknown: { icon: ShieldQuestion, className: "text-fg-subtle" },
};

/** qBittorrent's own network state, like the status bar of its web UI. */
export function StatusBar() {
  const { data, isError } = useTransfer();
  // A failed poll keeps the last result around; don't present it as current.
  const transfer = isError ? undefined : data;
  const status = getConnectionStatus(transfer?.connection_status);
  const ips = getExternalIPs(transfer);
  const { icon: StatusIcon, className } = TONES[status.tone];

  return (
    <footer
      aria-label="qBittorrent connection"
      className="flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2 border-t border-line bg-chrome text-xs text-fg-muted shrink-0"
    >
      <span className="flex items-center gap-1.5">
        <StatusIcon className={cn("h-3.5 w-3.5 shrink-0", className)} />
        <span>
          <span className={cn("font-medium", className)}>{status.label}</span> ({status.hint})
        </span>
      </span>
      <span className="flex items-center gap-1.5 min-w-0">
        <Globe className="h-3.5 w-3.5 shrink-0" />
        <span className="break-all">
          {ips.length > 1 ? "External IPs" : "External IP"}: {ips.join(", ") || "N/A"}
        </span>
      </span>
      <span className="flex items-center gap-1.5">
        <Network className="h-3.5 w-3.5 shrink-0" />
        DHT: {transfer ? `${transfer.dht_nodes} nodes` : "N/A"}
      </span>
    </footer>
  );
}
