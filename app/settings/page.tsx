"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ThemeModeSelector } from "@/components/theme/ThemeToggle";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useMetadataApi } from "@/hooks/useMetadataApi";
import { useConnectionLimits, useSetConnectionLimits } from "@/hooks/useConnectionLimits";
import { formatConnectionLimit, parseConnectionLimit } from "@/lib/connection-limits";
import { validateMetadataApiUrl } from "@/lib/metadata-api";
import type { ConnectionLimits } from "@/lib/types";
import { toast } from "sonner";
import { Magnet, FileText, Info, Palette, ListTree, Gauge } from "lucide-react";

interface HandlerState {
  status: boolean | null; // null = loading
  busy: boolean;
}

export default function SettingsPage() {
  const isElectron = typeof window !== "undefined" && !!window.qbitui;
  const isMac = typeof window !== "undefined" && /Mac/.test(navigator.platform);

  const [magnet, setMagnet] = useState<HandlerState>({ status: null, busy: false });
  const [torrent, setTorrent] = useState<HandlerState>({ status: null, busy: false });

  useEffect(() => {
    if (!isElectron) return;
    window.qbitui!.getMagnetHandlerStatus()
      .then((s) => setMagnet((p) => ({ ...p, status: s })))
      .catch(() => setMagnet((p) => ({ ...p, status: false })));
    window.qbitui!.getTorrentHandlerStatus()
      .then((s) => setTorrent((p) => ({ ...p, status: s })))
      .catch(() => setTorrent((p) => ({ ...p, status: false })));
  }, [isElectron]);

  async function toggleMagnet(enable: boolean) {
    if (!isElectron || magnet.busy) return;
    setMagnet((p) => ({ ...p, busy: true }));
    try {
      await window.qbitui!.setMagnetHandler(enable);
      setMagnet({ status: enable, busy: false });
    } catch {
      setMagnet((p) => ({ ...p, busy: false }));
    }
  }

  async function toggleTorrent(enable: boolean) {
    if (!isElectron || torrent.busy) return;
    setTorrent((p) => ({ ...p, busy: true }));
    try {
      await window.qbitui!.setTorrentHandler(enable);
      setTorrent({ status: enable, busy: false });
    } catch {
      setTorrent((p) => ({ ...p, busy: false }));
    }
  }

  function handlerLabel(state: HandlerState) {
    if (state.status === null) return "Checking…";
    return state.status ? "Registered" : "Not registered";
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-auto p-8">
          <h1 className="text-xl font-bold text-foreground mb-6">Settings</h1>

          <section className="mb-8">
            <h2 className="text-sm font-semibold text-fg-muted uppercase tracking-wider mb-4">
              Appearance
            </h2>
            <div className="flex items-start gap-4 p-4 bg-surface border border-line rounded-xl">
              <div className="mt-0.5 shrink-0">
                <Palette className="h-5 w-5 text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-foreground text-sm mb-1">Theme</div>
                <div className="text-xs text-fg-muted leading-relaxed mb-3">
                  Choose the light or dark appearance, or follow whatever your operating system is set to.
                </div>
                <ThemeModeSelector />
              </div>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="text-sm font-semibold text-fg-muted uppercase tracking-wider mb-4">
              Download Speed
            </h2>
            <ConnectionLimitsSetting />
          </section>

          {!isElectron && (
            <div className="flex items-start gap-3 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl mb-6 text-sm text-yellow-700 dark:text-yellow-300">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <span>Protocol handler registration is only available in the desktop application.</span>
            </div>
          )}

          <section className="mb-8">
            <h2 className="text-sm font-semibold text-fg-muted uppercase tracking-wider mb-4">
              Torrent Metadata
            </h2>
            <MetadataApiSetting />
          </section>

          <section>
            <h2 className="text-sm font-semibold text-fg-muted uppercase tracking-wider mb-4">
              Default Handler Registration
            </h2>
            <div className="space-y-3">

              {/* magnet:// */}
              <div className="flex items-start gap-4 p-4 bg-surface border border-line rounded-xl">
                <div className="mt-0.5 shrink-0">
                  <Magnet className="h-5 w-5 text-accent" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-foreground text-sm mb-1">magnet:// links</div>
                  <div className="text-xs text-fg-muted leading-relaxed">
                    Open magnet links directly in qbitUI. Clicking a magnet link in your browser will automatically launch qbitUI and begin adding the torrent.
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Label
                    htmlFor="handler-magnet"
                    className="text-xs text-fg-muted cursor-pointer select-none"
                  >
                    {handlerLabel(magnet)}
                  </Label>
                  <Switch
                    id="handler-magnet"
                    checked={magnet.status === true}
                    onCheckedChange={toggleMagnet}
                    disabled={!isElectron || magnet.busy || magnet.status === null}
                  />
                </div>
              </div>

              {/* .torrent files */}
              <div className="flex items-start gap-4 p-4 bg-surface border border-line rounded-xl">
                <div className="mt-0.5 shrink-0">
                  <FileText className="h-5 w-5 text-purple-500 dark:text-purple-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-foreground text-sm mb-1">.torrent files</div>
                  <div className="text-xs text-fg-muted leading-relaxed">
                    Associate .torrent files with qbitUI so that double-clicking a torrent file opens it in qbitUI.
                  </div>
                  {torrent.status === true && isMac && (
                    <div className="flex items-start gap-1.5 mt-2 text-xs text-fg-subtle">
                      <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      Registered. To set qbitUI as the default, right-click any .torrent file → Open With → qbitUI → &quot;Always Open With&quot;.
                    </div>
                  )}
                  {!isMac && isElectron && (
                    <div className="flex items-start gap-1.5 mt-2 text-xs text-fg-subtle">
                      <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      File association is managed by the installer on this platform.
                    </div>
                  )}
                </div>
                {isMac ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <Label
                      htmlFor="handler-torrent"
                      className="text-xs text-fg-muted cursor-pointer select-none"
                    >
                      {handlerLabel(torrent)}
                    </Label>
                    <Switch
                      id="handler-torrent"
                      checked={torrent.status === true}
                      onCheckedChange={toggleTorrent}
                      disabled={!isElectron || torrent.busy || torrent.status === null}
                    />
                  </div>
                ) : (
                  <div className="text-xs text-fg-subtle shrink-0 mt-0.5 italic">Install-time</div>
                )}
              </div>

            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

/** Endpoint used to list a magnet link's files before it is added. */
function MetadataApiSetting() {
  const { url, setUrl } = useMetadataApi();
  // Keyed on the stored value so the draft resets whenever it changes.
  return <MetadataApiForm key={url} url={url} onSave={setUrl} />;
}

function MetadataApiForm({ url, onSave }: { url: string; onSave: (url: string) => void }) {
  const [value, setValue] = useState(url);
  const saved = value.trim() === url;

  function save() {
    const trimmed = value.trim();
    if (!trimmed) {
      onSave("");
      toast.success("Metadata API cleared");
      return;
    }
    try {
      onSave(validateMetadataApiUrl(trimmed));
      toast.success("Metadata API saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Invalid URL");
    }
  }

  return (
    <div className="flex items-start gap-4 p-4 bg-surface border border-line rounded-xl">
      <div className="mt-0.5 shrink-0">
        <ListTree className="h-5 w-5 text-accent" />
      </div>
      <div className="flex-1 min-w-0 space-y-3">
        <div>
          <div className="font-medium text-foreground text-sm mb-1">Metadata API</div>
          <div className="text-xs text-fg-muted leading-relaxed">
            A magnet link carries no file list. Point qbitUI at a service that returns one and you
            can choose which files to download before the torrent is added. The magnet is appended
            as a <code>magnet</code> query parameter, and the response is expected to look like{" "}
            <code>{'{ "name": "…", "files": [{ "path": "…", "size": 123 }] }'}</code>.
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="https://example.com/torrent-metadata"
            spellCheck={false}
            aria-label="Torrent metadata API URL"
          />
          <Button onClick={save} disabled={saved} className="shrink-0">
            Save
          </Button>
        </div>
        {url && (
          <p className="text-xs text-fg-subtle break-all">
            Requests go to <code>{url}{url.includes("?") ? "&" : "?"}magnet=…</code>
          </p>
        )}
      </div>
    </div>
  );
}

/** How many peers qBittorrent may connect to, overall and for each torrent. */
function ConnectionLimitsSetting() {
  const { data, error } = useConnectionLimits();

  return (
    <div className="flex items-start gap-4 p-4 bg-surface border border-line rounded-xl">
      <div className="mt-0.5 shrink-0">
        <Gauge className="h-5 w-5 text-accent" />
      </div>
      <div className="flex-1 min-w-0 space-y-3">
        <div>
          <div className="font-medium text-foreground text-sm mb-1">Connection limits</div>
          <div className="text-xs text-fg-muted leading-relaxed">
            More peers can mean faster torrents when enough are available. This changes the qBittorrent server itself, for everyone using it. Leave a field blank for no limit; very high values can overload some routers.
          </div>
        </div>
        {data ? (
          // Keyed on the stored values so the draft resets whenever they change.
          <ConnectionLimitsForm key={`${data.total}/${data.perTorrent}`} limits={data} />
        ) : (
          <p className="text-xs text-fg-subtle">{error ? error.message : "Loading…"}</p>
        )}
      </div>
    </div>
  );
}

function ConnectionLimitsForm({ limits }: { limits: ConnectionLimits }) {
  const { mutate, isPending } = useSetConnectionLimits();
  const [total, setTotal] = useState(formatConnectionLimit(limits.total));
  const [perTorrent, setPerTorrent] = useState(formatConnectionLimit(limits.perTorrent));

  const next = { total: parseConnectionLimit(total), perTorrent: parseConnectionLimit(perTorrent) };
  const saved = next.total === limits.total && next.perTorrent === limits.perTorrent;

  function save() {
    if (next.total === null || next.perTorrent === null) {
      toast.error("Enter a whole number of at least 1, or leave the field blank for no limit");
      return;
    }
    mutate(
      { total: next.total, perTorrent: next.perTorrent },
      {
        onSuccess: () => toast.success("Connection limits saved"),
        onError: (error) => toast.error(error.message),
      }
    );
  }

  const fields = [
    { id: "connections-total", label: "All torrents", value: total, onChange: setTotal },
    { id: "connections-per-torrent", label: "Each torrent", value: perTorrent, onChange: setPerTorrent },
  ];

  return (
    <div className="flex flex-col sm:flex-row sm:items-end gap-2">
      {fields.map((field) => (
        <div key={field.id} className="flex-1 space-y-1">
          <Label htmlFor={field.id} className="text-xs text-fg-muted">
            {field.label}
          </Label>
          <Input
            id={field.id}
            value={field.value}
            onChange={(e) => field.onChange(e.target.value)}
            placeholder="No limit"
            inputMode="numeric"
          />
        </div>
      ))}
      <Button onClick={save} disabled={saved || isPending} className="shrink-0">
        Save
      </Button>
    </div>
  );
}
