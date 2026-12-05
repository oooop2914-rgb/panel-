import { query } from './db';

export class PterodactylError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export async function getConfig(key: string): Promise<string | null> {
  const { rows } = await query<{ value: string }>(
    `SELECT value FROM system_config WHERE key = $1`, [key]
  );
  return rows[0]?.value ?? process.env[`PTERO_${key.toUpperCase()}`] ?? null;
}

export async function setConfig(key: string, value: string): Promise<void> {
  await query(
    `INSERT INTO system_config (key, value) VALUES ($1, $2)
     ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = NOW()`,
    [key, value]
  );
}

async function panelBase(): Promise<string> {
  const url = await getConfig('panel_url');
  if (!url) throw new PterodactylError('PANEL_URL_MISSING', 'Domain panel belum diisi');
  return url.replace(/\/+$/, '');
}

export async function ptero<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const key = await getConfig('ptero_app_key');
  if (!key) throw new PterodactylError('PLTA_MISSING', 'Application API Key belum diisi');
  const base = await panelBase();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(`${base}/api/application${path}`, {
      ...options,
      signal: ctrl.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string> | undefined),
      },
    });
    if (!res.ok) {
      const body = await res.text();
      throw new PterodactylError(`PTERO_${res.status}`, `Pterodactyl error ${res.status}: ${body.slice(0, 300)}`);
    }
    if (res.status === 204) return null as T;
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function testApplication(): Promise<{ nodes: number }> {
  const data = await ptero<{ meta?: { pagination?: { total?: number } }; data?: unknown[] }>('/nodes?per_page=1');
  return { nodes: data?.meta?.pagination?.total ?? data?.data?.length ?? 0 };
}
