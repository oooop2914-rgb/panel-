'use client';
import { useEffect, useState } from 'react';

type Setting = { key: string; value: unknown };

export default function SettingsPage() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((r) => r.json())
      .then((d) => setSettings(d.settings || []))
      .finally(() => setLoading(false));
  }, []);

  async function save() {
    setSaving(true);
    setMsg('');
    const body: Record<string, unknown> = {};
    for (const s of settings) body[s.key] = s.value;
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setMsg(res.ok ? 'Disimpan' : 'Gagal');
    setSaving(false);
  }

  function update(key: string, value: string) {
    setSettings((prev) => prev.map((s) => (s.key === key ? { ...s, value } : s)));
  }

  if (loading) return <div className="p-6 text-[13px]" style={{ color: 'var(--text-muted)' }}>Memuat...</div>;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <h1 className="text-[20px] font-semibold mb-4">System Settings</h1>
      <div className="space-y-3">
        {settings.map((s) => (
          <div key={s.key} className="rounded-lg border p-3" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <label className="text-[12px] font-mono block mb-1" style={{ color: 'var(--text-muted)' }}>{s.key}</label>
            <input
              value={typeof s.value === 'string' ? s.value : JSON.stringify(s.value)}
              onChange={(e) => update(s.key, e.target.value)}
              className="w-full h-8 px-2 rounded border text-[13px] font-mono"
              style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
        ))}
      </div>
      <button onClick={save} disabled={saving} className="mt-4 h-9 px-4 rounded text-[13px] font-medium text-white disabled:opacity-50" style={{ background: 'var(--accent)' }}>
        {saving ? 'Menyimpan...' : 'Simpan'}
      </button>
      {msg && <p className="text-[12px] mt-2" style={{ color: 'var(--success)' }}>{msg}</p>}
    </div>
  );
}
