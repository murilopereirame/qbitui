# qbitUI

A modern, production-ready web interface for qBittorrent built with Next.js, TailwindCSS, shadcn/ui — available as a **web app** (Docker / Node.js) and as a native **Electron desktop app** for macOS, Windows, and Linux.

## Features

- 🖥️ **Desktop app** — native Electron packaging for macOS (`.dmg`), Windows (`.exe`), and Linux (`.AppImage` / `.deb`)
- 🔐 **Secure authentication** — cookie-based session management with iron-session
- 🔑 **Desktop credential persistence** — encrypted credential storage in Electron for automatic re-login
- 📋 **Torrent management** — add, pause, resume, delete, recheck, reannounce
- ↕️ **Queue ordering controls** — move torrents top/up/down/bottom
- 🧩 **Torrent detail tabs** — transfer stats, speed graphs, information, trackers, peers, HTTP sources, and content priorities (the mobile app graphs speeds too)
- 🔗 **Magnet links** — paste one or multiple magnet links at once
- 📁 **Torrent file upload** — drag-and-drop `.torrent` file upload with multi-file support
- 🗂️ **Content preview before adding** — `.torrent` files are parsed locally, and magnet links are looked up through a metadata API you configure in Settings, so you can pick which files to download before the torrent starts (also available in the mobile app)
- 📊 **Live updates** — 2-second polling for real-time progress, speeds, and state
- 🌐 **Connection status** — see whether qBittorrent is reachable, firewalled or disconnected, plus its external IPv4/IPv6 addresses (qBittorrent 5.1+) and DHT node count (web, desktop and the Expo mobile app)
- 🚀 **Connection limits** — raise or remove how many peers qBittorrent connects to, overall and per torrent, from Settings (web, desktop and the Expo mobile app)
- 🔍 **Filter & search** — filter by state (all/downloading/seeding/paused/completed/error), category, or tag
- 🏷️ **Categories & tags** — create, edit and delete them, assign them to torrents in bulk, and filter the list by them (web, desktop and the Expo mobile app)
- 📦 **Bulk actions** — select multiple torrents and apply actions in bulk
- 🌗 **Light & dark themes** — switch from the top bar or Settings, or follow the operating system (web, desktop and the Expo mobile app)
- 📱 **Responsive** — works on desktop and mobile
- 🛡️ **Proxy layer** — all qBittorrent API calls go through Next.js API routes (no CORS issues, credentials never reach the browser)

## Tech Stack

- **Framework**: Next.js (App Router, `output: standalone`)
- **Language**: TypeScript
- **Styling**: TailwindCSS + custom shadcn/ui components
- **Data fetching**: TanStack Query (2s polling)
- **State management**: Zustand
- **Session storage**: iron-session (encrypted httpOnly cookie)
- **Notifications**: Sonner

## Quick Start

### Prerequisites

- Node.js 22.12+
- A running qBittorrent instance with WebUI enabled

### 1. Clone and install

```bash
git clone https://github.com/murilopereirame/qbitui
cd qbitui
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
# Required: session encryption secret (at least 32 characters)
SESSION_SECRET=your-random-secret-here

# Optional: pre-fill the host on the login page
NEXT_PUBLIC_DEFAULT_HOST=http://localhost:8080
```

### 3. Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Login

Enter your qBittorrent WebUI host URL, username, and password.

### 5. Optional: torrent metadata API

A magnet link carries no file list, so qbitUI cannot show one until qBittorrent has
fetched the metadata from peers. To pick files *before* the torrent is queued, point
qbitUI at a service that resolves a magnet link — **Settings → Torrent Metadata** in the
web/desktop app, or **Settings → Torrent Metadata** in the mobile app.

The magnet is appended as a `magnet` query parameter:

```
GET https://example.com/metadata?magnet=magnet%3A%3Fxt%3Durn%3Abtih%3A…
```

and the response is expected to look like:

```json
{
  "name": "Example Release 1080p",
  "info_hash": "dd26da124cea669adba0ea31376731709f1ed6b0",
  "total_size": 2036952033,
  "files": [
    { "path": "Example Release 1080p/Example Release 1080p.mp4", "size": 2036844440 },
    { "path": "Example Release 1080p/cover.jpg", "size": 82514 }
  ]
}
```

Only `name` and `files[].path` / `files[].size` are used; any other fields are ignored.
Without it, magnet links are still added normally — you just cannot preselect files.
`.torrent` uploads never need this: they are parsed locally.

## Electron Desktop App

qbitUI can run as a native desktop application. The Electron shell embeds the Next.js
server locally on port 3000 and opens a `BrowserWindow` pointing to it. No internet
connection or external server is required — just a reachable qBittorrent WebUI.

### Download a release

Pre-built installers for every platform are published as GitHub Release assets whenever
a version tag (`v*`) is pushed:

| Platform | Format |
|---|---|
| macOS (Apple Silicon + Intel) | `.dmg`, `.zip` |
| Windows | `.exe` (NSIS installer) |
| Linux | `.AppImage`, `.deb` |

### Build locally

```bash
# Install dependencies
npm install

# Build Next.js + compile Electron main process + package
npm run electron:dist          # current platform
npm run electron:dist:mac      # macOS only
npm run electron:dist:win      # Windows only
npm run electron:dist:linux    # Linux only
```

Packaged files are written to `dist-electron/`.

### Development

```bash
# Starts the Next.js dev server AND Electron in one command
npm run electron:dev
```

This uses `concurrently` to start `next dev` and waits for it to be ready before
launching Electron.  
Alternatively, run `npm run dev` and `electron .` in separate terminals.

### CI/CD pipeline

The workflow in `.github/workflows/electron-build.yml` builds installers on every
push to `main` and on every pull request:

| Runner | Output |
|---|---|
| `macos-26` (Apple Silicon) | `.dmg` + `.zip` (x64 & arm64) |
| `windows-latest` | `.exe` (NSIS) |
| `ubuntu-22.04` | `.AppImage` + `.deb` |

On a tag push matching `v*` the workflow additionally creates a GitHub Release and
attaches all installer files as downloadable assets.

**Code signing** — macOS code signing is disabled in CI by default
(`CSC_IDENTITY_AUTO_DISCOVERY=false`). To enable it, add your Developer ID certificate
as `CSC_LINK` and `CSC_KEY_PASSWORD` repository secrets and remove the override.

## Docker

### Using docker-compose

```bash
cp .env.example .env
# Edit .env with your SESSION_SECRET
docker compose up -d
```

### Using Docker directly

```bash
docker build -t qbitui .
docker run -p 3000:3000 \
  -e SESSION_SECRET=your-secret-here \
  -e NEXT_PUBLIC_DEFAULT_HOST=http://qbittorrent:8080 \
  qbitui
```

## Production Deployment

### Build for production

```bash
npm run build
npm start
```

### Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `SESSION_SECRET` | ✅ | — | Secret for encrypting session cookies (≥32 chars) |
| `NEXT_PUBLIC_DEFAULT_HOST` | ❌ | `http://localhost:8080` | Pre-fills the host URL on the login page |

### Reverse proxy (nginx)

```nginx
server {
    listen 80;
    server_name qbitui.example.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## Architecture

```
Browser <-> Next.js (qbitUI) <-> qBittorrent WebUI API
```

All qBittorrent API calls are proxied through Next.js API routes. The browser never
communicates directly with qBittorrent. Session data (host URL + SID cookie) is stored
in an encrypted httpOnly cookie that is inaccessible to JavaScript.

### API Routes

| Route | Method | Description |
|---|---|---|
| `/api/auth/login` | POST | Authenticate with qBittorrent |
| `/api/auth/logout` | POST | Destroy session |
| `/api/auth/me` | GET | Check authentication status |
| `/api/torrents` | GET | List torrents (with filter support) |
| `/api/torrents` | POST | Add magnet link or torrent file (optionally skipping deselected files) |
| `/api/torrents/prefetch` | POST | Read a torrent's file list before adding it (parses `.torrent` uploads, queries the metadata API for magnets) |
| `/api/torrents/action` | POST | Perform action (pause/resume/delete/recheck/reannounce/top/up/down/bottom/setCategory/addTags/removeTags) |
| `/api/torrents/details` | GET | Get detailed torrent data (properties/trackers/peers/web seeds/files) |
| `/api/torrents/file-priority` | POST | Change torrent file priority in batch |
| `/api/transfer` | GET | Global transfer info (speeds, connection status, external IPs, DHT nodes) |
| `/api/categories` | GET/POST/PATCH/DELETE | List, create, edit (save path) and remove categories |
| `/api/tags` | GET/POST/DELETE | List, create and delete tags |

## Project Structure

```
├── electron/
│   ├── main.ts                 # Electron main process (embedded server + BrowserWindow)
│   ├── preload.ts              # Electron preload script
│   └── tsconfig.json           # TypeScript config for Electron main process
├── scripts/
│   ├── generate-icons.py       # Renders the app icon (SVG master + PNG/ICO for every platform)
│   └── prepare-standalone.mjs # Copies static/public into the Next.js standalone dir
├── .github/
│   └── workflows/
│       └── electron-build.yml  # macOS / Windows / Linux CI build + release pipeline
├── app/
│   ├── layout.tsx              # Root layout with providers
│   ├── page.tsx                # Login page
│   ├── providers.tsx           # React Query provider + themed toaster
│   ├── dashboard/
│   │   └── page.tsx            # Main dashboard
│   └── api/                    # API proxy routes
│       ├── auth/{login,logout,me}/
│       ├── torrents/
│       │   └── action/
│       └── transfer/
├── components/
│   ├── ui/                     # Base UI components (shadcn-style)
│   ├── auth/
│   │   └── LoginForm.tsx
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── StatusBar.tsx       # Connection status, external IPs and DHT nodes
│   │   └── TopBar.tsx
│   ├── theme/
│   │   └── ThemeToggle.tsx     # Light/dark/system switcher
│   └── torrents/
│       ├── TorrentTable.tsx
│       ├── TorrentRow.tsx
│       ├── AddTorrentModal.tsx
│       └── TorrentContentSelector.tsx  # File picker shown before a torrent is queued
├── hooks/
│   ├── useTorrents.ts
│   ├── useTorrentPrefetch.ts   # Reads torrent contents before adding
│   ├── useTheme.ts
│   └── useTransfer.ts
├── lib/
│   ├── qbit-api.ts             # Server-side qBittorrent API client
│   ├── metadata-api.ts         # Client for the configurable magnet metadata service
│   ├── settings.ts             # Client-side preferences (metadata API URL)
│   ├── bencode.ts              # Bencode decoder (info-hash preserving)
│   ├── torrent-file.ts         # .torrent metadata parsing
│   ├── file-tree.ts            # Groups a file list into a folder tree
│   ├── theme.ts                # Theme preference store
│   ├── session.ts              # iron-session configuration
│   ├── types.ts                # TypeScript types
│   └── utils.ts                # Format helpers
├── store/
│   └── index.ts                # Zustand UI state
└── proxy.ts                    # Auth guard (redirects unauthenticated users)
```

## License

MIT
