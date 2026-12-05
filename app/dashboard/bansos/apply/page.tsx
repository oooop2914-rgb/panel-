'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function BansosApplyPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [whatsapp, setWhatsapp] = useState('');
  const [joined, setJoined] = useState(false);
  const [serverName, setServerName] = useState('');
  const [serverType, setServerType] = useState('nodejs');
  const [reason, setReason] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function addFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) { setError('Max 2MB'); return; }
    if (files.length >= 5) return;
    setFiles([...files, f]);
    setError('');
  }

  async function submit() {
    if (reason.length < 50) { setError('Alasan minimal 50 karakter'); return; }
    if (files.length < 5) { setError('Upload minimal 5 bukti'); return; }
    setLoading(true);
    setError('');

    const res = await fetch('/api/user/bansos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serverName, serverType, reason, whatsappNumber: whatsapp, whatsappChannelJoined: joined, termsAccepted: true }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Gagal'); setLoading(false); return; }

    const appId = data.id;
    for (const f of files) {
      const fd = new FormData();
      fd.append('file', f);
      await fetch(`/api/user/bansos/${appId}/upload`, { method: 'POST', body: fd });
    }

    router.push('/dashboard/bansos');
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-6">
      <h1 className="text-[20px] font-semibold mb-1">Ajukan Bansos</h1>
      <p className="text-[12px] mb-6" style={{ color: 'var(--text-muted)' }}>Langkah {step} dari 3</p>

      {step === 1 && (
        <div className="space-y-4">
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>Gabung Saluran WhatsApp Free Panel Xuri Official</p>
          <a href="https://whatsapp.com/channel" target="_blank" rel="noreferrer" className="inline-block h-9 px-4 rounded text-[13px] font-medium text-white" style={{ background: 'var(--accent)' }}>
            Gabung Saluran
          </a>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="joined" checked={joined} onChange={(e) => setJoined(e.target.checked)} />
            <label htmlFor="joined" className="text-[13px]">Saya sudah bergabung</label>
          </div>
          <div>
            <label className="text-[12px] block mb-1" style={{ color: 'var(--text-muted)' }}>Nomor WhatsApp</label>
            <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="628xxx" className="w-full h-9 px-3 rounded border text-[13px]" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
          </div>
          <button onClick={() => joined && setStep(2)} disabled={!joined} className="h-9 px-4 rounded text-[13px] font-medium text-white disabled:opacity-50" style={{ background: 'var(--accent)' }}>
            Lanjut
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>Upload 5 foto bukti promosi (max 2MB, JPG/PNG/WebP)</p>
          <div className="grid grid-cols-5 gap-2">
            {[0,1,2,3,4].map((i) => (
              <label key={i} className="aspect-square rounded border border-dashed flex items-center justify-center cursor-pointer text-[11px]" style={{ borderColor: 'var(--border)', background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
                {files[i] ? files[i].name.slice(0, 8) : `Slot ${i+1}`}
                <input type="file" accept="image/*" onChange={addFile} className="hidden" />
              </label>
            ))}
          </div>
          <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>{files.length}/5 terupload</p>
          <button onClick={() => files.length >= 5 && setStep(3)} disabled={files.length < 5} className="h-9 px-4 rounded text-[13px] font-medium text-white disabled:opacity-50" style={{ background: 'var(--accent)' }}>
            Lanjut ke Data Server
          </button>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div>
            <label className="text-[12px] block mb-1" style={{ color: 'var(--text-muted)' }}>Nama server</label>
            <input value={serverName} onChange={(e) => setServerName(e.target.value)} className="w-full h-9 px-3 rounded border text-[13px]" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <label className="text-[12px] block mb-1" style={{ color: 'var(--text-muted)' }}>Tipe</label>
            <select value={serverType} onChange={(e) => setServerType(e.target.value)} className="w-full h-9 px-3 rounded border text-[13px]" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
              <option value="nodejs">Node.js</option>
              <option value="python">Python</option>
              <option value="minecraft">Minecraft</option>
            </select>
          </div>
          <div>
            <label className="text-[12px] block mb-1" style={{ color: 'var(--text-muted)' }}>Alasan (min 50 karakter)</label>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} className="w-full px-3 py-2 rounded border text-[13px]" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-primary)' }} />
          </div>
          {error && <p className="text-[12px]" style={{ color: 'var(--danger)' }}>{error}</p>}
          <div className="flex gap-2">
            <button onClick={() => setStep(2)} className="h-9 px-4 rounded text-[13px] border" style={{ borderColor: 'var(--border)' }}>Kembali</button>
            <button onClick={submit} disabled={loading || reason.length < 50 || files.length < 5} className="h-9 px-4 rounded text-[13px] font-medium text-white disabled:opacity-50" style={{ background: 'var(--accent)' }}>
              {loading ? 'Mengirim...' : 'Ajukan Bansos'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
