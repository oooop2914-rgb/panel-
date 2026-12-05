import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function ReviewsPage() {
  const { rows } = await query<{ rating: number; title: string | null; comment: string; created_at: string; name: string | null }>(
    `SELECT r.rating, r.title, r.comment, r.created_at, CASE WHEN r.is_anonymous THEN NULL ELSE u.name END AS name
     FROM reviews r JOIN users u ON u.id = r.user_id
     WHERE r.is_visible = TRUE AND r.rating >= 4
     ORDER BY r.created_at DESC LIMIT 20`
  );

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-[24px] font-semibold mb-2">Reviews</h1>
      <p className="text-[14px] mb-6" style={{ color: 'var(--text-secondary)' }}>Apa kata pengguna.</p>
      <div className="space-y-3">
        {rows.map((r, i) => (
          <div key={i} className="rounded-lg border p-4" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <div className="flex justify-between">
              <span className="text-[13px] font-medium">{r.name || 'Anonim'}</span>
              <span className="text-[12px] font-mono">{'★'.repeat(r.rating)}</span>
            </div>
            {r.title && <div className="text-[13px] mt-1">{r.title}</div>}
            <p className="text-[12px] mt-2" style={{ color: 'var(--text-secondary)' }}>{r.comment}</p>
            <div className="text-[11px] mt-2 font-mono" style={{ color: 'var(--text-muted)' }}>
              {new Date(r.created_at).toLocaleDateString('id-ID')}
            </div>
          </div>
        ))}
        {rows.length === 0 && <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>Belum ada review.</p>}
      </div>
    </div>
  );
}
