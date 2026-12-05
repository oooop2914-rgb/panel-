import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getUserSession, isSession } from '@/lib/auth-guard';

export const dynamic = 'force-dynamic';

const PRIZES = [
  { weight: 30, coin: 0, label: 'Zonk' },
  { weight: 25, coin: 10, label: '10 coin' },
  { weight: 20, coin: 25, label: '25 coin' },
  { weight: 15, coin: 50, label: '50 coin' },
  { weight: 7, coin: 75, label: '75 coin' },
  { weight: 3, coin: 100, label: '100 coin' },
];

function roll(): typeof PRIZES[0] {
  const total = PRIZES.reduce((s, p) => s + p.weight, 0);
  let r = Math.random() * total;
  for (const p of PRIZES) {
    r -= p.weight;
    if (r <= 0) return p;
  }
  return PRIZES[0];
}

export async function POST() {
  const result = await getUserSession();
  if (!isSession(result)) return result;

  // Cooldown 6 jam
  const { rows: cd } = await query<{ last_played_at: string }>(
    `SELECT last_played_at FROM minigame_cooldowns WHERE user_id = $1 AND game_type = 'spin'`,
    [result.user.id]
  );
  if (cd[0]) {
    const last = new Date(cd[0].last_played_at).getTime();
    if (Date.now() - last < 6 * 60 * 60 * 1000) {
      return NextResponse.json({ error: 'Cooldown belum selesai' }, { status: 429 });
    }
  }

  const prize = roll();

  await query(
    `INSERT INTO minigame_cooldowns (user_id, game_type, last_played_at) VALUES ($1, 'spin', NOW())
     ON CONFLICT (user_id, game_type) DO UPDATE SET last_played_at = NOW()`,
    [result.user.id]
  );
  await query(
    `INSERT INTO minigame_logs (user_id, game_type, result, coin_won) VALUES ($1, 'spin', $2, $3)`,
    [result.user.id, JSON.stringify(prize), prize.coin]
  );
  if (prize.coin > 0) {
    await query(`UPDATE users SET coin = coin + $2 WHERE id = $1`, [result.user.id, prize.coin]);
    await query(
      `INSERT INTO coin_transactions (user_id, amount, type, reason) VALUES ($1, $2, 'spin_wheel', $3)`,
      [result.user.id, prize.coin, prize.label]
    );
  }

  return NextResponse.json({ label: prize.label, coinWon: prize.coin });
}
