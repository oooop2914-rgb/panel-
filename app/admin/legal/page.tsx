import { query } from '@/lib/db';
import { getAdminSession, isSession } from '@/lib/auth-guard';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function AdminLegalPage() {
  const result = await getAdminSession();
  if (!isSession(result)) redirect('/admin/login');

  const { rows } = await query<{ id: string; type: string; version: string; is_active: boolean; published_at: string | null }>(
    `SELECT id, type, version, is_active, published_at FROM legal_documents ORDER BY type, published_at DESC NULLS LAST`
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-[20px] font-semibold mb-4">Legal Documents</h1>
      <div className="space-y-2">
        {rows.map((d) => (
          <div key={d.id} className="rounded-lg border p-3 flex justify-between items-center" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <div>
              <span className="text-[12px] px-2 py-0.5 rounded mr-2" style={{ background: 'var(--bg-elevated)' }}>{d.type}</span>
              <span className="text-[13px] font-mono">v{d.version}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[11px] px-2 py-0.5 rounded" style={{ background: d.is_active ? 'var(--success)' : 'var(--bg-elevated)', color: d.is_active ? 'white' : 'var(--text-secondary)' }}>
                {d.is_active ? 'Aktif' : 'Draft'}
              </span>
              <span className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                {d.published_at ? new Date(d.published_at).toLocaleDateString('id-ID') : '-'}
              </span>
            </div>
          </div>
        ))}
        {rows.length === 0 && <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>Belum ada dokumen legal.</p>}
      </div>
    </div>
  );
}
