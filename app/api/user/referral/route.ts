import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getUserSession, isSession } from '@/lib/auth-guard';

export const dynamic = 'force-dynamic';

export async function GET() {
  const result = await getUserSession();
  if (!isSession(result)) return result;

  const { rows: code } = await query<{ referral_code: string }>(
    `SELECT referral_code FROM users WHERE id = $1`, [result.user.id]
  );

  const { rows: stats } = await query<{ total: string; rewarded: string }>(
    `SELECT COUNT(*) AS total, COALESCE(SUM(reward_amount), 0) AS rewarded FROM referrals WHERE referrer_id = $1`,
    [result.user.id]
  );

  return NextResponse.json({
    code: code[0]?.referral_code || null,
    totalReferrals: Number(stats[0]?.total || 0),
    totalReward: Number(stats[0]?.rewarded || 0),
  });
}
