'use client';
import { useEffect, useState } from 'react';

type Cfg = Record<string, string>;

const FIELDS = [
  { key: 'bansos_enabled', label: 'Program Aktif', type: 'toggle' },
  { key: 'bansos_quota_total', label: 'Kuota Total', type: 'number' },
  { key: 'bansos_ram_mb', label: 'RAM (MB)', type: 'number' },
  { key: 'bansos_cpu_percent', label: 'CPU (%)', type: 'number' },
  { key: 'bansos_disk_mb', label: 'Disk (MB)', type: 'number' },
  { key: 'bansos_duration_days', label: 'Durasi (hari)', type: 'number' },
  { key: 'bansos_panel_url', label: 'Panel URL', type: 'text' },
  { key: 'bansos_panel_api_key', label: 'Panel API Key', type: 'password' },
  { key: 'bansos_panel_node_id', label: 'Node ID', type: 'number' },
  { key: 'bansos_panel_egg_id', label: 'Egg ID', type: 'number' },
  { key: 'bansos_panel_owner_id', label: 'Owner ID', type: 'number' },
  { key: 'bansos_whatsapp_channel_url', label: 'WhatsApp Channel URL', type: 'text' },
  { key: 'bansos_discord_url', label: 'Discord URL', type: 'text' },
  { key: 'bansos_telegram_url', label: 'Telegram URL', type: 'text' },
];

export default function BansosConfigPage() {
  const [cfg, setCfg] = useState<Cfg>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/api/admin/bansos/config')
      .then((r) => r.json())
      .then((d) => setCfg(d.config || {}))
      .finally(() => setLoading(false));
  }, []);

  async function save() {
    setSaving(true);
    setMsg('');
    const res = await fetch('/api/admin/bansos/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cfg),
    });
    setMsg(res.ok ? 'Disimpan' : 'Gagal');
    setSaving(false);
  }

  if (loading) return <div className="p-6 text-[13px]" style={{ color: 'var(--text-muted)' }}>Memuat...</div>;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <h1 className="text-[20px] font-semibold mb-4">Konfigurasi Bansos</h1>
      <div className="space-y-3">
        {FIELDS.map((f) => (
          <div key={f.key} className="rounded-lg border p-3" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
            <label className="text-[12px] block mb-1" style={{ color: 'var(--text-muted)' }}>{f.label}</label>
            {f.type === 'toggle' ? (
              <input type="checkbox" checked={cfg[f.key] === 'true' || cfg[f.key] === 'true'} onChange={(e) => setCfg({ ...cfg, [f.key]: e.target.checked ? 'true' : 'false' })} />
            ) : (
              <input
                type={f.type === 'password' ? 'password' : f.type === 'number' ? 'number' : 'text'}
                value={String(cfg[f.key] || '').replace(/^"|"$/g, '')}
                onChange={(e) => setCfg({ ...cfg, [f.key]: e.target.value })}
                className="w-full h-8 px-2 rounded border text-[13px] font-mono"
                style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              />
            )}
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
