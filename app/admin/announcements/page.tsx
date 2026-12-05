import { query } from '@/lib/db';
import { getAdminSession, isSession } from '@/lib/auth-guard';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function AnnouncementsPage() {
  const result = await getAdminSession();
  if (!isSession(result)) redirect('/admin/login');

  const { rows } = await query<{ id: string; title: string; type: string; target: string; sent_at: string | null; created_at: string }>(
    `SELECT id, title, type, target, sent_at, created_at FROM announcements ORDER BY created_at DESC LIMIT 50`
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-[20px] font-semibold mb-4">Announcements</h1>
      <div className="space-y-2">
        {rows.map((a) => (
          <div key={a.id} className="rounded-lg border p-3 flex justify-between" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <div>
              <div className="text-[13px] font-medium">{a.title}</div>
              <div className="text-[11px] font-mono mt-1" style={{ color: 'var(--text-muted)' }}>{a.type} · {a.target}</div>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded" style={{ background: a.sent_at ? 'var(--success)' : 'var(--bg-elevated)', color: a.sent_at ? 'white' : 'var(--text-secondary)' }}>
              {a.sent_at ? 'Terkirim' : 'Draft'}
            </span>
          </div>
        ))}
        {rows.length === 0 && <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>Belum ada announcement.</p>}
      </div>
    </div>
  );
}
