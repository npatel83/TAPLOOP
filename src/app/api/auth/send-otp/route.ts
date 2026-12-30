import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateFourDigitCode } from '@/lib/auth';
import { sendWhatsAppMessage } from '@/lib/whatsapp';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanPhone = String(body.phone || '').replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) {
      return NextResponse.json({ error: 'Enter a valid 10-digit Indian mobile number.' }, { status: 400 });
    }

    const code = generateFourDigitCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.otpVerification.upsert({
      where: { phone: cleanPhone },
      update: { code, expiresAt },
      create: { phone: cleanPhone, code, expiresAt },
    });

    await sendWhatsAppMessage({
      toPhone: cleanPhone,
      message: `Your TapLoop verification code is *${code}*. Valid for 10 minutes.`,
    });

    return NextResponse.json({
      success: true,
      message: 'OTP sent to your WhatsApp.',
      devHint: process.env.WHATSAPP_API_TOKEN ? undefined : code,
    });
  } catch (err) {
    console.error('send-otp error:', err);
    return NextResponse.json({ error: 'Failed to send OTP.' }, { status: 500 });
  }
}
