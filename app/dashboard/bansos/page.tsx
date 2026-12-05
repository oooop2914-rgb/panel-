import { query } from '@/lib/db';
import { getUserSession, isSession } from '@/lib/auth-guard';
import { redirect } from 'next/navigation';
import { checkBansosEligibility } from '@/lib/bansos';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function BansosPage() {
  const result = await getUserSession();
  if (!isSession(result)) redirect('/login');

  const { eligible, reasons, config } = await checkBansosEligibility(result.user.id);

  const { rows: apps } = await query<{
    id: string; status: string; server_name: string; server_type: string;
    reason: string; created_at: string; rejection_reason: string | null;
  }>(
    `SELECT id, status, server_name, server_type, reason, created_at, rejection_reason
     FROM bansos_applications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [result.user.id]
  );
  const app = apps[0];

  const enabled = config.bansos_enabled === true || config.bansos_enabled === 'true';
  const promoText = String(config.bansos_promotion_text || '');

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-[20px] font-semibold">Bansos</h1>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
            Bantuan Hosting — Panel premium gratis
          </p>
        </div>
        <span className="text-[11px] px-2 py-0.5 rounded" style={{ background: enabled ? 'var(--success)' : 'var(--danger)', color: 'white' }}>
          {enabled ? 'Program Aktif' : 'Program Ditutup'}
        </span>
      </div>

      <div className="rounded-lg border p-5 mb-4" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
        <h2 className="text-[14px] font-medium mb-3">Spesifikasi Server</h2>
        <div className="grid grid-cols-2 gap-3 text-[13px]">
          <div>RAM: <span className="font-mono">5 GB</span></div>
          <div>CPU: <span className="font-mono">200%</span></div>
          <div>Disk: <span className="font-mono">15 GB</span></div>
          <div>Durasi: <span className="font-mono">30 hari</span></div>
        </div>
        <div className="text-[12px] mt-3" style={{ color: 'var(--text-muted)' }}>
          Kuota: {String(config.bansos_quota_used || 0)}/{String(config.bansos_quota_total || 50)}
        </div>
      </div>

      <div className="rounded-lg border p-5 mb-4" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
        <h2 className="text-[14px] font-medium mb-3">Persyaratan</h2>
        <ol className="text-[13px] space-y-2" style={{ color: 'var(--text-secondary)' }}>
          <li>1. Join Saluran WhatsApp Free Panel Xuri</li>
          <li>2. Promosikan ke minimal 5 grup WhatsApp</li>
          <li>3. Upload foto bukti untuk setiap grup</li>
          <li>4. Admin akan verifikasi manual</li>
        </ol>
        {promoText && (
          <div className="mt-3 p-3 rounded border text-[12px] whitespace-pre-wrap" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
            {promoText}
          </div>
        )}
      </div>

      {app ? (
        <div className="rounded-lg border p-5" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
          <h2 className="text-[14px] font-medium mb-2">Status Pengajuan</h2>
          <div className="flex justify-between items-center mb-2">
            <span className="text-[13px]">{app.server_name}</span>
            <span className="text-[11px] px-2 py-0.5 rounded" style={{ background: app.status === 'APPROVED' ? 'var(--success)' : app.status === 'REJECTED' ? 'var(--danger)' : 'var(--warning)', color: 'white' }}>
              {app.status}
            </span>
          </div>
          <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>{app.reason}</p>
          {app.rejection_reason && <p className="text-[12px] mt-2" style={{ color: 'var(--danger)' }}>Alasan: {app.rejection_reason}</p>}
          <div className="text-[11px] mt-2 font-mono" style={{ color: 'var(--text-muted)' }}>
            {new Date(app.created_at).toLocaleDateString('id-ID')}
          </div>
        </div>
      ) : eligible ? (
        <Link href="/dashboard/bansos/apply" className="inline-block h-10 px-6 rounded text-[13px] font-medium text-white" style={{ background: 'var(--accent)' }}>
          Ajukan Bansos
        </Link>
      ) : (
        <div className="rounded-lg border p-4" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>Tidak eligible: {reasons.join(', ')}</p>
        </div>
      )}
    </div>
  );
}
