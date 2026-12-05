import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getUserSession, isSession } from '@/lib/auth-guard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const result = await getUserSession();
  if (!isSession(result)) return result;
  const { id } = await params;

  const { rows: app } = await query<{ user_id: string; status: string }>(
    `SELECT user_id, status FROM bansos_applications WHERE id = $1`, [id]
  );
  if (!app[0] || app[0].user_id !== result.user.id || app[0].status !== 'PENDING') {
    return NextResponse.json({ error: 'Pengajuan tidak valid' }, { status: 400 });
  }

  const form = await req.formData();
  const file = form.get('file') as File | null;
  if (!file) return NextResponse.json({ error: 'File wajib' }, { status: 400 });
  if (file.size > 2 * 1024 * 1024) return NextResponse.json({ error: 'Max 2MB' }, { status: 400 });
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return NextResponse.json({ error: 'Format harus JPG/PNG/WebP' }, { status: 400 });
  }

  // Store as base64 data URL for simplicity (production: use Vercel Blob/S3)
  const buf = Buffer.from(await file.arrayBuffer());
  const dataUrl = `data:${file.type};base64,${buf.toString('base64')}`;

  const { rows } = await query<{ id: string }>(
    `INSERT INTO bansos_uploads (application_id, file_url, file_path, file_size, mime_type)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [id, dataUrl, `bansos/${id}/${Date.now()}`, file.size, file.type]
  );

  await query(
    `UPDATE bansos_applications SET promotion_groups_count = (
       SELECT COUNT(*) FROM bansos_uploads WHERE application_id = $1
     ) WHERE id = $1`,
    [id]
  );

  return NextResponse.json({ uploadId: rows[0].id });
}
