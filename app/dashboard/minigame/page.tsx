'use client';
import { useEffect, useState } from 'react';

export default function MinigamePage() {
  const [tab, setTab] = useState<'checkin' | 'spin'>('checkin');
  const [status, setStatus] = useState<{ canCheckin: boolean; currentStreak: number; nextReward: number } | null>(null);
  const [checkinResult, setCheckinResult] = useState('');
  const [spinResult, setSpinResult] = useState('');
  const [loading, setLoading] = useState(false);

  async function loadCheckin() {
    const res = await fetch('/api/user/checkin');
    if (res.ok) setStatus(await res.json());
  }

  useEffect(() => { loadCheckin(); }, []);

  async function checkin() {
    setLoading(true);
    setCheckinResult('');
    const res = await fetch('/api/user/checkin', { method: 'POST' });
    const data = await res.json();
    setCheckinResult(res.ok ? `+${data.coinEarned} coin · Streak ${data.newStreak}` : data.error || 'Gagal');
    if (res.ok) loadCheckin();
    setLoading(false);
  }

  async function spin() {
    setLoading(true);
    setSpinResult('');
    const res = await fetch('/api/user/minigame/spin', { method: 'POST' });
    const data = await res.json();
    setSpinResult(res.ok ? `${data.label} (+${data.coinWon} coin)` : data.error || 'Gagal');
    setLoading(false);
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-6">
      <div className="flex gap-2 mb-4">
        {(['checkin', 'spin'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className="h-8 px-3 rounded text-[12px] border" style={{ background: tab === t ? 'var(--accent)' : 'var(--bg-elevated)', color: tab === t ? 'white' : 'var(--text-secondary)', borderColor: 'var(--border)' }}>
            {t === 'checkin' ? 'Check-in' : 'Spin Wheel'}
          </button>
        ))}
      </div>

      {tab === 'checkin' && (
        <div className="rounded-lg border p-6 text-center" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
          <div className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>Streak saat ini</div>
          <div className="text-[32px] font-semibold font-mono my-2">{status?.currentStreak ?? 0}</div>
          <div className="text-[12px] mb-4" style={{ color: 'var(--text-muted)' }}>Reward berikutnya: {status?.nextReward ?? 10} coin</div>
          <button onClick={checkin} disabled={loading || !status?.canCheckin} className="h-10 px-6 rounded text-[13px] font-medium text-white disabled:opacity-50" style={{ background: 'var(--accent)' }}>
            {loading ? 'Memproses...' : status?.canCheckin ? 'Check-in Hari Ini' : 'Sudah Check-in'}
          </button>
          {checkinResult && <p className="text-[13px] mt-3" style={{ color: 'var(--success)' }}>{checkinResult}</p>}
        </div>
      )}

      {tab === 'spin' && (
        <div className="rounded-lg border p-6 text-center" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
          <div className="text-[13px] mb-4" style={{ color: 'var(--text-secondary)' }}>Spin untuk dapat coin. Cooldown 6 jam.</div>
          <button onClick={spin} disabled={loading} className="h-10 px-6 rounded text-[13px] font-medium text-white disabled:opacity-50" style={{ background: 'var(--accent)' }}>
            {loading ? 'Memutar...' : 'Spin'}
          </button>
          {spinResult && <p className="text-[13px] mt-3" style={{ color: 'var(--success)' }}>{spinResult}</p>}
        </div>
      )}
    </div>
  );
}
