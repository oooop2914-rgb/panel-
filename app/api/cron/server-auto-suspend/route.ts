import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const secret = req.headers.get('authorization')?.replace('Bearer ', '') || req.nextUrl.searchParams.get('secret');
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { rows } = await query<{ id: string }>(
    `UPDATE servers SET status = 'suspended'
     WHERE status = 'active' AND expires_at < NOW() - INTERVAL '3 days'
     RETURNING id`
  );

  return NextResponse.json({ ok: true, suspended: rows.length });
}
