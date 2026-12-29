import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { saves } from "@/db/schema";
import { parseSave } from "@/game/save";

export const dynamic = "force-dynamic";
const ID = /^[a-zA-Z0-9-]{16,64}$/;
const unavailable = () => Response.json({ error: "cloud backup unavailable" }, { status: 503 });

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!ID.test(id)) return Response.json({ error: "bad id" }, { status: 400 });
  const db = getDb();
  if (!db) return unavailable();
  try {
    const [row] = await db.select().from(saves).where(eq(saves.id, id)).limit(1);
    if (!row) return Response.json({ error: "not found" }, { status: 404 });
    return Response.json({ data: row.data });
  } catch { return unavailable(); }
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 60_000) return Response.json({ error: "too large" }, { status: 413 });
  let body: { id?: unknown; data?: unknown };
  try { body = JSON.parse(raw); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
  const id = body?.id;
  if (typeof id !== "string" || !ID.test(id) || !parseSave(JSON.stringify(body.data ?? null)))
    return Response.json({ error: "invalid" }, { status: 400 });
  const db = getDb();
  if (!db) return unavailable();
  try {
    await db.insert(saves).values({ id, data: body.data }).onConflictDoUpdate({ target: saves.id, set: { data: body.data, updatedAt: new Date() } });
    return Response.json({ ok: true });
  } catch { return unavailable(); }
}
