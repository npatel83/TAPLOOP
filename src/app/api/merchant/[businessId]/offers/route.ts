import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getMerchantBusinessId, unauthorizedMerchant } from '@/lib/merchant-auth';

export async function POST(req: NextRequest, context: { params: Promise<{ businessId: string }> }) {
  const { businessId } = await context.params;
  if (getMerchantBusinessId(req) !== businessId) return unauthorizedMerchant();
  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const pointsRequired = Number(body.pointsRequired || 0);
    if (!title || !Number.isInteger(pointsRequired) || pointsRequired <= 0) return NextResponse.json({ error: 'Valid title and points required.' }, { status: 400 });
    const offer = await prisma.offer.create({ data: { businessId, title, pointsRequired, isActive: true } });
    return NextResponse.json({ offer });
  } catch (err) {
    console.error('offer POST error:', err);
    return NextResponse.json({ error: 'Failed to create offer.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ businessId: string }> }) {
  const { businessId } = await context.params;
  if (getMerchantBusinessId(req) !== businessId) return unauthorizedMerchant();
  try {
    const body = await req.json();
    const offer = await prisma.offer.updateMany({ where: { id: String(body.offerId || ''), businessId }, data: { isActive: Boolean(body.isActive) } });
    if (!offer.count) return NextResponse.json({ error: 'Offer not found.' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('offer PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update offer.' }, { status: 500 });
  }
}
