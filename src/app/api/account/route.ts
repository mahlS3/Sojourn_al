import { ensureBackupSchema } from "@/lib/backup-schema";
import { pool } from "@/lib/pg";
import { json, userIdFrom } from "@/lib/session";
import { deleteObjects, objectPath } from "@/lib/storage";


/**
 * Deletes the signed-in account and everything backed up under it: photo copies in storage,
 * every backed-up record, sessions and the sign-in itself. Trips on the phone stay on the phone.
 */
export async function DELETE(req: Request) {
  const userId = await userIdFrom(req);
  if (!userId) return json({ error: "signed_out" }, 401);
  await ensureBackupSchema();
  const media = await pool.query<{ id: string }>(`SELECT id FROM sj_records WHERE user_id = $1 AND tbl = 'media'`, [userId]);
  await deleteObjects(media.rows.flatMap((r) => ["thumb", "preview"].map((s) => objectPath(userId, r.id, s))));
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`DELETE FROM sj_records WHERE user_id = $1`, [userId]);
    await client.query(`DELETE FROM sj_shares WHERE user_id = $1`, [userId]);
    await client.query(`DELETE FROM sj_invites WHERE owner_id = $1`, [userId]);
    await client.query(`DELETE FROM sj_members WHERE member_id = $1 OR owner_id = $1`, [userId]);
    await client.query(`DELETE FROM "session" WHERE "userId" = $1`, [userId]);
    await client.query(`DELETE FROM "account" WHERE "userId" = $1`, [userId]);
    await client.query(`DELETE FROM "user" WHERE id = $1`, [userId]);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
  return json({ deleted: true });
}
