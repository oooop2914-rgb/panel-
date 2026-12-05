import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdminSession, isSession } from '@/lib/auth-guard';

export const dynamic = 'force-dynamic';

async function getBansosConfig(key: string): Promise<string> {
  const { rows } = await query<{ value: unknown }>(
    `SELECT value FROM bansos_config WHERE key = $1`, [key]
  );
  const v = rows[0]?.value;
  if (typeof v === 'string') return v.replace(/^"|"$/g, '');
  return String(v ?? '');
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const result = await getAdminSession();
  if (!isSession(result)) return result;
  const { id } = await params;

  const { rows: app } = await query<{ user_id: string; server_name: string; server_type: string; status: string; promotion_groups_count: number }>(
    `SELECT user_id, server_name, server_type, status, promotion_groups_count FROM bansos_applications WHERE id = $1`, [id]
  );
  if (!app[0] || app[0].status !== 'PENDING') {
    return NextResponse.json({ error: 'Pengajuan tidak valid' }, { status: 400 });
  }
  if (app[0].promotion_groups_count < 5) {
    return NextResponse.json({ error: 'Bukti promosi kurang dari 5 foto' }, { status: 400 });
  }

  // Get bansos panel config
  const panelUrl = await getBansosConfig('bansos_panel_url');
  const nodeId = Number(await getBansosConfig('bansos_panel_node_id')) || 1;
  const eggId = Number(await getBansosConfig('bansos_panel_egg_id')) || 1;
  const durationDays = Number(await getBansosConfig('bansos_duration_days')) || 30;
  const ramMb = Number(await getBansosConfig('bansos_ram_mb')) || 5120;

  const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);

  // Find or create panel_server record for bansos
  let panelServerId: string | null = null;
  if (panelUrl) {
    const { rows: existing } = await query<{ id: string }>(
      `SELECT id FROM panel_servers WHERE panel_url = $1 LIMIT 1`, [panelUrl]
    );
    if (existing[0]) {
      panelServerId = existing[0].id;
    } else {
      const { rows: created } = await query<{ id: string }>(
        `INSERT INTO panel_servers (slug, name, panel_url, is_active, min_tier) VALUES ($1, $2, $3, TRUE, 'USER') RETURNING id`,
        ['bansos', 'Bansos Panel', panelUrl]
      );
      panelServerId = created[0].id;
    }
  }

  const { rows: server } = await query<{ id: string }>(
    `INSERT INTO servers (user_id, name, ram, status, is_bansos, bansos_application_id, expires_at, panel_server_id, node_id, egg_id)
     VALUES ($1, $2, $3, 'active', TRUE, $4, $5, $6, $7, $8)
     RETURNING id`,
    [app[0].user_id, app[0].server_name, ramMb, id, expiresAt, panelServerId, nodeId, eggId]
  );

  await query(
    `UPDATE bansos_applications SET status = 'APPROVED', reviewed_by = $2, reviewed_at = NOW(), bansos_server_id = $3, expires_at = $4 WHERE id = $1`,
    [id, result.user.id, server[0].id, expiresAt]
  );
  await query(
    `UPDATE bansos_config SET value = (COALESCE(value::text, '0')::int + 1)::text::jsonb WHERE key = 'bansos_quota_used'`
  );
  await query(
    `INSERT INTO bansos_logs (application_id, admin_id, action, metadata) VALUES ($1, $2, 'approved', $3)`,
    [id, result.user.id, JSON.stringify({ server_id: server[0].id, panel_url: panelUrl })]
  );
  await query(
    `INSERT INTO audit_logs (admin_id, admin_email, action, target_type, target_id, metadata) VALUES ($1, $2, 'approve_bansos', 'bansos', $3, $4)`,
    [result.user.id, result.user.email, id, JSON.stringify({ server_id: server[0].id })]
  );

  return NextResponse.json({ ok: true, serverId: server[0].id, panelUrl });
}
