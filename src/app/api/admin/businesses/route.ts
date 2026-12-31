import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAdminSecret } from '@/lib/auth';
import { hashMerchantPassword } from '@/lib/merchant-auth';
import { Category, SubscriptionStatus } from '@prisma/client';
import { STARTER_OFFERS_BY_CATEGORY } from '@/lib/themes';

export async function GET(req: NextRequest) {
  if (!verifyAdminSecret(req.headers.get('x-admin-secret'))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const businesses = await prisma.business.findMany({ orderBy: { createdAt: 'desc' }, include: { nfcTags: true, merchantLogin: { select: { username: true } }, _count: { select: { memberships: true, offers: true } } } });
  const [plans, planRequests, reports, paymentRequests] = await Promise.all([
    prisma.plan.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    prisma.planRequest.findMany({ where: { status: 'PENDING' }, include: { business: true, plan: true }, orderBy: { requestedAt: 'asc' } }),
    prisma.monthlyReport.findMany({ orderBy: [{ year: 'desc' }, { month: 'desc' }], include: { business: true } }),
    prisma.paymentRequest.findMany({ where: { status: 'PENDING' }, include: { business: true, planRequest: { include: { plan: true } } } }),
  ]);
  return NextResponse.json({ businesses, plans, planRequests, reports, paymentRequests });
}

export async function POST(req: NextRequest) {
  if (!verifyAdminSecret(req.headers.get('x-admin-secret'))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const category = body.category as Category;
    const customCategory = String(body.customCategory || '').trim();
    const tagCode = String(body.tagCode || '').trim();
    const lat = Number(body.lat), lng = Number(body.lng);
    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!name || !category || !tagCode || !Number.isFinite(lat) || !Number.isFinite(lng) || !username || password.length < 10) {
      return NextResponse.json({ error: 'Shop, category, tag, GPS, username and a password of at least 10 characters are required.' }, { status: 400 });
    }
    const business = await prisma.business.create({
      data: {
        name, slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${crypto.randomUUID().slice(0, 8)}`,
        category, customCategory: category === 'OTHER' ? customCategory : null, lat, lng,
        ownerName: String(body.ownerName || '').trim(), phone: String(body.phone || '').trim(),
        email: String(body.email || '').trim(), shopAddress: String(body.shopAddress || '').trim(),
        gstNumber: String(body.gstNumber || '').trim(), googleReviewUrl: body.googleReviewUrl ? String(body.googleReviewUrl).trim() : null,
        merchantLogin: { create: { username, passwordHash: hashMerchantPassword(password) } },
        nfcTags: { create: { tagCode, isActive: true } },
        offers: { create: (STARTER_OFFERS_BY_CATEGORY[category] || []).map(o => ({ title: o.title, pointsRequired: o.pointsRequired })) },
      },
      include: { nfcTags: true, offers: true, merchantLogin: { select: { username: true } } },
    });
    return NextResponse.json({ business });
  } catch (err) {
    console.error('admin business POST error:', err);
    return NextResponse.json({ error: 'Unable to create business. Check unique tag and merchant username.' }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifyAdminSecret(req.headers.get('x-admin-secret'))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await req.json();
    if (body.action === 'approve-plan') {
      const request = await prisma.planRequest.findUnique({ where: { id: String(body.requestId) }, include: { plan: true } });
      if (!request || request.status !== 'PENDING') return NextResponse.json({ error: 'Pending plan request not found.' }, { status: 404 });
      const result = await prisma.$transaction(async tx => {
        const updated = await tx.planRequest.update({ where: { id: request.id }, data: { status: 'APPROVED', reviewedAt: new Date() } });
        const payment = await tx.paymentRequest.create({ data: { businessId: request.businessId, planRequestId: request.id, amountPaise: request.plan.monthlyPricePaise } });
        return { updated, payment };
      });
      return NextResponse.json(result);
    }
    if (body.action === 'update-plan') {
      const plan = await prisma.plan.update({ where: { id: String(body.planId) }, data: { name: String(body.name), monthlyPricePaise: Math.round(Number(body.monthlyPrice) * 100), description: String(body.description || ''), isActive: Boolean(body.isActive) } });
      return NextResponse.json({ plan });
    }
    if (body.action === 'create-plan') {
      const plan = await prisma.plan.create({ data: { name: String(body.name), monthlyPricePaise: Math.round(Number(body.monthlyPrice) * 100), description: String(body.description || ''), sortOrder: Number(body.sortOrder || 0) } });
      return NextResponse.json({ plan });
    }
    const business = await prisma.business.update({ where: { id: String(body.businessId || '') }, data: { subscriptionStatus: body.subscriptionStatus as SubscriptionStatus } });
    return NextResponse.json({ business });
  } catch (err) {
    console.error('admin PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update admin data.' }, { status: 400 });
  }
}
