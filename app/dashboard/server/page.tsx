import { query } from '@/lib/db';
import { getUserSession, isSession } from '@/lib/auth-guard';
import { redirect } from 'next/navigation';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function ServerListPage() {
  const result = await getUserSession();
  if (!isSession(result)) redirect('/login');

  const { rows } = await query<{
    id: string; name: string; status: string; ram: number; created_at: string;
    pterodactyl_uuid: string | null; panel_url: string | null;
  }>(
    `SELECT s.id, s.name, s.status, s.ram, s.created_at, s.pterodactyl_uuid, pc.panel_url
     FROM servers s
     LEFT JOIN panel_credentials pc ON pc.id = s.panel_credential_id
     WHERE s.user_id = $1 AND s.status != 'deleted'
     ORDER BY s.created_at DESC`,
    [result.user.id]
  );

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-[20px] font-semibold">Server Kamu</h1>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>{rows.length} server aktif</p>
        </div>
        <Link href="/dashboard/create" className="h-9 px-4 rounded text-[13px] font-medium text-white flex items-center" style={{ background: 'var(--accent)' }}>
          + Tambah Server
        </Link>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rows.map((s) => (
          <div key={s.id} className="rounded-lg border p-5" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <div className="flex justify-between items-start">
              <div className="text-[14px] font-medium">{s.name}</div>
              <span className="text-[11px] px-2 py-0.5 rounded" style={{ background: s.status === 'active' ? 'var(--success)' : 'var(--danger)', color: 'white' }}>
                {s.status}
              </span>
            </div>
            <div className="text-[12px] mt-2" style={{ color: 'var(--text-secondary)' }}>{s.ram} MB RAM</div>
            <div className="text-[11px] mt-1 font-mono" style={{ color: 'var(--text-muted)' }}>
              {new Date(s.created_at).toLocaleDateString('id-ID')}
            </div>
            {s.panel_url && s.pterodactyl_uuid && (
              <a href={`${s.panel_url}/server/${s.pterodactyl_uuid}`} target="_blank" rel="noreferrer" className="inline-block mt-4 h-8 px-3 rounded text-[12px] font-medium text-white" style={{ background: 'var(--accent)' }}>
                Buka Panel
              </a>
            )}
          </div>
        ))}
      </div>
      {rows.length === 0 && (
        <div className="rounded-lg border border-dashed p-12 text-center" style={{ borderColor: 'var(--border)' }}>
          <p className="text-[14px] font-medium">Belum ada server</p>
          <p className="text-[13px] mt-1" style={{ color: 'var(--text-secondary)' }}>Buat server pertama kamu</p>
          <Link href="/dashboard/create" className="inline-block mt-4 h-9 px-4 rounded text-[13px] font-medium text-white" style={{ background: 'var(--accent)' }}>
            Buat Server
          </Link>
        </div>
      )}
    </div>
  );
}
