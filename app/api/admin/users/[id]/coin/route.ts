import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdminSession, isSession } from '@/lib/auth-guard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const result = await getAdminSession();
  if (!isSession(result)) return result;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const amount = Number(body.amount) || 0;
  const reason = (body.reason as string) || 'admin_grant';
  const notes = (body.notes as string) || '';

  if (amount === 0) return NextResponse.json({ error: 'Amount tidak boleh 0' }, { status: 400 });

  const { rows: before } = await query<{ coin: number }>(`SELECT coin FROM users WHERE id = $1`, [id]);
  if (!before[0]) return NextResponse.json({ error: 'User tidak ditemukan' }, { status: 404 });

  await query(`UPDATE users SET coin = coin + $2 WHERE id = $1`, [id, amount]);
  await query(
    `INSERT INTO coin_transactions (user_id, amount, type, reason, admin_id) VALUES ($1, $2, 'admin_adjust', $3, $4)`,
    [id, amount, reason, result.user.id]
  );
  await query(
    `INSERT INTO audit_logs (admin_id, admin_email, action, target_type, target_id, metadata)
     VALUES ($1, $2, 'adjust_coin', 'user', $3, $4)`,
    [result.user.id, result.user.email, id, JSON.stringify({ amount, reason, notes, coin_before: before[0].coin, coin_after: before[0].coin + amount })]
  );

  return NextResponse.json({ ok: true, newCoin: before[0].coin + amount });
}
