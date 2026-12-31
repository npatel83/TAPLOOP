import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getMerchantBusinessId, unauthorizedMerchant } from '@/lib/merchant-auth';

export async function GET(req: NextRequest, context: { params: Promise<{ businessId: string }> }) {
  const { businessId } = await context.params;
  if (getMerchantBusinessId(req) !== businessId) return unauthorizedMerchant();
  try {
    const business = await prisma.business.findUnique({ where: { id: businessId }, include: { nfcTags: true, offers: { orderBy: { pointsRequired: 'asc' } } } });
    if (!business) return NextResponse.json({ error: 'Business not found.' }, { status: 404 });
    const [totalMembers, repeatAgg, pendingRedemptions] = await Promise.all([
      prisma.membership.count({ where: { businessId } }),
      prisma.membership.aggregate({ where: { businessId, totalVisits: { gt: 1 } }, _sum: { totalVisits: true } }),
      prisma.redemptionRequest.findMany({ where: { status: 'PENDING', expiresAt: { gt: new Date() }, membership: { businessId } }, include: { offer: true, membership: { include: { customer: true } } }, orderBy: { createdAt: 'desc' } }),
    ]);
    return NextResponse.json({ business, kpis: { totalMembers, totalRepeatVisits: repeatAgg._sum.totalVisits || 0, activeOffers: business.offers.filter(o => o.isActive).length }, pendingRedemptions });
  } catch (err) {
    console.error('merchant GET error:', err);
    return NextResponse.json({ error: 'Failed to load merchant data.' }, { status: 500 });
  }
}
