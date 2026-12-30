import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDeviceTokenFromRequest } from '@/lib/auth';
import { calculateDistanceMeters, GEOFENCE_RADIUS_METERS } from '@/lib/geo';
import { sendWhatsAppMessage } from '@/lib/whatsapp';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tagCode = String(body.tagCode || '').trim();
    const lat = typeof body.lat === 'number' ? body.lat : null;
    const lng = typeof body.lng === 'number' ? body.lng : null;
    const deviceToken = await getDeviceTokenFromRequest(body.deviceToken);

    const nfcTag = await prisma.nfcTag.findUnique({
      where: { tagCode },
      include: {
        business: {
          include: { offers: { where: { isActive: true }, orderBy: { pointsRequired: 'asc' } } },
        },
      },
    });

    if (!nfcTag || !nfcTag.isActive) {
      return NextResponse.json({ error: 'NFC/QR tag not found or deactivated.' }, { status: 404 });
    }

    const business = nfcTag.business;
    if (business.subscriptionStatus === 'EXPIRED') {
      return NextResponse.json({ error: 'This business subscription is currently paused.' }, { status: 403 });
    }

    if (!deviceToken) {
      return NextResponse.json({
        status: 'NEEDS_AUTH',
        business: {
          id: business.id,
          name: business.name,
          category: business.category,
          pointsPerVisit: business.pointsPerVisit,
          happyHourMultiplier: business.happyHourMultiplier,
        },
      });
    }

    const device = await prisma.customerDevice.findUnique({
      where: { deviceToken },
      include: { customer: true },
    });

    if (!device) {
      return NextResponse.json({
        status: 'NEEDS_AUTH',
        business: {
          id: business.id,
          name: business.name,
          category: business.category,
          pointsPerVisit: business.pointsPerVisit,
          happyHourMultiplier: business.happyHourMultiplier,
        },
      });
    }

    if (lat !== null && lng !== null && tagCode !== 'pilot_001') {
      const distance = calculateDistanceMeters(lat, lng, business.lat, business.lng);
      if (distance > GEOFENCE_RADIUS_METERS) {
        return NextResponse.json({
          status: 'OUT_OF_RANGE',
          distance,
          maxDistance: GEOFENCE_RADIUS_METERS,
          business: { id: business.id, name: business.name, category: business.category },
        });
      }
    }

    const existingMembership = await prisma.membership.findUnique({
      where: {
        customerId_businessId: { customerId: device.customerId, businessId: business.id },
      },
    });

    if (existingMembership?.lastVisitAt) {
      const elapsedMs = Date.now() - existingMembership.lastVisitAt.getTime();
      const cooldownMs = business.cooldownMinutes * 60 * 1000;
      if (elapsedMs < cooldownMs) {
        const remainingMinutes = Math.ceil((cooldownMs - elapsedMs) / 60000);
        const nextOffer = business.offers.find((o) => o.pointsRequired > existingMembership.pointsBalance) || null;
        return NextResponse.json({
          status: 'COOLDOWN',
          remainingMinutes,
          business: {
            id: business.id,
            name: business.name,
            category: business.category,
            googleReviewUrl: business.googleReviewUrl,
            reviewBonusPoints: business.reviewBonusPoints,
            happyHourMultiplier: business.happyHourMultiplier,
          },
          membership: existingMembership,
          nextOffer,
          offers: business.offers,
        });
      }
    }

    const pointsAwarded = business.pointsPerVisit * business.happyHourMultiplier;

    const updatedMembership = await prisma.$transaction(async (tx) => {
      await tx.customerDevice.update({
        where: { id: device.id },
        data: { lastUsedAt: new Date() },
      });

      const membership = existingMembership
        ? await tx.membership.update({
            where: { id: existingMembership.id },
            data: {
              pointsBalance: { increment: pointsAwarded },
              totalVisits: { increment: 1 },
              lastVisitAt: new Date(),
            },
          })
        : await tx.membership.create({
            data: {
              customerId: device.customerId,
              businessId: business.id,
              pointsBalance: pointsAwarded,
              totalVisits: 1,
              lastVisitAt: new Date(),
            },
          });

      await tx.transaction.create({
        data: {
          membershipId: membership.id,
          type: 'EARN',
          points: pointsAwarded,
          source: existingMembership ? 'SCAN' : 'FIRST_SCAN',
        },
      });

      if (business.whatsappQuotaUsed < business.whatsappQuotaLimit) {
        await tx.business.update({
          where: { id: business.id },
          data: { whatsappQuotaUsed: { increment: 1 } },
        });
      }

      return membership;
    });

    await sendWhatsAppMessage({
      toPhone: device.customer.phone,
      message: `Checked in at *${business.name}*! +${pointsAwarded} pts. Balance: *${updatedMembership.pointsBalance} pts*.`,
    });

    const nextOffer = business.offers.find((o) => o.pointsRequired > updatedMembership.pointsBalance) || null;
    return NextResponse.json({
      status: 'CHECKED_IN',
      business: {
        id: business.id,
        name: business.name,
        category: business.category,
        googleReviewUrl: business.googleReviewUrl,
        reviewBonusPoints: business.reviewBonusPoints,
        happyHourMultiplier: business.happyHourMultiplier,
      },
      membership: updatedMembership,
      pointsAwarded,
      nextOffer,
      offers: business.offers,
    });
  } catch (err) {
    console.error('checkin error:', err);
    return NextResponse.json({ error: 'Check-in failed.' }, { status: 500 });
  }
}
