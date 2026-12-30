import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const body = await req.json();
    const title = String(body.title || '').trim();
    const pointsRequired = Number(body.pointsRequired || 0);
    if (!title || pointsRequired <= 0) {
      return NextResponse.json({ error: 'Valid title and points required.' }, { status: 400 });
    }
    const offer = await prisma.offer.create({
      data: { businessId, title, pointsRequired, isActive: true },
    });
    return NextResponse.json({ offer });
  } catch (err) {
    console.error('offer POST error:', err);
    return NextResponse.json({ error: 'Failed to create offer.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const offer = await prisma.offer.update({
      where: { id: String(body.offerId || '') },
      data: { isActive: Boolean(body.isActive) },
    });
    return NextResponse.json({ offer });
  } catch (err) {
    console.error('offer PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update offer.' }, { status: 500 });
  }
}
