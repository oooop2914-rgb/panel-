import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdminSession, isSession } from '@/lib/auth-guard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const result = await getAdminSession();
  if (!isSession(result)) return result;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const reason = (body.reason as string) || '';
  if (reason.length < 20) return NextResponse.json({ error: 'Alasan minimal 20 karakter' }, { status: 400 });

  await query(
    `UPDATE bansos_applications SET status = 'REJECTED', rejection_reason = $2, reviewed_by = $3, reviewed_at = NOW() WHERE id = $1`,
    [id, reason, result.user.id]
  );
  await query(
    `INSERT INTO bansos_logs (application_id, admin_id, action, metadata) VALUES ($1, $2, 'rejected', $3)`,
    [id, result.user.id, JSON.stringify({ reason })]
  );
  await query(
    `INSERT INTO audit_logs (admin_id, admin_email, action, target_type, target_id, metadata) VALUES ($1, $2, 'reject_bansos', 'bansos', $3, $4)`,
    [result.user.id, result.user.email, id, JSON.stringify({ reason })]
  );

  return NextResponse.json({ ok: true });
}
