import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdminSession, isSession } from '@/lib/auth-guard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const result = await getAdminSession();
  if (!isSession(result)) return result;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const reason = (body.reason as string) || 'other';
  const notes = (body.notes as string) || '';
  const permanent = !!body.permanent;

  await query(
    `UPDATE users SET is_banned = TRUE, ban_reason = $2, ban_until = $3 WHERE id = $1`,
    [id, reason, permanent ? null : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)]
  );

  await query(
    `INSERT INTO user_bans (user_id, reason, notes, banned_by, is_permanent) VALUES ($1, $2, $3, $4, $5)`,
    [id, reason, notes, result.user.id, permanent]
  );

  await query(
    `INSERT INTO audit_logs (admin_id, admin_email, action, target_type, target_id, metadata)
     VALUES ($1, $2, 'ban_user', 'user', $3, $4)`,
    [result.user.id, result.user.email, id, JSON.stringify({ reason, notes, permanent })]
  );

  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const result = await getAdminSession();
  if (!isSession(result)) return result;
  const { id } = await params;

  await query(`UPDATE users SET is_banned = FALSE, ban_reason = NULL, ban_until = NULL WHERE id = $1`, [id]);
  await query(
    `UPDATE user_bans SET unbanned_by = $2, unbanned_at = NOW() WHERE user_id = $1 AND unbanned_at IS NULL`,
    [id, result.user.id]
  );
  await query(
    `INSERT INTO audit_logs (admin_id, admin_email, action, target_type, target_id) VALUES ($1, $2, 'unban_user', 'user', $3)`,
    [result.user.id, result.user.email, id]
  );

  return NextResponse.json({ ok: true });
}
