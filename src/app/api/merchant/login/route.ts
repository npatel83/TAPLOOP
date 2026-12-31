import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createMerchantSession, verifyMerchantPassword } from '@/lib/merchant-auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!username || !password) return NextResponse.json({ error: 'Username and password are required.' }, { status: 400 });
    const account = await prisma.merchantLogin.findUnique({ where: { username }, include: { business: true } });
    if (!account || !verifyMerchantPassword(password, account.passwordHash)) {
      return NextResponse.json({ error: 'Invalid username or password.' }, { status: 401 });
    }
    if (account.business.subscriptionStatus === 'EXPIRED') {
      return NextResponse.json({ error: 'This merchant account is currently paused.' }, { status: 403 });
    }
    const response = NextResponse.json({ businessId: account.businessId, businessName: account.business.name });
    response.cookies.set('taploop_merchant_session', createMerchantSession(account.businessId), {
      httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json({ error: 'Unable to sign in.' }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set('taploop_merchant_session', '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
  return response;
}
