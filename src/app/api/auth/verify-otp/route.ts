import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { DEVICE_COOKIE_NAME, ONE_YEAR_SECONDS, generateDeviceToken } from '@/lib/auth';
import { sendWhatsAppMessage } from '@/lib/whatsapp';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanPhone = String(body.phone || '').replace(/\D/g, '').slice(-10);
    const code = String(body.code || '').trim();
    const tagCode = String(body.tagCode || '').trim();

    if (cleanPhone.length !== 10 || code.length !== 4 || !tagCode) {
      return NextResponse.json({ error: 'Invalid verification details.' }, { status: 400 });
    }

    const otpRecord = await prisma.otpVerification.findUnique({ where: { phone: cleanPhone } });
    if (!otpRecord || otpRecord.code !== code || otpRecord.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Invalid or expired OTP.' }, { status: 400 });
    }

    const nfcTag = await prisma.nfcTag.findUnique({
      where: { tagCode },
      include: {
        business: {
          include: { offers: { where: { isActive: true }, orderBy: { pointsRequired: 'asc' } } },
        },
      },
    });

    if (!nfcTag || !nfcTag.isActive) {
      return NextResponse.json({ error: 'Tag not found or inactive.' }, { status: 404 });
    }

    const business = nfcTag.business;
    const deviceToken = generateDeviceToken();
    const pointsAwarded = business.pointsPerVisit * business.happyHourMultiplier;

    const membership = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.upsert({
        where: { phone: cleanPhone },
        update: {},
        create: { phone: cleanPhone },
      });

      await tx.customerDevice.create({
        data: { deviceToken, customerId: customer.id, lastUsedAt: new Date() },
      });

      const existing = await tx.membership.findUnique({
        where: { customerId_businessId: { customerId: customer.id, businessId: business.id } },
      });

      const updated = existing
        ? await tx.membership.update({
            where: { id: existing.id },
            data: {
              pointsBalance: { increment: pointsAwarded },
              totalVisits: { increment: 1 },
              lastVisitAt: new Date(),
            },
          })
        : await tx.membership.create({
            data: {
              customerId: customer.id,
              businessId: business.id,
              pointsBalance: pointsAwarded,
              totalVisits: 1,
              lastVisitAt: new Date(),
            },
          });

      await tx.transaction.create({
        data: {
          membershipId: updated.id,
          type: 'EARN',
          points: pointsAwarded,
          source: existing ? 'SCAN' : 'FIRST_SCAN',
        },
      });

      if (business.whatsappQuotaUsed < business.whatsappQuotaLimit) {
        await tx.business.update({
          where: { id: business.id },
          data: { whatsappQuotaUsed: { increment: 1 } },
        });
      }

      await tx.otpVerification.delete({ where: { phone: cleanPhone } });
      return updated;
    });

    await sendWhatsAppMessage({
      toPhone: cleanPhone,
      message: `Welcome to *${business.name}*! You earned +${pointsAwarded} pts. Balance: ${membership.pointsBalance} pts.`,
    });

    const nextOffer = business.offers.find((o) => o.pointsRequired > membership.pointsBalance) || null;
    const response = NextResponse.json({
      status: 'CHECKED_IN',
      deviceToken,
      business: {
        id: business.id,
        name: business.name,
        category: business.category,
        googleReviewUrl: business.googleReviewUrl,
        reviewBonusPoints: business.reviewBonusPoints,
        happyHourMultiplier: business.happyHourMultiplier,
      },
      membership,
      pointsAwarded,
      nextOffer,
      offers: business.offers,
    });

    response.cookies.set(DEVICE_COOKIE_NAME, deviceToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: ONE_YEAR_SECONDS,
      path: '/',
    });

    return response;
  } catch (err) {
    console.error('verify-otp error:', err);
    return NextResponse.json({ error: 'Verification failed.' }, { status: 500 });
  }
}
