import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getUserSession, isSession } from '@/lib/auth-guard';
import { checkBansosEligibility } from '@/lib/bansos';

export const dynamic = 'force-dynamic';

export async function GET() {
  const result = await getUserSession();
  if (!isSession(result)) return result;
  const elig = await checkBansosEligibility(result.user.id);
  const { rows } = await query(
    `SELECT * FROM bansos_applications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [result.user.id]
  );
  return NextResponse.json({ ...elig, application: rows[0] || null });
}

export async function POST(req: NextRequest) {
  const result = await getUserSession();
  if (!isSession(result)) return result;

  const body = await req.json().catch(() => ({}));
  const { serverName, serverType, reason, whatsappNumber, whatsappChannelJoined, termsAccepted } = body;

  if (!termsAccepted) return NextResponse.json({ error: 'Harus menyetujui terms' }, { status: 400 });
  if (!whatsappChannelJoined) return NextResponse.json({ error: 'Harus join saluran WhatsApp' }, { status: 400 });
  if (!reason || reason.length < 50) return NextResponse.json({ error: 'Alasan minimal 50 karakter' }, { status: 400 });

  const elig = await checkBansosEligibility(result.user.id);
  if (!elig.eligible) return NextResponse.json({ error: elig.reasons.join(', ') }, { status: 400 });

  const { rows } = await query<{ id: string }>(
    `INSERT INTO bansos_applications (user_id, server_name, server_type, reason, whatsapp_number, whatsapp_channel_joined, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'PENDING') RETURNING id`,
    [result.user.id, serverName, serverType, reason, whatsappNumber || null, true]
  );

  await query(
    `INSERT INTO bansos_logs (application_id, user_id, action) VALUES ($1, $2, 'submitted')`,
    [rows[0].id, result.user.id]
  );

  return NextResponse.json({ id: rows[0].id });
}
