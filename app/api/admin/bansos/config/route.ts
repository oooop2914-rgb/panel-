import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdminSession, isSession } from '@/lib/auth-guard';

export const dynamic = 'force-dynamic';

export async function GET() {
  const result = await getAdminSession();
  if (!isSession(result)) return result;
  const { rows } = await query<{ key: string; value: unknown }>(
    `SELECT key, value FROM bansos_config`
  );
  const config: Record<string, string> = {};
  for (const r of rows) config[r.key] = typeof r.value === 'string' ? r.value : JSON.stringify(r.value);
  return NextResponse.json({ config });
}

export async function PATCH(req: NextRequest) {
  const result = await getAdminSession();
  if (!isSession(result)) return result;
  const body = await req.json().catch(() => ({}));

  for (const [key, value] of Object.entries(body)) {
    const v = typeof value === 'string' ? value : JSON.stringify(value);
    await query(
      `INSERT INTO bansos_config (key, value) VALUES ($1, $2::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = $2::jsonb, updated_at = NOW()`,
      [key, JSON.stringify(v)]
    );
  }

  await query(
    `INSERT INTO audit_logs (admin_id, admin_email, action, metadata) VALUES ($1, $2, 'update_bansos_config', $3)`,
    [result.user.id, result.user.email, JSON.stringify({ keys: Object.keys(body) })]
  );

  return NextResponse.json({ ok: true });
}
