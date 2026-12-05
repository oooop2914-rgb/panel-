'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type Credential = { id: string; username: string; label: string; is_primary: boolean; active_servers: number; panel_name: string };
type Egg = { id: number; name: string; display_name: string | null };
type Node = { id: number; name: string; fqdn: string };

export default function CreateServerPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [creds, setCreds] = useState<Credential[]>([]);
  const [eggs, setEggs] = useState<Egg[]>([]);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [selectedCred, setSelectedCred] = useState('');
  const [name, setName] = useState('');
  const [eggId, setEggId] = useState(0);
  const [nodeId, setNodeId] = useState(0);
  const [ram, setRam] = useState(1024);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/user/panel-credential').then((r) => r.json()).then((d) => {
      if (d.credential) setCreds([{ id: 'primary', username: d.credential.username, label: 'Utama', is_primary: true, active_servers: 0, panel_name: d.credential.name }]);
    });
    fetch('/api/user/eggs').then((r) => r.json()).then((d) => setEggs(d.eggs || [])).catch(() => {});
    fetch('/api/user/nodes').then((r) => r.json()).then((d) => setNodes(d.nodes || [])).catch(() => {});
  }, []);

  async function submit() {
    if (!name || name.length < 3) { setError('Nama minimal 3 karakter'); return; }
    setLoading(true);
    setError('');
    const res = await fetch('/api/user/create-server', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, eggId, nodeId, ram, panelCredentialId: selectedCred }),
    });
    const data = await res.json();
    if (res.ok) {
      router.push('/dashboard/server');
    } else {
      setError(data.error || 'Gagal membuat server');
    }
    setLoading(false);
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-6">
      <h1 className="text-[20px] font-semibold mb-1">Buat Server Baru</h1>
      <p className="text-[12px] mb-6" style={{ color: 'var(--text-muted)' }}>Langkah {step} dari 2</p>

      {step === 1 && (
        <div className="space-y-3">
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>Pilih akun panel</p>
          {creds.map((c) => (
            <label key={c.id} className="block rounded-lg border p-4 cursor-pointer" style={{ background: selectedCred === c.id ? 'var(--bg-elevated)' : 'var(--bg-surface)', borderColor: selectedCred === c.id ? 'var(--accent)' : 'var(--border)' }}>
              <input type="radio" name="cred" value={c.id} checked={selectedCred === c.id} onChange={() => setSelectedCred(c.id)} className="mr-2" />
              <span className="text-[14px] font-medium font-mono">{c.username}</span>
              <span className="text-[12px] ml-2" style={{ color: 'var(--text-muted)' }}>{c.panel_name}</span>
            </label>
          ))}
          {creds.length === 0 && <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>Belum ada akun panel. Buat dulu di halaman Panel.</p>}
          <button onClick={() => selectedCred && setStep(2)} disabled={!selectedCred} className="h-9 px-4 rounded text-[13px] font-medium text-white disabled:opacity-50" style={{ background: 'var(--accent)' }}>
            Lanjut
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div>
            <label className="text-[12px] block mb-1" style={{ color: 'var(--text-muted)' }}>Nama server</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full h-9 px-3 rounded border text-[13px]" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-primary)' }} placeholder="server-saya" />
          </div>
          <div>
            <label className="text-[12px] block mb-1" style={{ color: 'var(--text-muted)' }}>Egg</label>
            <select value={eggId} onChange={(e) => setEggId(Number(e.target.value))} className="w-full h-9 px-3 rounded border text-[13px]" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
              <option value={0}>Pilih egg</option>
              {eggs.map((e) => <option key={e.id} value={e.id}>{e.display_name || e.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[12px] block mb-1" style={{ color: 'var(--text-muted)' }}>RAM (MB)</label>
            <div className="flex gap-2">
              {[1024, 2048, 4096].map((r) => (
                <button key={r} onClick={() => setRam(r)} className="h-8 px-3 rounded text-[12px] border" style={{ background: ram === r ? 'var(--accent)' : 'var(--bg-elevated)', color: ram === r ? 'white' : 'var(--text-secondary)', borderColor: 'var(--border)' }}>
                  {r / 1024} GB
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-[12px] block mb-1" style={{ color: 'var(--text-muted)' }}>Node</label>
            <select value={nodeId} onChange={(e) => setNodeId(Number(e.target.value))} className="w-full h-9 px-3 rounded border text-[13px]" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
              <option value={0}>Pilih node</option>
              {nodes.map((n) => <option key={n.id} value={n.id}>{n.name} ({n.fqdn})</option>)}
            </select>
          </div>
          {error && <p className="text-[12px]" style={{ color: 'var(--danger)' }}>{error}</p>}
          <div className="flex gap-2">
            <button onClick={() => setStep(1)} className="h-9 px-4 rounded text-[13px] border" style={{ borderColor: 'var(--border)' }}>Kembali</button>
            <button onClick={submit} disabled={loading || !name || !eggId} className="h-9 px-4 rounded text-[13px] font-medium text-white disabled:opacity-50" style={{ background: 'var(--accent)' }}>
              {loading ? 'Membuat...' : 'Buat Server'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
