import type { ConnectionLimits } from './types';

/** How qBittorrent itself spells "no limit". */
export const UNLIMITED = -1;

/** Keeps values inside the 32-bit integers qBittorrent stores them as. */
const MAX_LIMIT = 1_000_000;

export function isConnectionLimit(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    (value === UNLIMITED || (value >= 1 && value <= MAX_LIMIT))
  );
}

/** Reads a limit typed by the user: blank means unlimited, `null` means invalid. */
export function parseConnectionLimit(text: string): number | null {
  const trimmed = text.trim();
  if (!trimmed) return UNLIMITED;
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return isConnectionLimit(value) ? value : null;
}

export function formatConnectionLimit(value: number): string {
  return value < 0 ? '' : String(value);
}

/** Picks the limits out of qBittorrent's preferences, leaving its passwords and the rest behind. */
export function readConnectionLimits(preferences: Record<string, unknown>): ConnectionLimits {
  const { max_connec: total, max_connec_per_torrent: perTorrent } = preferences;
  if (typeof total !== 'number' || typeof perTorrent !== 'number') {
    throw new Error('qBittorrent did not report its connection limits');
  }
  return { total, perTorrent };
}
