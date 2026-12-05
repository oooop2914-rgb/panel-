import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getUserSession, isSession } from '@/lib/auth-guard';

export const dynamic = 'force-dynamic';

function rewardForStreak(streak: number): number {
  if (streak >= 30) return 100;
  if (streak >= 14) return 50;
  if (streak >= 7) return 25;
  if (streak >= 3) return 15;
  return 10;
}

export async function GET() {
  const result = await getUserSession();
  if (!isSession(result)) return result;

  const { rows } = await query<{ checkin_date: string; streak_count: number }>(
    `SELECT checkin_date, streak_count FROM daily_checkins WHERE user_id = $1 ORDER BY checkin_date DESC LIMIT 1`,
    [result.user.id]
  );

  const last = rows[0];
  const today = new Date().toISOString().slice(0, 10);
  const canCheckin = !last || last.checkin_date !== today;
  const currentStreak = last?.streak_count ?? 0;

  return NextResponse.json({ canCheckin, currentStreak, nextReward: rewardForStreak(currentStreak + 1) });
}

export async function POST() {
  const result = await getUserSession();
  if (!isSession(result)) return result;

  const today = new Date().toISOString().slice(0, 10);
  const { rows: existing } = await query(
    `SELECT id FROM daily_checkins WHERE user_id = $1 AND checkin_date = $2`,
    [result.user.id, today]
  );
  if (existing[0]) return NextResponse.json({ error: 'Sudah check-in hari ini' }, { status: 400 });

  const { rows: last } = await query<{ streak_count: number; checkin_date: string }>(
    `SELECT streak_count, checkin_date FROM daily_checkins WHERE user_id = $1 ORDER BY checkin_date DESC LIMIT 1`,
    [result.user.id]
  );

  let streak = 1;
  if (last[0]) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    streak = last[0].checkin_date === yesterday ? last[0].streak_count + 1 : 1;
  }

  const reward = rewardForStreak(streak);

  await query(
    `INSERT INTO daily_checkins (user_id, checkin_date, streak_count, coin_earned) VALUES ($1, $2, $3, $4)`,
    [result.user.id, today, streak, reward]
  );
  await query(`UPDATE users SET coin = coin + $2 WHERE id = $1`, [result.user.id, reward]);
  await query(
    `INSERT INTO coin_transactions (user_id, amount, type, reason) VALUES ($1, $2, 'daily_checkin', $3)`,
    [result.user.id, reward, `Check-in streak ${streak}`]
  );

  return NextResponse.json({ coinEarned: reward, newStreak: streak });
}
