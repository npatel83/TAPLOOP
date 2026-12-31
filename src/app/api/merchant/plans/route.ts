import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getMerchantBusinessId, unauthorizedMerchant } from '@/lib/merchant-auth';

export async function GET() {
  const plans = await prisma.plan.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } });
  return NextResponse.json({ plans });
}
export async function POST(req: NextRequest) {
  const businessId = getMerchantBusinessId(req);
  if (!businessId) return unauthorizedMerchant();
  const body = await req.json();
  const planId = String(body.planId || '');
  const plan = await prisma.plan.findFirst({ where: { id: planId, isActive: true } });
  if (!plan) return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
  const duplicate = await prisma.planRequest.findFirst({ where: { businessId, status: 'PENDING' } });
  if (duplicate) return NextResponse.json({ error: 'You already have a pending plan request.' }, { status: 409 });
  const request = await prisma.planRequest.create({ data: { businessId, planId }, include: { plan: true } });
  return NextResponse.json({ request }, { status: 201 });
}
