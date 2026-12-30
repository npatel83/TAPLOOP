import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDeviceTokenFromRequest } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const businessId = String(body.businessId || '');
    const deviceToken = await getDeviceTokenFromRequest(body.deviceToken);

    if (!deviceToken || !businessId) {
      return NextResponse.json({ error: 'Unauthorized or missing businessId.' }, { status: 400 });
    }

    const device = await prisma.customerDevice.findUnique({ where: { deviceToken } });
    if (!device) return NextResponse.json({ error: 'Device not recognized.' }, { status: 401 });

    const result = await prisma.$transaction(async (tx) => {
      const membership = await tx.membership.findUnique({
        where: { customerId_businessId: { customerId: device.customerId, businessId } },
        include: { business: true },
      });

      if (!membership) throw new Error('Membership not found.');
      if (membership.hasClaimedReviewBonus) throw new Error('Review bonus already claimed.');

      const bonus = membership.business.reviewBonusPoints;
      const updated = await tx.membership.update({
        where: { id: membership.id },
        data: { pointsBalance: { increment: bonus }, hasClaimedReviewBonus: true },
      });

      await tx.transaction.create({
        data: { membershipId: membership.id, type: 'EARN', points: bonus, source: 'GOOGLE_REVIEW' },
      });

      return { membership: updated, bonus };
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to claim bonus.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
