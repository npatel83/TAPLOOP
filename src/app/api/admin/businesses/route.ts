import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAdminSecret } from '@/lib/auth';
import { Category, SubscriptionStatus } from '@prisma/client';
import { STARTER_OFFERS_BY_CATEGORY } from '@/lib/themes';

export async function GET(req: NextRequest) {
  if (!verifyAdminSecret(req.headers.get('x-admin-secret'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const businesses = await prisma.business.findMany({
    orderBy: { createdAt: 'desc' },
    include: { nfcTags: true, _count: { select: { memberships: true, offers: true } } },
  });
  return NextResponse.json({ businesses });
}

export async function POST(req: NextRequest) {
  if (!verifyAdminSecret(req.headers.get('x-admin-secret'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const category = body.category as Category;
    const tagCode = String(body.tagCode || '').trim();
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const googleReviewUrl = body.googleReviewUrl ? String(body.googleReviewUrl).trim() : null;

    if (!name || !category || !tagCode || Number.isNaN(lat) || Number.isNaN(lng)) {
      return NextResponse.json({ error: 'All required fields must be filled.' }, { status: 400 });
    }

    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.floor(100 + Math.random() * 900)}`;
    const starterOffers = STARTER_OFFERS_BY_CATEGORY[category] || [];

    const business = await prisma.business.create({
      data: {
        name,
        slug,
        category,
        lat,
        lng,
        googleReviewUrl,
        nfcTags: { create: { tagCode, isActive: true } },
        offers: {
          create: starterOffers.map((o) => ({
            title: o.title,
            pointsRequired: o.pointsRequired,
            isActive: true,
          })),
        },
      },
      include: { nfcTags: true, offers: true },
    });

    return NextResponse.json({ business });
  } catch (err) {
    console.error('admin business POST error:', err);
    return NextResponse.json({ error: 'Tag code may already exist or input is invalid.' }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifyAdminSecret(req.headers.get('x-admin-secret'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const business = await prisma.business.update({
      where: { id: String(body.businessId || '') },
      data: { subscriptionStatus: body.subscriptionStatus as SubscriptionStatus },
    });
    return NextResponse.json({ business });
  } catch (err) {
    console.error('admin business PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update status.' }, { status: 500 });
  }
}
