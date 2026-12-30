import { cookies } from 'next/headers';
import crypto from 'crypto';

export const DEVICE_COOKIE_NAME = 'device_token';
export const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function generateDeviceToken(): string {
  return crypto.randomBytes(24).toString('hex');
}

export function generateFourDigitCode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export async function getDeviceTokenFromRequest(bodyToken?: string | null): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(DEVICE_COOKIE_NAME)?.value || bodyToken || null;
}

export function verifyAdminSecret(headerSecret: string | null): boolean {
  const configured = process.env.ADMIN_SECRET_KEY || 'taploop_admin_2025';
  return Boolean(headerSecret && headerSecret === configured);
}
