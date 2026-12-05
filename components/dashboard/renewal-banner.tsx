import { query } from '@/lib/db';
import { getUserSession, isSession } from '@/lib/auth-guard';
import Link from 'next/link';

export async function RenewalBanner() {
  const result = await getUserSession();
  if (!isSession(result)) return null;

  const { rows } = await query<{ n: string }>(
    `SELECT COUNT(*) AS n FROM servers WHERE user_id = $1 AND status = 'active' AND expires_at < NOW() + INTERVAL '7 days'`,
    [result.user.id]
  );
  const count = Number(rows[0]?.n || 0);
  if (count === 0) return null;

  return (
    <div className="rounded-lg border p-3 mb-4 flex justify-between items-center" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--warning)' }}>
      <span className="text-[13px]" style={{ color: 'var(--warning)' }}>{count} server akan expired dalam 7 hari</span>
      <Link href="/dashboard/server" className="text-[12px] font-medium" style={{ color: 'var(--accent)' }}>Lihat Server</Link>
    </div>
  );
}
