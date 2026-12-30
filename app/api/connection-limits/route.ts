import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { sessionOptions, IronSessionData } from "@/lib/session";
import { isConnectionLimit } from "@/lib/connection-limits";
import { QBitAPI } from "@/lib/qbit-api";

async function getApi(): Promise<QBitAPI | null> {
  const cookieStore = await cookies();
  const session = await getIronSession<IronSessionData>(cookieStore, sessionOptions);
  if (!session.apiToken || !session.host) return null;
  return new QBitAPI(session.host, session.apiToken);
}

function unauthenticated() {
  return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
}

function failure(err: unknown, fallback: string) {
  const message = err instanceof Error ? err.message : fallback;
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET() {
  try {
    const api = await getApi();
    if (!api) return unauthenticated();
    return NextResponse.json(await api.getConnectionLimits());
  } catch (err) {
    return failure(err, "Failed to fetch connection limits");
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const api = await getApi();
    if (!api) return unauthenticated();

    const { total, perTorrent } = (await req.json()) as { total?: unknown; perTorrent?: unknown };
    if (!isConnectionLimit(total) || !isConnectionLimit(perTorrent)) {
      return NextResponse.json(
        { error: "Limits must be whole numbers of at least 1, or -1 for unlimited" },
        { status: 400 }
      );
    }

    await api.setConnectionLimits({ total, perTorrent });
    return NextResponse.json({ success: true });
  } catch (err) {
    return failure(err, "Failed to save connection limits");
  }
}
