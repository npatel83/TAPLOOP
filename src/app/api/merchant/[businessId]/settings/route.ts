import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const body = await req.json();
    const data: Record<string, unknown> = {};

    if (typeof body.happyHourMultiplier === 'number') {
      data.happyHourMultiplier = body.happyHourMultiplier === 2 ? 2 : 1;
    }
    if (typeof body.googleReviewUrl === 'string') {
      data.googleReviewUrl = body.googleReviewUrl.trim() || null;
    }
    if (typeof body.reviewBonusPoints === 'number') {
      data.reviewBonusPoints = Math.max(5, Math.min(200, body.reviewBonusPoints));
    }

    const updated = await prisma.business.update({ where: { id: businessId }, data });
    return NextResponse.json({ business: updated });
  } catch (err) {
    console.error('merchant settings PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update settings.' }, { status: 500 });
  }
}
