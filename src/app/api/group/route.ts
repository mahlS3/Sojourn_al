import { ensureBackupSchema } from "@/lib/backup-schema";
import { pool } from "@/lib/pg";
import { json, userIdFrom } from "@/lib/session";
import { newToken, tokenOk } from "@/lib/shares";

const tripIdOk = (t: unknown): t is string =>
  typeof t === "string" && /^[\w-]{1,64}$/.test(t);

/** Who owns a trip: the account that backed up its trip record first and isn't a member of it. */
async function ownerOf(tripId: string): Promise<string | null> {
  const m = await pool.query<{ owner_id: string }>(
    `SELECT owner_id FROM sj_members WHERE trip_id = $1 LIMIT 1`,
    [tripId],
  );
  if (m.rows[0]) return m.rows[0].owner_id;
  const r = await pool.query<{ user_id: string }>(
    `SELECT user_id FROM sj_records WHERE tbl = 'trips' AND id = $1 ORDER BY (data->>'createdAt')::bigint NULLS LAST, seq LIMIT 1`,
    [tripId],
  );
  return r.rows[0]?.user_id ?? null;
}

/** Everyone the user has planned a trip with: members of their trips, and the owners and members of
 *  trips they joined. Used by the new-trip "Who's coming?" step. */
async function companionsOf(
  userId: string,
): Promise<{ id: string; name: string }[]> {
  const rows = await pool.query<{ id: string; name: string | null }>(
    `WITH mine AS (
       SELECT trip_id FROM sj_members WHERE owner_id = $1 OR member_id = $1
     ), people AS (
       SELECT m.owner_id AS id FROM sj_members m JOIN mine USING (trip_id)
       UNION SELECT m.member_id AS id FROM sj_members m JOIN mine USING (trip_id)
     )
     SELECT p.id, u.name FROM people p LEFT JOIN "user" u ON u.id = p.id WHERE p.id <> $1 ORDER BY u.name NULLS LAST LIMIT 50`,
    [userId],
  );
  return rows.rows.map((r) => ({ id: r.id, name: r.name ?? "Someone" }));
}

/** People planning this trip together, and the live invite link if the owner made one. */
export async function GET(req: Request) {
  const userId = await userIdFrom(req);
  if (!userId) return json({ error: "signed_out" }, 401);
  if (new URL(req.url).searchParams.get("companions") === "1") {
    await ensureBackupSchema();
    return json({ companions: await companionsOf(userId) });
  }
  const tripId = new URL(req.url).searchParams.get("tripId");
  if (!tripIdOk(tripId)) return json({ error: "bad_request" }, 400);
  await ensureBackupSchema();
  const owner = await ownerOf(tripId);
  const rows = await pool.query<{ member_id: string; name: string | null }>(
    `SELECT m.member_id, u.name FROM sj_members m LEFT JOIN "user" u ON u.id = m.member_id WHERE m.trip_id = $1 ORDER BY m.joined_at`,
    [tripId],
  );
  const isMember = rows.rows.some((r) => r.member_id === userId);
  if (owner !== userId && !isMember)
    return json({
      owner: false,
      member: false,
      backedUp: owner !== null,
      people: [],
      invite: null,
    });
  const ownerName = owner
    ? ((
        await pool.query<{ name: string | null }>(
          `SELECT name FROM "user" WHERE id = $1`,
          [owner],
        )
      ).rows[0]?.name ?? null)
    : null;
  const invite =
    owner === userId
      ? ((
          await pool.query<{ token: string }>(
            `SELECT token FROM sj_invites WHERE trip_id = $1 AND owner_id = $2 AND NOT revoked ORDER BY created_at DESC LIMIT 1`,
            [tripId, userId],
          )
        ).rows[0]?.token ?? null)
      : null;
  return json({
    owner: owner === userId,
    member: isMember,
    backedUp: true,
    people: [
      {
        id: owner,
        name: ownerName ?? "Trip owner",
        isOwner: true,
        isMe: owner === userId,
      },
      ...rows.rows.map((r) => ({
        id: r.member_id,
        name: r.name ?? "Someone",
        isOwner: false,
        isMe: r.member_id === userId,
      })),
    ],
    invite,
  });
}

type Body = {
  action?: string;
  tripId?: unknown;
  token?: unknown;
  memberId?: unknown;
  memberIds?: unknown;
};

export async function POST(req: Request) {
  const userId = await userIdFrom(req);
  if (!userId) return json({ error: "signed_out" }, 401);
  const body = ((await req.json().catch(() => null)) ?? {}) as Body;
  await ensureBackupSchema();

  if (body.action === "join") {
    const token = typeof body.token === "string" ? body.token : "";
    if (!tokenOk(token)) return json({ error: "bad_invite" }, 400);
    const inv = (
      await pool.query<{ trip_id: string; owner_id: string }>(
        `SELECT trip_id, owner_id FROM sj_invites WHERE token = $1 AND NOT revoked`,
        [token],
      )
    ).rows[0];
    if (!inv) return json({ error: "invite_gone" }, 404);
    if (inv.owner_id === userId)
      return json({ tripId: inv.trip_id, already: true });
    await pool.query(
      `INSERT INTO sj_members (trip_id, owner_id, member_id, joined_at) VALUES ($1, $2, $3, $4) ON CONFLICT (trip_id, member_id) DO NOTHING`,
      [inv.trip_id, inv.owner_id, userId, Date.now()],
    );
    return json({ tripId: inv.trip_id });
  }

  if (!tripIdOk(body.tripId)) return json({ error: "bad_request" }, 400);
  const tripId = body.tripId;
  const owner = await ownerOf(tripId);

  if (body.action === "invite") {
    if (!owner) return json({ error: "not_backed_up" }, 409);
    if (owner !== userId) return json({ error: "not_owner" }, 403);
    const existing = (
      await pool.query<{ token: string }>(
        `SELECT token FROM sj_invites WHERE trip_id = $1 AND owner_id = $2 AND NOT revoked LIMIT 1`,
        [tripId, userId],
      )
    ).rows[0];
    if (existing) return json({ invite: existing.token });
    const token = newToken();
    await pool.query(
      `INSERT INTO sj_invites (token, trip_id, owner_id, created_at) VALUES ($1, $2, $3, $4)`,
      [token, tripId, userId, Date.now()],
    );
    return json({ invite: token });
  }

  if (body.action === "addCompanions") {
    // The owner brings people they've planned with before onto a new trip. Only people already in
    // their companions list can be added this way; anyone else needs the invite link.
    if (!owner) return json({ error: "not_backed_up" }, 409);
    if (owner !== userId) return json({ error: "not_owner" }, 403);
    const wanted = Array.isArray(body.memberIds)
      ? body.memberIds
          .filter((x): x is string => typeof x === "string")
          .slice(0, 50)
      : [];
    const known = new Set((await companionsOf(userId)).map((c) => c.id));
    const ok = wanted.filter((id) => known.has(id));
    for (const id of ok)
      await pool.query(
        `INSERT INTO sj_members (trip_id, owner_id, member_id, joined_at) VALUES ($1, $2, $3, $4) ON CONFLICT (trip_id, member_id) DO NOTHING`,
        [tripId, userId, id, Date.now()],
      );
    return json({ added: ok.length });
  }

  if (body.action === "stopInvite") {
    if (owner !== userId) return json({ error: "not_owner" }, 403);
    await pool.query(
      `UPDATE sj_invites SET revoked = true WHERE trip_id = $1 AND owner_id = $2`,
      [tripId, userId],
    );
    return json({ ok: true });
  }

  if (body.action === "remove") {
    const memberId = typeof body.memberId === "string" ? body.memberId : "";
    // The owner can take anyone off; anyone can take themselves off.
    if (!memberId || (owner !== userId && memberId !== userId))
      return json({ error: "not_allowed" }, 403);
    await pool.query(
      `DELETE FROM sj_members WHERE trip_id = $1 AND member_id = $2`,
      [tripId, memberId],
    );
    return json({ ok: true });
  }

  return json({ error: "bad_request" }, 400);
}
