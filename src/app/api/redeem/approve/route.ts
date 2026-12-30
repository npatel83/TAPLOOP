import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const requestId = String(body.requestId || '');
    const pin = String(body.pin || '').trim();

    if (!requestId || !pin) {
      return NextResponse.json({ error: 'Request ID and Merchant PIN are required.' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const redemption = await tx.redemptionRequest.findUnique({
        where: { id: requestId },
        include: { offer: true, membership: { include: { business: true } } },
      });

      if (!redemption) throw new Error('Redemption request not found.');
      if (redemption.membership.business.merchantPin !== pin) throw new Error('Incorrect Merchant PIN.');
      if (redemption.status !== 'PENDING') throw new Error('Request already processed.');
      if (redemption.expiresAt < new Date()) {
        await tx.redemptionRequest.update({ where: { id: redemption.id }, data: { status: 'EXPIRED' } });
        throw new Error('Redemption code expired.');
      }
      if (redemption.membership.pointsBalance < redemption.pointsCost) {
        throw new Error('Insufficient customer points.');
      }

      await tx.redemptionRequest.update({ where: { id: redemption.id }, data: { status: 'APPROVED' } });
      const updatedMembership = await tx.membership.update({
        where: { id: redemption.membershipId },
        data: { pointsBalance: { decrement: redemption.pointsCost } },
      });
      await tx.transaction.create({
        data: { membershipId: redemption.membershipId, type: 'REDEEM', points: redemption.pointsCost, source: 'CASHIER' },
      });

      return { updatedMembership, offerTitle: redemption.offer.title };
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Approval failed.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
