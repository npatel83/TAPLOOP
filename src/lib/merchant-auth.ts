import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

const secret = process.env.MERCHANT_SESSION_SECRET || process.env.ADMIN_SECRET_KEY;
if (!secret) throw new Error('MERCHANT_SESSION_SECRET or ADMIN_SECRET_KEY must be configured.');

export function hashMerchantPassword(password: string) {
  const salt = createHmac('sha256', getSecret()).update(crypto.randomUUID()).digest('hex').slice(0, 32);
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyMerchantPassword(password: string, stored: string) {
  const [salt, expected] = stored.split(':');
  if (!salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, 'hex');
  return expectedBuffer.length === actual.length && timingSafeEqual(actual, expectedBuffer);
}

export function createMerchantSession(businessId: string) {
  const payload = Buffer.from(JSON.stringify({ businessId, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 })).toString('base64url');
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function getMerchantBusinessId(req: NextRequest) {
  const token = req.cookies.get('taploop_merchant_session')?.value;
  if (!token) return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return typeof data.businessId === 'string' && data.exp > Date.now() ? data.businessId : null;
  } catch {
    return null;
  }
}

export function unauthorizedMerchant() {
  return NextResponse.json({ error: 'Merchant login required.' }, { status: 401 });
}
