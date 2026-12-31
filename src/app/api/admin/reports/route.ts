import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAdminSecret } from '@/lib/auth';

export async function POST(req: NextRequest) {
  if (!verifyAdminSecret(req.headers.get('x-admin-secret'))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json();
  const month = Number(body.month), year = Number(body.year);
  if (month < 1 || month > 12 || year < 2000 || year > 2200) return NextResponse.json({ error: 'Invalid month or year.' }, { status: 400 });
  const start = new Date(Date.UTC(year, month - 1, 1)), end = new Date(Date.UTC(year, month, 1));
  const businesses = await prisma.business.findMany({ select: { id: true } });
  const reports = await Promise.all(businesses.map(async ({ id }) => {
    const [visits, members, points] = await Promise.all([
      prisma.transaction.count({ where: { membership: { businessId: id }, type: 'EARN', createdAt: { gte: start, lt: end } } }),
      prisma.membership.count({ where: { businessId: id, transactions: { some: { type: 'EARN', createdAt: { gte: start, lt: end } } } } }),
      prisma.transaction.aggregate({ where: { membership: { businessId: id }, type: 'EARN', createdAt: { gte: start, lt: end } }, _sum: { points: true } }),
    ]);
    const repeatCustomers = await prisma.membership.count({ where: { businessId: id, totalVisits: { gt: 1 }, transactions: { some: { type: 'EARN', createdAt: { gte: start, lt: end } } } } });
    return prisma.monthlyReport.upsert({ where: { businessId_month_year: { businessId: id, month, year } }, create: { businessId: id, month, year, totalVisits: visits, uniqueCustomers: members, repeatCustomers, pointsIssued: points._sum.points || 0 }, update: { totalVisits: visits, uniqueCustomers: members, repeatCustomers, pointsIssued: points._sum.points || 0, generatedAt: new Date(), sentAt: null } });
  }));
  return NextResponse.json({ reports });
}
