import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateFourDigitCode, getDeviceTokenFromRequest } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const offerId = String(body.offerId || '');
    const deviceToken = await getDeviceTokenFromRequest(body.deviceToken);

    if (!deviceToken || !offerId) {
      return NextResponse.json({ error: 'Missing required details.' }, { status: 400 });
    }

    const device = await prisma.customerDevice.findUnique({ where: { deviceToken } });
    if (!device) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const offer = await prisma.offer.findUnique({ where: { id: offerId } });
    if (!offer || !offer.isActive) return NextResponse.json({ error: 'Offer not available.' }, { status: 404 });

    const membership = await prisma.membership.findUnique({
      where: { customerId_businessId: { customerId: device.customerId, businessId: offer.businessId } },
    });

    if (!membership || membership.pointsBalance < offer.pointsRequired) {
      return NextResponse.json({ error: 'Insufficient points for this reward.' }, { status: 400 });
    }

    let code = generateFourDigitCode();
    for (let i = 0; i < 5; i++) {
      const collision = await prisma.redemptionRequest.findUnique({ where: { code } });
      if (!collision) break;
      code = generateFourDigitCode();
    }

    const redemption = await prisma.redemptionRequest.create({
      data: {
        code,
        membershipId: membership.id,
        offerId: offer.id,
        pointsCost: offer.pointsRequired,
        status: 'PENDING',
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
      include: { offer: true },
    });

    return NextResponse.json({ redemption });
  } catch (err) {
    console.error('redeem request error:', err);
    return NextResponse.json({ error: 'Could not generate redemption code.' }, { status: 500 });
  }
}
