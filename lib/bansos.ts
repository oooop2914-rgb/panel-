import { query } from './db';

type Config = Record<string, unknown>;

async function getConfig(): Promise<Config> {
  const { rows } = await query<{ key: string; value: unknown }>(
    `SELECT key, value FROM bansos_config`
  );
  const cfg: Config = {};
  for (const r of rows) cfg[r.key] = r.value;
  return cfg;
}

export async function checkBansosEligibility(userId: string): Promise<{ eligible: boolean; reasons: string[]; config: Config }> {
  const cfg = await getConfig();
  const enabled = cfg.bansos_enabled === true || cfg.bansos_enabled === 'true';
  if (!enabled) return { eligible: false, reasons: ['Program tidak aktif'], config: cfg };

  const quotaTotal = Number(cfg.bansos_quota_total || 50);
  const quotaUsed = Number(cfg.bansos_quota_used || 0);
  if (quotaUsed >= quotaTotal) return { eligible: false, reasons: ['Kuota penuh'], config: cfg };

  const maxPerUser = Number(cfg.bansos_max_per_user || 1);
  const { rows: existing } = await query<{ n: string }>(
    `SELECT COUNT(*) AS n FROM bansos_applications WHERE user_id = $1 AND status IN ('PENDING', 'APPROVED')`,
    [userId]
  );
  if (Number(existing[0]?.n || 0) >= maxPerUser) {
    return { eligible: false, reasons: ['Sudah ada pengajuan aktif'], config: cfg };
  }

  const { rows: user } = await query<{ is_banned: boolean }>(
    `SELECT is_banned FROM users WHERE id = $1`, [userId]
  );
  if (user[0]?.is_banned) return { eligible: false, reasons: ['Akun dibanned'], config: cfg };

  return { eligible: true, reasons: [], config: cfg };
}
