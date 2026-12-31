import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getMerchantBusinessId, unauthorizedMerchant } from '@/lib/merchant-auth';

export async function PATCH(req: NextRequest, context: { params: Promise<{ businessId: string }> }) {
  const { businessId } = await context.params;
  if (getMerchantBusinessId(req) !== businessId) return unauthorizedMerchant();
  try {
    const body = await req.json();
    const data: Record<string, unknown> = {};
    if (typeof body.happyHourMultiplier === 'number') data.happyHourMultiplier = body.happyHourMultiplier === 2 ? 2 : 1;
    if (typeof body.pointsPerVisit === 'number' && Number.isInteger(body.pointsPerVisit)) data.pointsPerVisit = Math.max(1, Math.min(500, body.pointsPerVisit));
    if (typeof body.googleReviewUrl === 'string') data.googleReviewUrl = body.googleReviewUrl.trim() || null;
    if (typeof body.reviewBonusPoints === 'number') data.reviewBonusPoints = Math.max(5, Math.min(200, body.reviewBonusPoints));
    if (typeof body.mysteryEnabled === 'boolean') data.mysteryEnabled = body.mysteryEnabled;
    if (Array.isArray(body.mysteryRewards)) {
      const rewards = body.mysteryRewards;
      if (!rewards.length || rewards.some((r: any) => typeof r.label !== 'string' || !r.label.trim() || !Number.isFinite(Number(r.weight)) || Number(r.weight) <= 0 || !Number.isInteger(Number(r.points || 0)) || Number(r.points || 0) < 0)) {
        return NextResponse.json({ error: 'Mystery rewards need a label, positive probability weight and non-negative integer points.' }, { status: 400 });
      }
      if (rewards.reduce((sum: number, r: any) => sum + Number(r.weight), 0) <= 0) return NextResponse.json({ error: 'Reward weights must total more than zero.' }, { status: 400 });
      data.mysteryRewards = rewards.map((r: any) => ({ label: r.label.trim(), weight: Number(r.weight), points: Number(r.points || 0) }));
    }
    const updated = await prisma.business.update({ where: { id: businessId }, data });
    return NextResponse.json({ business: updated });
  } catch (err) {
    console.error('merchant settings PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update settings.' }, { status: 500 });
  }
}
