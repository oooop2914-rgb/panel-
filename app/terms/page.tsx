import { query } from '@/lib/db';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function TermsPage() {
  const { rows } = await query<{ content: string; version: string; published_at: string }>(
    `SELECT content, version, published_at FROM legal_documents WHERE type = 'terms' AND is_active = TRUE ORDER BY published_at DESC LIMIT 1`
  );

  const doc = rows[0];

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="text-[13px] mb-4" style={{ color: 'var(--text-secondary)' }}>
        <Link href="/">Beranda</Link> / Terms of Service
      </div>
      <h1 className="text-[28px] font-semibold mb-2">Terms of Service</h1>
      {doc ? (
        <>
          <p className="text-[13px] mb-6" style={{ color: 'var(--text-muted)' }}>
            Versi {doc.version} · Terakhir diperbarui: {new Date(doc.published_at).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })}
          </p>
          <div className="prose prose-invert max-w-none text-[14px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <pre className="whitespace-pre-wrap font-sans">{doc.content}</pre>
          </div>
        </>
      ) : (
        <div className="text-center py-12">
          <p className="text-[16px] font-medium">Terms belum tersedia</p>
          <p className="text-[13px] mt-2" style={{ color: 'var(--text-secondary)' }}>Silakan coba lagi nanti.</p>
        </div>
      )}
    </div>
  );
}
