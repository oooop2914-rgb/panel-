import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '') || req.nextUrl.searchParams.get('secret');
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { rows } = await query<{ id: string; name: string; user_id: string; email: string; expires_at: string }>(
    `SELECT s.id, s.name, s.user_id, u.email, s.expires_at
     FROM servers s JOIN users u ON u.id = s.user_id
     WHERE s.status = 'active' AND s.expires_at BETWEEN NOW() AND NOW() + INTERVAL '7 days'`
  );

  // Log reminder (email/telegram send would go here)
  for (const s of rows) {
    await query(
      `INSERT INTO event_logs (event_type, severity, user_id, message, metadata)
       VALUES ('server.renewal_reminder', 'info', $1, $2, $3)`,
      [s.user_id, `Reminder: server ${s.name} expires soon`, JSON.stringify({ server_id: s.id, expires_at: s.expires_at })]
    );
  }

  return NextResponse.json({ ok: true, reminded: rows.length });
}
