import { query } from '@/lib/db';
import { getAdminSession, isSession } from '@/lib/auth-guard';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function AdminBansosPage() {
  const result = await getAdminSession();
  if (!isSession(result)) redirect('/admin/login');

  const { rows: apps } = await query<{
    id: string; status: string; server_name: string; server_type: string;
    created_at: string; email: string;
  }>(
    `SELECT ba.id, ba.status, ba.server_name, ba.server_type, ba.created_at, u.email
     FROM bansos_applications ba JOIN users u ON u.id = ba.user_id
     ORDER BY ba.created_at DESC LIMIT 50`
  );

  const { rows: stats } = await query<{ status: string; n: string }>(
    `SELECT status, COUNT(*) AS n FROM bansos_applications GROUP BY status`
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-[20px] font-semibold">Bansos Management</h1>
        <a href="/admin/bansos/config" className="h-8 px-3 rounded text-[12px] border" style={{ borderColor: 'var(--border)' }}>Konfigurasi</a>
      </div>
      <div className="grid grid-cols-4 gap-3 mb-6">
        {['PENDING', 'APPROVED', 'REJECTED', 'EXPIRED'].map((s) => (
          <div key={s} className="rounded-lg border p-3 text-center" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{s}</div>
            <div className="text-[20px] font-mono font-semibold">{stats.find((x) => x.status === s)?.n || 0}</div>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        {apps.map((a) => (
          <div key={a.id} className="rounded-lg border p-3 flex justify-between items-center" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <div>
              <div className="text-[13px] font-medium">{a.server_name}</div>
              <div className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>{a.email} · {a.server_type}</div>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded" style={{ background: a.status === 'APPROVED' ? 'var(--success)' : a.status === 'REJECTED' ? 'var(--danger)' : 'var(--warning)', color: 'white' }}>
              {a.status}
            </span>
          </div>
        ))}
        {apps.length === 0 && <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>Belum ada pengajuan.</p>}
      </div>
    </div>
  );
}
