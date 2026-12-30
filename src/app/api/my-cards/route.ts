import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDeviceTokenFromRequest } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const deviceToken = await getDeviceTokenFromRequest(body.deviceToken);
    if (!deviceToken) return NextResponse.json({ customer: null, cards: [] });

    const device = await prisma.customerDevice.findUnique({
      where: { deviceToken },
      include: {
        customer: {
          include: {
            memberships: {
              orderBy: { lastVisitAt: 'desc' },
              include: {
                business: {
                  include: { offers: { where: { isActive: true }, orderBy: { pointsRequired: 'asc' } } },
                },
                redemptionRequests: {
                  where: { status: 'PENDING', expiresAt: { gt: new Date() } },
                  include: { offer: true },
                  orderBy: { createdAt: 'desc' },
                  take: 1,
                },
              },
            },
          },
        },
      },
    });

    if (!device) return NextResponse.json({ customer: null, cards: [] });
    return NextResponse.json({
      customer: { id: device.customer.id, phone: device.customer.phone },
      cards: device.customer.memberships,
    });
  } catch (err) {
    console.error('my-cards error:', err);
    return NextResponse.json({ error: 'Failed to load wallet.' }, { status: 500 });
  }
}
