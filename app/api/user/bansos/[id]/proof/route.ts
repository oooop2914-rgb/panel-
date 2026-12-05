import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getUserSession, isSession } from '@/lib/auth-guard';

export const dynamic = 'force-dynamic';

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const result = await getUserSession();
  if (!isSession(result)) return result;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const uploadId = body.uploadId as string;

  await query(
    `DELETE FROM bansos_uploads WHERE id = $1 AND application_id = $2`,
    [uploadId, id]
  );
  await query(
    `UPDATE bansos_applications SET promotion_groups_count = (
       SELECT COUNT(*) FROM bansos_uploads WHERE application_id = $1
     ) WHERE id = $1`,
    [id]
  );

  return NextResponse.json({ ok: true });
}
