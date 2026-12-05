'use client';
import { useEffect, useState } from 'react';

export default function ReferralPage() {
  const [data, setData] = useState<{ code: string | null; totalReferrals: number; totalReward: number } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/user/referral').then((r) => r.json()).then(setData);
  }, []);

  function copy() {
    if (!data?.code) return;
    navigator.clipboard.writeText(`https://ptdl.zurihost.my.id/register?ref=${data.code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-6">
      <h1 className="text-[20px] font-semibold mb-4">Referral</h1>
      <div className="rounded-lg border p-5 space-y-3" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
        <div className="flex justify-between items-center">
          <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Kode</span>
          <span className="text-[14px] font-mono font-medium">{data?.code || '-'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Total referral</span>
          <span className="text-[13px] font-mono">{data?.totalReferrals ?? 0}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>Total bonus</span>
          <span className="text-[13px] font-mono">{data?.totalReward ?? 0} coin</span>
        </div>
        <button onClick={copy} className="h-9 px-4 rounded text-[13px] font-medium text-white" style={{ background: 'var(--accent)' }}>
          {copied ? 'Disalin' : 'Salin Link'}
        </button>
      </div>
    </div>
  );
}
