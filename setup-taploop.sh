#!/usr/bin/env bash
set -euo pipefail

mkdir -p prisma src/lib src/components \
  src/app/t/'[tagCode]' \
  src/app/my-cards \
  src/app/merchant/'[businessId]' \
  src/app/admin \
  src/app/api/auth/send-otp \
  src/app/api/auth/verify-otp \
  src/app/api/checkin \
  src/app/api/review-bonus \
  src/app/api/my-cards \
  src/app/api/redeem/request \
  src/app/api/redeem/approve \
  src/app/api/merchant/'[businessId]'/settings \
  src/app/api/merchant/'[businessId]'/offers \
  src/app/api/admin/businesses

cat <<'EOF' > package.json
{
  "name": "taploop",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "prisma generate && next build",
    "start": "next start",
    "lint": "next lint",
    "db:push": "prisma db push",
    "db:seed": "tsx prisma/seed.ts"
  },
  "dependencies": {
    "@prisma/client": "^6.1.0",
    "lucide-react": "^0.469.0",
    "next": "^15.1.3",
    "qrcode": "^1.5.4",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@types/node": "^22.10.2",
    "@types/qrcode": "^1.5.5",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.49",
    "prisma": "^6.1.0",
    "tailwindcss": "^3.4.17",
    "tsx": "^4.19.2",
    "typescript": "^5.7.2"
  },
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
EOF

cat <<'EOF' > .env.example
DATABASE_URL="postgresql://postgres:password@localhost:5432/taploop?schema=public"
ADMIN_SECRET_KEY="taploop_admin_2025"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
WHATSAPP_API_TOKEN=""
WHATSAPP_PHONE_NUMBER_ID=""
EOF

cat <<'EOF' > next.config.ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
EOF

cat <<'EOF' > tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
EOF

cat <<'EOF' > tailwind.config.ts
import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
};

export default config;
EOF

cat <<'EOF' > prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("postgresql://postgres.ktpytrsxugdkxyglafdb:Whoami*#*2027@aws-1-eu-west-2.pooler.supabase.com:6543/postgres")
}

enum Category {
  CAFE
  SALON
  GYM
  RESTAURANT
}

enum SubscriptionStatus {
  ACTIVE
  TRIAL
  EXPIRED
}

enum TransactionType {
  EARN
  REDEEM
}

enum TransactionSource {
  FIRST_SCAN
  SCAN
  GOOGLE_REVIEW
  CASHIER
}

enum RedemptionStatus {
  PENDING
  APPROVED
  EXPIRED
}

model Business {
  id                  String             @id @default(cuid())
  slug                String             @unique
  name                String
  category            Category
  lat                 Float
  lng                 Float
  pointsPerVisit      Int                @default(10)
  happyHourMultiplier Int                @default(1)
  cooldownMinutes     Int                @default(720)
  merchantPin         String             @default("1234")
  subscriptionStatus  SubscriptionStatus @default(ACTIVE)
  whatsappQuotaUsed   Int                @default(0)
  whatsappQuotaLimit  Int                @default(500)
  googleReviewUrl     String?
  reviewBonusPoints   Int                @default(25)
  createdAt           DateTime           @default(now())

  nfcTags     NfcTag[]
  memberships Membership[]
  offers      Offer[]
}

model NfcTag {
  id         String   @id @default(cuid())
  tagCode    String   @unique
  businessId String
  isActive   Boolean  @default(true)
  createdAt  DateTime @default(now())

  business Business @relation(fields: [businessId], references: [id], onDelete: Cascade)
}

model Customer {
  id        String   @id @default(cuid())
  phone     String   @unique
  createdAt DateTime @default(now())

  devices     CustomerDevice[]
  memberships Membership[]
}

model CustomerDevice {
  id          String   @id @default(cuid())
  deviceToken String   @unique
  customerId  String
  lastUsedAt  DateTime @default(now())

  customer Customer @relation(fields: [customerId], references: [id], onDelete: Cascade)
}

model Membership {
  id                    String    @id @default(cuid())
  customerId            String
  businessId            String
  pointsBalance         Int       @default(0)
  totalVisits           Int       @default(0)
  lastVisitAt           DateTime?
  hasClaimedReviewBonus Boolean   @default(false)
  createdAt             DateTime  @default(now())

  customer           Customer            @relation(fields: [customerId], references: [id], onDelete: Cascade)
  business           Business            @relation(fields: [businessId], references: [id], onDelete: Cascade)
  transactions       Transaction[]
  redemptionRequests RedemptionRequest[]

  @@unique([customerId, businessId])
}

model Offer {
  id             String   @id @default(cuid())
  businessId     String
  title          String
  pointsRequired Int
  isActive       Boolean  @default(true)
  createdAt      DateTime @default(now())

  business           Business            @relation(fields: [businessId], references: [id], onDelete: Cascade)
  redemptionRequests RedemptionRequest[]
}

model Transaction {
  id           String            @id @default(cuid())
  membershipId String
  type         TransactionType
  points       Int
  source       TransactionSource
  createdAt    DateTime          @default(now())

  membership Membership @relation(fields: [membershipId], references: [id], onDelete: Cascade)
}

model RedemptionRequest {
  id           String           @id @default(cuid())
  code         String           @unique
  membershipId String
  offerId      String
  pointsCost   Int
  status       RedemptionStatus @default(PENDING)
  expiresAt    DateTime
  createdAt    DateTime         @default(now())

  membership Membership @relation(fields: [membershipId], references: [id], onDelete: Cascade)
  offer      Offer      @relation(fields: [offerId], references: [id], onDelete: Cascade)
}

model OtpVerification {
  id        String   @id @default(cuid())
  phone     String   @unique
  code      String
  expiresAt DateTime
  createdAt DateTime @default(now())
}
EOF

cat <<'EOF' > prisma/seed.ts
import { PrismaClient, Category, SubscriptionStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  const business = await prisma.business.upsert({
    where: { slug: 'brew-house-cafe' },
    update: {},
    create: {
      slug: 'brew-house-cafe',
      name: 'Brew House Cafe',
      category: Category.CAFE,
      lat: 23.1886,
      lng: 72.6289,
      pointsPerVisit: 10,
      happyHourMultiplier: 1,
      cooldownMinutes: 1,
      merchantPin: '1234',
      subscriptionStatus: SubscriptionStatus.ACTIVE,
      whatsappQuotaUsed: 12,
      whatsappQuotaLimit: 500,
      googleReviewUrl: 'https://maps.google.com/?q=Brew+House+Cafe+Gandhinagar',
      reviewBonusPoints: 25,
      nfcTags: {
        create: { tagCode: 'pilot_001', isActive: true },
      },
      offers: {
        create: [
          { title: 'Free Artisanal Cold Coffee', pointsRequired: 30, isActive: true },
          { title: 'Free Sourdough Toastie Combo', pointsRequired: 60, isActive: true },
        ],
      },
    },
    include: { nfcTags: true, offers: true },
  });

  console.log('\nTapLoop Seed Completed Successfully!');
  console.log(`Customer Check-In: ${baseUrl}/t/pilot_001`);
  console.log(`Customer Wallet:   ${baseUrl}/my-cards`);
  console.log(`Merchant Portal:   ${baseUrl}/merchant/${business.id} (PIN: 1234)`);
  console.log(`Super Admin:       ${baseUrl}/admin\n`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
EOF

cat <<'EOF' > src/lib/prisma.ts
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
EOF

cat <<'EOF' > src/lib/geo.ts
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const deltaPhi = toRad(lat2 - lat1);
  const deltaLambda = toRad(lon2 - lon1);

  const a =
    Math.sin(deltaPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) ** 2;

  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export const GEOFENCE_RADIUS_METERS = 150;
EOF

cat <<'EOF' > src/lib/whatsapp.ts
interface SendWhatsAppParams {
  toPhone: string;
  message: string;
}

export async function sendWhatsAppMessage({ toPhone, message }: SendWhatsAppParams): Promise<boolean> {
  const token = process.env.WHATSAPP_API_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const formattedPhone = toPhone.startsWith('91') ? toPhone : `91${toPhone}`;

  if (!token || !phoneNumberId) {
    console.log(`\n[WHATSAPP MOCK] To: +${formattedPhone} | ${message}\n`);
    return true;
  }

  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: formattedPhone,
        type: 'text',
        text: { body: message },
      }),
    });
    return res.ok;
  } catch (err) {
    console.error('WhatsApp dispatch failed:', err);
    return false;
  }
}
EOF

cat <<'EOF' > src/lib/auth.ts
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
EOF

cat <<'EOF' > src/lib/themes.ts
import { Category } from '@prisma/client';

export const CATEGORY_THEMES: Record<
  Category,
  { label: string; gradient: string; accent: string; badge: string }
> = {
  CAFE: {
    label: 'Cafe',
    gradient: 'from-amber-900 via-stone-900 to-neutral-950',
    accent: 'text-amber-400',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  },
  SALON: {
    label: 'Salon',
    gradient: 'from-indigo-950 via-purple-950 to-slate-950',
    accent: 'text-purple-400',
    badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  },
  GYM: {
    label: 'Gym',
    gradient: 'from-emerald-950 via-teal-950 to-slate-950',
    accent: 'text-emerald-400',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  },
  RESTAURANT: {
    label: 'Restaurant',
    gradient: 'from-rose-950 via-slate-900 to-neutral-950',
    accent: 'text-rose-400',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  },
};

export const STARTER_OFFERS_BY_CATEGORY: Record<
  Category,
  Array<{ title: string; pointsRequired: number }>
> = {
  CAFE: [
    { title: 'Free Cold Coffee', pointsRequired: 30 },
    { title: 'Free Cafe Combo', pointsRequired: 60 },
  ],
  SALON: [
    { title: 'Free Beard Trim / Hair Wash', pointsRequired: 30 },
    { title: 'Free Express Facial', pointsRequired: 70 },
  ],
  GYM: [
    { title: 'Free Protein Shake', pointsRequired: 40 },
    { title: '1 Free PT Session', pointsRequired: 100 },
  ],
  RESTAURANT: [
    { title: 'Free Mocktail / Dessert', pointsRequired: 30 },
    { title: '₹250 Off Next Bill', pointsRequired: 80 },
  ],
};
EOF

cat <<'EOF' > src/app/globals.css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    @apply bg-slate-950 text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200;
  }
}

@media print {
  @page {
    size: A5 portrait;
    margin: 0;
  }
  body {
    background: #ffffff !important;
    color: #0f172a !important;
    margin: 0 !important;
    padding: 0 !important;
  }
  body * {
    visibility: hidden;
  }
  #printable-a5-card,
  #printable-a5-card * {
    visibility: visible;
  }
  #printable-a5-card {
    position: fixed !important;
    left: 0 !important;
    top: 0 !important;
    width: 148mm !important;
    height: 210mm !important;
    margin: 0 !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    border: none !important;
    z-index: 99999 !important;
  }
}
EOF

cat <<'EOF' > src/app/layout.tsx
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'TapLoop — NFC & QR Loyalty Rewards for Local Businesses',
  description:
    'Zero-app, zero-POS customer retention platform for cafes, salons, gyms, and restaurants in Gujarat.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans min-h-screen">{children}</body>
    </html>
  );
}
EOF

cat <<'EOF' > src/app/api/auth/send-otp/route.ts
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
EOF

cat <<'EOF' > src/app/api/auth/verify-otp/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { DEVICE_COOKIE_NAME, ONE_YEAR_SECONDS, generateDeviceToken } from '@/lib/auth';
import { sendWhatsAppMessage } from '@/lib/whatsapp';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanPhone = String(body.phone || '').replace(/\D/g, '').slice(-10);
    const code = String(body.code || '').trim();
    const tagCode = String(body.tagCode || '').trim();

    if (cleanPhone.length !== 10 || code.length !== 4 || !tagCode) {
      return NextResponse.json({ error: 'Invalid verification details.' }, { status: 400 });
    }

    const otpRecord = await prisma.otpVerification.findUnique({ where: { phone: cleanPhone } });
    if (!otpRecord || otpRecord.code !== code || otpRecord.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Invalid or expired OTP.' }, { status: 400 });
    }

    const nfcTag = await prisma.nfcTag.findUnique({
      where: { tagCode },
      include: {
        business: {
          include: { offers: { where: { isActive: true }, orderBy: { pointsRequired: 'asc' } } },
        },
      },
    });

    if (!nfcTag || !nfcTag.isActive) {
      return NextResponse.json({ error: 'Tag not found or inactive.' }, { status: 404 });
    }

    const business = nfcTag.business;
    const deviceToken = generateDeviceToken();
    const pointsAwarded = business.pointsPerVisit * business.happyHourMultiplier;

    const membership = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.upsert({
        where: { phone: cleanPhone },
        update: {},
        create: { phone: cleanPhone },
      });

      await tx.customerDevice.create({
        data: { deviceToken, customerId: customer.id, lastUsedAt: new Date() },
      });

      const existing = await tx.membership.findUnique({
        where: { customerId_businessId: { customerId: customer.id, businessId: business.id } },
      });

      const updated = existing
        ? await tx.membership.update({
            where: { id: existing.id },
            data: {
              pointsBalance: { increment: pointsAwarded },
              totalVisits: { increment: 1 },
              lastVisitAt: new Date(),
            },
          })
        : await tx.membership.create({
            data: {
              customerId: customer.id,
              businessId: business.id,
              pointsBalance: pointsAwarded,
              totalVisits: 1,
              lastVisitAt: new Date(),
            },
          });

      await tx.transaction.create({
        data: {
          membershipId: updated.id,
          type: 'EARN',
          points: pointsAwarded,
          source: existing ? 'SCAN' : 'FIRST_SCAN',
        },
      });

      if (business.whatsappQuotaUsed < business.whatsappQuotaLimit) {
        await tx.business.update({
          where: { id: business.id },
          data: { whatsappQuotaUsed: { increment: 1 } },
        });
      }

      await tx.otpVerification.delete({ where: { phone: cleanPhone } });
      return updated;
    });

    await sendWhatsAppMessage({
      toPhone: cleanPhone,
      message: `Welcome to *${business.name}*! You earned +${pointsAwarded} pts. Balance: ${membership.pointsBalance} pts.`,
    });

    const nextOffer = business.offers.find((o) => o.pointsRequired > membership.pointsBalance) || null;
    const response = NextResponse.json({
      status: 'CHECKED_IN',
      deviceToken,
      business: {
        id: business.id,
        name: business.name,
        category: business.category,
        googleReviewUrl: business.googleReviewUrl,
        reviewBonusPoints: business.reviewBonusPoints,
        happyHourMultiplier: business.happyHourMultiplier,
      },
      membership,
      pointsAwarded,
      nextOffer,
      offers: business.offers,
    });

    response.cookies.set(DEVICE_COOKIE_NAME, deviceToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: ONE_YEAR_SECONDS,
      path: '/',
    });

    return response;
  } catch (err) {
    console.error('verify-otp error:', err);
    return NextResponse.json({ error: 'Verification failed.' }, { status: 500 });
  }
}
EOF

cat <<'EOF' > src/app/api/checkin/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDeviceTokenFromRequest } from '@/lib/auth';
import { calculateDistanceMeters, GEOFENCE_RADIUS_METERS } from '@/lib/geo';
import { sendWhatsAppMessage } from '@/lib/whatsapp';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tagCode = String(body.tagCode || '').trim();
    const lat = typeof body.lat === 'number' ? body.lat : null;
    const lng = typeof body.lng === 'number' ? body.lng : null;
    const deviceToken = await getDeviceTokenFromRequest(body.deviceToken);

    const nfcTag = await prisma.nfcTag.findUnique({
      where: { tagCode },
      include: {
        business: {
          include: { offers: { where: { isActive: true }, orderBy: { pointsRequired: 'asc' } } },
        },
      },
    });

    if (!nfcTag || !nfcTag.isActive) {
      return NextResponse.json({ error: 'NFC/QR tag not found or deactivated.' }, { status: 404 });
    }

    const business = nfcTag.business;
    if (business.subscriptionStatus === 'EXPIRED') {
      return NextResponse.json({ error: 'This business subscription is currently paused.' }, { status: 403 });
    }

    if (!deviceToken) {
      return NextResponse.json({
        status: 'NEEDS_AUTH',
        business: {
          id: business.id,
          name: business.name,
          category: business.category,
          pointsPerVisit: business.pointsPerVisit,
          happyHourMultiplier: business.happyHourMultiplier,
        },
      });
    }

    const device = await prisma.customerDevice.findUnique({
      where: { deviceToken },
      include: { customer: true },
    });

    if (!device) {
      return NextResponse.json({
        status: 'NEEDS_AUTH',
        business: {
          id: business.id,
          name: business.name,
          category: business.category,
          pointsPerVisit: business.pointsPerVisit,
          happyHourMultiplier: business.happyHourMultiplier,
        },
      });
    }

    if (lat !== null && lng !== null && tagCode !== 'pilot_001') {
      const distance = calculateDistanceMeters(lat, lng, business.lat, business.lng);
      if (distance > GEOFENCE_RADIUS_METERS) {
        return NextResponse.json({
          status: 'OUT_OF_RANGE',
          distance,
          maxDistance: GEOFENCE_RADIUS_METERS,
          business: { id: business.id, name: business.name, category: business.category },
        });
      }
    }

    const existingMembership = await prisma.membership.findUnique({
      where: {
        customerId_businessId: { customerId: device.customerId, businessId: business.id },
      },
    });

    if (existingMembership?.lastVisitAt) {
      const elapsedMs = Date.now() - existingMembership.lastVisitAt.getTime();
      const cooldownMs = business.cooldownMinutes * 60 * 1000;
      if (elapsedMs < cooldownMs) {
        const remainingMinutes = Math.ceil((cooldownMs - elapsedMs) / 60000);
        const nextOffer = business.offers.find((o) => o.pointsRequired > existingMembership.pointsBalance) || null;
        return NextResponse.json({
          status: 'COOLDOWN',
          remainingMinutes,
          business: {
            id: business.id,
            name: business.name,
            category: business.category,
            googleReviewUrl: business.googleReviewUrl,
            reviewBonusPoints: business.reviewBonusPoints,
            happyHourMultiplier: business.happyHourMultiplier,
          },
          membership: existingMembership,
          nextOffer,
          offers: business.offers,
        });
      }
    }

    const pointsAwarded = business.pointsPerVisit * business.happyHourMultiplier;

    const updatedMembership = await prisma.$transaction(async (tx) => {
      await tx.customerDevice.update({
        where: { id: device.id },
        data: { lastUsedAt: new Date() },
      });

      const membership = existingMembership
        ? await tx.membership.update({
            where: { id: existingMembership.id },
            data: {
              pointsBalance: { increment: pointsAwarded },
              totalVisits: { increment: 1 },
              lastVisitAt: new Date(),
            },
          })
        : await tx.membership.create({
            data: {
              customerId: device.customerId,
              businessId: business.id,
              pointsBalance: pointsAwarded,
              totalVisits: 1,
              lastVisitAt: new Date(),
            },
          });

      await tx.transaction.create({
        data: {
          membershipId: membership.id,
          type: 'EARN',
          points: pointsAwarded,
          source: existingMembership ? 'SCAN' : 'FIRST_SCAN',
        },
      });

      if (business.whatsappQuotaUsed < business.whatsappQuotaLimit) {
        await tx.business.update({
          where: { id: business.id },
          data: { whatsappQuotaUsed: { increment: 1 } },
        });
      }

      return membership;
    });

    await sendWhatsAppMessage({
      toPhone: device.customer.phone,
      message: `Checked in at *${business.name}*! +${pointsAwarded} pts. Balance: *${updatedMembership.pointsBalance} pts*.`,
    });

    const nextOffer = business.offers.find((o) => o.pointsRequired > updatedMembership.pointsBalance) || null;
    return NextResponse.json({
      status: 'CHECKED_IN',
      business: {
        id: business.id,
        name: business.name,
        category: business.category,
        googleReviewUrl: business.googleReviewUrl,
        reviewBonusPoints: business.reviewBonusPoints,
        happyHourMultiplier: business.happyHourMultiplier,
      },
      membership: updatedMembership,
      pointsAwarded,
      nextOffer,
      offers: business.offers,
    });
  } catch (err) {
    console.error('checkin error:', err);
    return NextResponse.json({ error: 'Check-in failed.' }, { status: 500 });
  }
}
EOF

cat <<'EOF' > src/app/api/review-bonus/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDeviceTokenFromRequest } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const businessId = String(body.businessId || '');
    const deviceToken = await getDeviceTokenFromRequest(body.deviceToken);

    if (!deviceToken || !businessId) {
      return NextResponse.json({ error: 'Unauthorized or missing businessId.' }, { status: 400 });
    }

    const device = await prisma.customerDevice.findUnique({ where: { deviceToken } });
    if (!device) return NextResponse.json({ error: 'Device not recognized.' }, { status: 401 });

    const result = await prisma.$transaction(async (tx) => {
      const membership = await tx.membership.findUnique({
        where: { customerId_businessId: { customerId: device.customerId, businessId } },
        include: { business: true },
      });

      if (!membership) throw new Error('Membership not found.');
      if (membership.hasClaimedReviewBonus) throw new Error('Review bonus already claimed.');

      const bonus = membership.business.reviewBonusPoints;
      const updated = await tx.membership.update({
        where: { id: membership.id },
        data: { pointsBalance: { increment: bonus }, hasClaimedReviewBonus: true },
      });

      await tx.transaction.create({
        data: { membershipId: membership.id, type: 'EARN', points: bonus, source: 'GOOGLE_REVIEW' },
      });

      return { membership: updated, bonus };
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to claim bonus.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
EOF

cat <<'EOF' > src/app/api/my-cards/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getDeviceTokenFromRequest } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const deviceToken = await getDeviceTokenFromRequest(body.deviceToken);
    if (!deviceToken) return NextResponse.json({ customer: null, cards: [] });

    const device = await prisma.customerDevice.findUnique({
      where: { deviceToken },
      include: {
        customer: {
          include: {
            memberships: {
              orderBy: { lastVisitAt: 'desc' },
              include: {
                business: {
                  include: { offers: { where: { isActive: true }, orderBy: { pointsRequired: 'asc' } } },
                },
                redemptionRequests: {
                  where: { status: 'PENDING', expiresAt: { gt: new Date() } },
                  include: { offer: true },
                  orderBy: { createdAt: 'desc' },
                  take: 1,
                },
              },
            },
          },
        },
      },
    });

    if (!device) return NextResponse.json({ customer: null, cards: [] });
    return NextResponse.json({
      customer: { id: device.customer.id, phone: device.customer.phone },
      cards: device.customer.memberships,
    });
  } catch (err) {
    console.error('my-cards error:', err);
    return NextResponse.json({ error: 'Failed to load wallet.' }, { status: 500 });
  }
}
EOF

cat <<'EOF' > src/app/api/redeem/request/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateFourDigitCode, getDeviceTokenFromRequest } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const offerId = String(body.offerId || '');
    const deviceToken = await getDeviceTokenFromRequest(body.deviceToken);

    if (!deviceToken || !offerId) {
      return NextResponse.json({ error: 'Missing required details.' }, { status: 400 });
    }

    const device = await prisma.customerDevice.findUnique({ where: { deviceToken } });
    if (!device) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });

    const offer = await prisma.offer.findUnique({ where: { id: offerId } });
    if (!offer || !offer.isActive) return NextResponse.json({ error: 'Offer not available.' }, { status: 404 });

    const membership = await prisma.membership.findUnique({
      where: { customerId_businessId: { customerId: device.customerId, businessId: offer.businessId } },
    });

    if (!membership || membership.pointsBalance < offer.pointsRequired) {
      return NextResponse.json({ error: 'Insufficient points for this reward.' }, { status: 400 });
    }

    let code = generateFourDigitCode();
    for (let i = 0; i < 5; i++) {
      const collision = await prisma.redemptionRequest.findUnique({ where: { code } });
      if (!collision) break;
      code = generateFourDigitCode();
    }

    const redemption = await prisma.redemptionRequest.create({
      data: {
        code,
        membershipId: membership.id,
        offerId: offer.id,
        pointsCost: offer.pointsRequired,
        status: 'PENDING',
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
      include: { offer: true },
    });

    return NextResponse.json({ redemption });
  } catch (err) {
    console.error('redeem request error:', err);
    return NextResponse.json({ error: 'Could not generate redemption code.' }, { status: 500 });
  }
}
EOF

cat <<'EOF' > src/app/api/redeem/approve/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const requestId = String(body.requestId || '');
    const pin = String(body.pin || '').trim();

    if (!requestId || !pin) {
      return NextResponse.json({ error: 'Request ID and Merchant PIN are required.' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const redemption = await tx.redemptionRequest.findUnique({
        where: { id: requestId },
        include: { offer: true, membership: { include: { business: true } } },
      });

      if (!redemption) throw new Error('Redemption request not found.');
      if (redemption.membership.business.merchantPin !== pin) throw new Error('Incorrect Merchant PIN.');
      if (redemption.status !== 'PENDING') throw new Error('Request already processed.');
      if (redemption.expiresAt < new Date()) {
        await tx.redemptionRequest.update({ where: { id: redemption.id }, data: { status: 'EXPIRED' } });
        throw new Error('Redemption code expired.');
      }
      if (redemption.membership.pointsBalance < redemption.pointsCost) {
        throw new Error('Insufficient customer points.');
      }

      await tx.redemptionRequest.update({ where: { id: redemption.id }, data: { status: 'APPROVED' } });
      const updatedMembership = await tx.membership.update({
        where: { id: redemption.membershipId },
        data: { pointsBalance: { decrement: redemption.pointsCost } },
      });
      await tx.transaction.create({
        data: { membershipId: redemption.membershipId, type: 'REDEEM', points: redemption.pointsCost, source: 'CASHIER' },
      });

      return { updatedMembership, offerTitle: redemption.offer.title };
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Approval failed.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
EOF

cat <<'EOF' > src/app/api/merchant/[businessId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const business = await prisma.business.findUnique({
      where: { id: businessId },
      include: { nfcTags: true, offers: { orderBy: { pointsRequired: 'asc' } } },
    });

    if (!business) return NextResponse.json({ error: 'Business not found.' }, { status: 404 });

    const [totalMembers, repeatAgg, pendingRedemptions] = await Promise.all([
      prisma.membership.count({ where: { businessId } }),
      prisma.membership.aggregate({
        where: { businessId, totalVisits: { gt: 1 } },
        _sum: { totalVisits: true },
      }),
      prisma.redemptionRequest.findMany({
        where: { status: 'PENDING', expiresAt: { gt: new Date() }, membership: { businessId } },
        include: { offer: true, membership: { include: { customer: true } } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return NextResponse.json({
      business,
      kpis: {
        totalMembers,
        totalRepeatVisits: repeatAgg._sum.totalVisits || 0,
        activeOffers: business.offers.filter((o) => o.isActive).length,
      },
      pendingRedemptions,
    });
  } catch (err) {
    console.error('merchant GET error:', err);
    return NextResponse.json({ error: 'Failed to load merchant data.' }, { status: 500 });
  }
}
EOF

cat <<'EOF' > src/app/api/merchant/[businessId]/settings/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ businessId: string }> }
) {
  try {
    const { businessId } = await context.params;
    const body = await req.json();
    const data: Record<string, unknown> = {};

    if (typeof body.happyHourMultiplier === 'number') {
      data.happyHourMultiplier = body.happyHourMultiplier === 2 ? 2 : 1;
    }
    if (typeof body.googleReviewUrl === 'string') {
      data.googleReviewUrl = body.googleReviewUrl.trim() || null;
    }
    if (typeof body.reviewBonusPoints === 'number') {
      data.reviewBonusPoints = Math.max(5, Math.min(200, body.reviewBonusPoints));
    }

    const updated = await prisma.business.update({ where: { id: businessId }, data });
    return NextResponse.json({ business: updated });
  } catch (err) {
    console.error('merchant settings PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update settings.' }, { status: 500 });
  }
}
EOF

cat <<'EOF' > src/app/api/merchant/[businessId]/offers/route.ts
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
EOF

cat <<'EOF' > src/app/api/admin/businesses/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAdminSecret } from '@/lib/auth';
import { Category, SubscriptionStatus } from '@prisma/client';
import { STARTER_OFFERS_BY_CATEGORY } from '@/lib/themes';

export async function GET(req: NextRequest) {
  if (!verifyAdminSecret(req.headers.get('x-admin-secret'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const businesses = await prisma.business.findMany({
    orderBy: { createdAt: 'desc' },
    include: { nfcTags: true, _count: { select: { memberships: true, offers: true } } },
  });
  return NextResponse.json({ businesses });
}

export async function POST(req: NextRequest) {
  if (!verifyAdminSecret(req.headers.get('x-admin-secret'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const category = body.category as Category;
    const tagCode = String(body.tagCode || '').trim();
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const googleReviewUrl = body.googleReviewUrl ? String(body.googleReviewUrl).trim() : null;

    if (!name || !category || !tagCode || Number.isNaN(lat) || Number.isNaN(lng)) {
      return NextResponse.json({ error: 'All required fields must be filled.' }, { status: 400 });
    }

    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.floor(100 + Math.random() * 900)}`;
    const starterOffers = STARTER_OFFERS_BY_CATEGORY[category] || [];

    const business = await prisma.business.create({
      data: {
        name,
        slug,
        category,
        lat,
        lng,
        googleReviewUrl,
        nfcTags: { create: { tagCode, isActive: true } },
        offers: {
          create: starterOffers.map((o) => ({
            title: o.title,
            pointsRequired: o.pointsRequired,
            isActive: true,
          })),
        },
      },
      include: { nfcTags: true, offers: true },
    });

    return NextResponse.json({ business });
  } catch (err) {
    console.error('admin business POST error:', err);
    return NextResponse.json({ error: 'Tag code may already exist or input is invalid.' }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifyAdminSecret(req.headers.get('x-admin-secret'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const business = await prisma.business.update({
      where: { id: String(body.businessId || '') },
      data: { subscriptionStatus: body.subscriptionStatus as SubscriptionStatus },
    });
    return NextResponse.json({ business });
  } catch (err) {
    console.error('admin business PATCH error:', err);
    return NextResponse.json({ error: 'Failed to update status.' }, { status: 500 });
  }
}
EOF

cat <<'EOF' > src/components/LiveSimulator.tsx
'use client';

import { useState } from 'react';
import { Smartphone, Sparkles, CheckCircle2, RotateCcw, Wifi } from 'lucide-react';

export default function LiveSimulator() {
  const [points, setPoints] = useState(10);
  const [visits, setVisits] = useState(1);
  const [pulse, setPulse] = useState(false);

  const target = 30;
  const progress = Math.min(100, (points / target) * 100);
  const unlocked = points >= target;

  const handleTap = () => {
    setPulse(true);
    setPoints((p) => p + 10);
    setVisits((v) => v + 1);
    setTimeout(() => setPulse(false), 600);
  };

  return (
    <div className="relative mx-auto w-full max-w-[330px]">
      <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-emerald-500/20 via-teal-500/10 to-amber-500/10 blur-2xl" />
      <div className="relative rounded-[2.25rem] border border-white/15 bg-slate-900/90 p-3 shadow-2xl backdrop-blur-xl">
        <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-white/15" />
        <div
          className={`relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-amber-900 via-stone-900 to-neutral-950 p-5 transition-transform duration-300 ${
            pulse ? 'scale-[1.02] ring-2 ring-emerald-400' : 'scale-100'
          }`}
        >
          <div className="flex items-start justify-between">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                Cafe • Sargasan
              </span>
              <h3 className="mt-2 text-lg font-bold text-white">Brew House Cafe</h3>
            </div>
            <Wifi className="h-5 w-5 rotate-90 text-emerald-400/80" />
          </div>
          <div className="mt-6 flex items-end justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-stone-400">Point Balance</p>
              <p className="text-4xl font-extrabold tracking-tight text-white">
                {points} <span className="text-sm font-medium text-emerald-400">pts</span>
              </p>
            </div>
            <p className="text-xs font-medium text-stone-300">{visits} Visits</p>
          </div>
          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-stone-300">Free Cold Coffee</span>
              <span className={unlocked ? 'font-bold text-emerald-400' : 'text-amber-300'}>
                {unlocked ? 'UNLOCKED!' : `${target - points} pts left`}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/40">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  unlocked
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-400'
                    : 'bg-gradient-to-r from-amber-500 to-amber-300'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
        <div className="mt-4 space-y-2.5 px-1 pb-2">
          {unlocked ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-2.5 text-xs font-medium text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Reward unlocked! Ready to redeem at counter.
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs text-slate-300">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
              Tap NFC standee again to simulate repeat visit.
            </div>
          )}
          <div className="flex gap-2">
            <button
              onClick={handleTap}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 active:scale-95"
            >
              <Smartphone className="h-4 w-4" />
              Simulate Counter NFC Tap (+10 pts)
            </button>
            {points > 10 && (
              <button
                onClick={() => {
                  setPoints(10);
                  setVisits(1);
                }}
                title="Reset Simulator"
                className="rounded-xl border border-white/10 bg-white/5 px-3 text-slate-300 transition hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
EOF

cat <<'EOF' > src/components/PrintTentCardModal.tsx
'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, X, Wifi } from 'lucide-react';

interface PrintTentCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessName: string;
  tagCode: string;
  offers: Array<{ id: string; title: string; pointsRequired: number }>;
}

export default function PrintTentCardModal({
  isOpen,
  onClose,
  businessName,
  tagCode,
  offers,
}: PrintTentCardModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    QRCode.toDataURL(`${baseUrl}/t/${tagCode}`, {
      width: 600,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    }).then(setQrDataUrl);
  }, [isOpen, tagCode]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-sm">
      <div className="relative max-h-[95vh] overflow-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">A5 Counter Tent Card (148 × 210 mm)</h3>
            <p className="text-xs text-slate-500">All dashboard UI is hidden during print.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" /> Print A5
            </button>
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div
          id="printable-a5-card"
          className="mx-auto flex flex-col justify-between overflow-hidden rounded-xl border-2 border-slate-900 bg-white p-8 text-center text-slate-900"
          style={{ width: '148mm', height: '210mm' }}
        >
          <div className="rounded-2xl border-2 border-dashed border-emerald-500 bg-emerald-50/70 py-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white">
              <Wifi className="h-6 w-6 rotate-90" />
            </div>
            <p className="mt-2 text-sm font-extrabold uppercase tracking-widest text-emerald-800">
              Tap Phone Here
            </p>
          </div>
          <div className="my-2">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-slate-400">VIP Rewards Club</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">{businessName}</h1>
            <p className="mt-1 text-sm font-medium text-slate-600">No app download. Earn in 1 second.</p>
          </div>
          <div className="mx-auto rounded-2xl border-2 border-slate-900 bg-white p-3 shadow-sm">
            {qrDataUrl && <img src={qrDataUrl} alt="Scan QR Code" className="h-44 w-44 object-contain" />}
          </div>
          <div className="rounded-xl bg-slate-900 p-4 text-left text-white">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              Member Rewards
            </p>
            <ul className="space-y-1.5 text-sm">
              {offers.slice(0, 3).map((offer) => (
                <li key={offer.id} className="flex items-center justify-between font-medium">
                  <span>{offer.title}</span>
                  <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-300">
                    {offer.pointsRequired} pts
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Powered by TapLoop • Tag: {tagCode}
          </p>
        </div>
      </div>
    </div>
  );
}
EOF

cat <<'EOF' > src/app/page.tsx
import Link from 'next/link';
import { Wifi, MessageSquare, ShieldCheck, Gift, Check, ArrowRight, Wallet, Sparkles } from 'lucide-react';
import LiveSimulator from '@/components/LiveSimulator';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950">
              <Wifi className="h-5 w-5 rotate-90" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-white">TapLoop</span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex">
            <a href="#how" className="hover:text-white">How it Works</a>
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#pricing" className="hover:text-white">Pricing</a>
            <Link href="/my-cards" className="hover:text-white">My Wallet</Link>
          </nav>
          <Link
            href="/t/pilot_001"
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 px-4 py-2 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110"
          >
            Try Live Scan <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" /> Built for Gujarat Local Businesses
          </span>
          <h1 className="mt-5 text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            Turn walk-ins into{' '}
            <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
              repeat regulars
            </span>{' '}
            in one tap.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
            Zero app downloads. Zero POS integration. Place an NFC + QR standee in Sargasan,
            Kudasan, Infocity, SG Highway, or Prahlad Nagar.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/t/pilot_001"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-6 py-3.5 text-sm font-bold text-slate-950"
            >
              Try Live Demo Scan <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-white"
            >
              Field Admin Console
            </Link>
          </div>
        </div>
        <LiveSimulator />
      </section>

      <section id="how" className="border-t border-white/10 py-20">
        <div className="mx-auto max-w-6xl px-4 grid gap-6 md:grid-cols-3">
          {[
            ['01', 'Tap NFC or Scan QR', 'First-timers verify via 1-step WhatsApp OTP; regulars check in silently.'],
            ['02', 'Auto WhatsApp Nudge', 'Instant balance receipt shows points earned and rewards ahead.'],
            ['03', '1-Tap Counter Redeem', '5-minute 4-digit code pops up live on the merchant console.'],
          ].map(([step, title, desc]) => (
            <div key={step} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
              <span className="text-xs font-black tracking-widest text-emerald-400">STEP {step}</span>
              <h3 className="mt-3 text-xl font-bold text-white">{title}</h3>
              <p className="mt-2 text-sm text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="border-t border-white/10 py-20">
        <div className="mx-auto max-w-6xl px-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [Wallet, 'Shop-Specific Wallets', 'Isolated balances per business.'],
            [MessageSquare, 'WhatsApp Receipts', 'Meta Cloud API with console fallback.'],
            [ShieldCheck, '150m GPS Anti-Fraud', 'Geofence + cooldown protection.'],
            [Gift, 'Custom Offer Tiers', '2x Happy Hour & Google Review bonus.'],
          ].map(([Icon, title, desc]) => {
            const Comp = Icon as typeof Wallet;
            return (
              <div key={title as string} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <Comp className="h-6 w-6 text-emerald-400" />
                <h3 className="mt-4 text-lg font-bold text-white">{title as string}</h3>
                <p className="mt-2 text-sm text-slate-400">{desc as string}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section id="pricing" className="border-t border-white/10 py-20">
        <div className="mx-auto max-w-6xl px-4 grid gap-6 lg:grid-cols-3">
          {[
            ['Starter QR', '₹299', false, ['1 QR standee', 'Up to 3 offers', 'In-app progress bar']],
            ['Growth Hybrid', '₹699', true, ['1 Hybrid NFC+QR Standee', '500 WhatsApp receipts/mo', 'Google Review booster']],
            ['Pro Multi-Counter', '₹1,299', false, ['2 Hybrid NFC+QR Standees', '1,500 WhatsApp receipts/mo', 'Priority support']],
          ].map(([name, price, highlight, features]) => (
            <div
              key={name as string}
              className={`rounded-2xl border p-8 ${
                highlight ? 'border-emerald-400/50 bg-emerald-500/[0.07]' : 'border-white/10 bg-white/[0.04]'
              }`}
            >
              <h3 className="text-xl font-bold text-white">{name as string}</h3>
              <p className="mt-4 text-4xl font-black text-white">
                {price as string} <span className="text-sm font-normal text-slate-400">/mo</span>
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-300">
                {(features as string[]).map((f) => (
                  <li key={f} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-emerald-400" /> {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
EOF

cat <<'EOF' > src/app/t/'[tagCode]'/page.tsx
'use client';

import { useEffect, useState, useCallback, use } from 'react';
import Link from 'next/link';
import { Loader2, CheckCircle2, MapPinOff, Clock, Star, Wallet, Sparkles, ExternalLink } from 'lucide-react';
import { CATEGORY_THEMES } from '@/lib/themes';
import { Category } from '@prisma/client';

interface CheckInResponse {
  status: 'CHECKED_IN' | 'NEEDS_AUTH' | 'COOLDOWN' | 'OUT_OF_RANGE';
  deviceToken?: string;
  business: {
    id: string;
    name: string;
    category: Category;
    googleReviewUrl?: string | null;
    reviewBonusPoints?: number;
  };
  membership?: {
    id: string;
    pointsBalance: number;
    totalVisits: number;
    hasClaimedReviewBonus: boolean;
  };
  pointsAwarded?: number;
  remainingMinutes?: number;
  distance?: number;
  nextOffer?: { id: string; title: string; pointsRequired: number } | null;
}

export default function CheckInPage({ params }: { params: Promise<{ tagCode: string }> }) {
  const { tagCode } = use(params);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<CheckInResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '']);
  const [devHint, setDevHint] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reviewClaimed, setReviewClaimed] = useState(false);

  const performCheckIn = useCallback(async () => {
    setLoading(true);
    setError(null);
    let coords: { lat?: number; lng?: number } = {};
    try {
      coords = await new Promise((resolve) => {
        if (!navigator.geolocation) return resolve({});
        const t = setTimeout(() => resolve({}), 3000);
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            clearTimeout(t);
            resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          },
          () => {
            clearTimeout(t);
            resolve({});
          },
          { timeout: 3000, maximumAge: 60000 }
        );
      });
    } catch {
      coords = {};
    }

    const backupToken = typeof window !== 'undefined' ? window.localStorage.getItem('taploop_device_token') : null;
    try {
      const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tagCode, deviceToken: backupToken, ...coords }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Check-in failed.');
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, [tagCode]);

  useEffect(() => {
    performCheckIn();
  }, [performCheckIn]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setOtpSent(true);
      if (json.devHint) setDevHint(json.devHint);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length !== 4) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code, tagCode }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      if (json.deviceToken) window.localStorage.setItem('taploop_device_token', json.deviceToken);
      setData(json);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimReviewBonus = async () => {
    if (!data?.business?.id || !data.business.googleReviewUrl) return;
    window.open(data.business.googleReviewUrl, '_blank', 'noopener,noreferrer');
    const backupToken = window.localStorage.getItem('taploop_device_token');
    const res = await fetch('/api/review-bonus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ businessId: data.business.id, deviceToken: backupToken }),
    });
    const json = await res.json();
    if (res.ok && json.membership) {
      setReviewClaimed(true);
      setData((prev) => (prev ? { ...prev, membership: json.membership } : prev));
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-6">
        <Loader2 className="h-10 w-10 animate-spin text-emerald-400" />
        <p className="mt-4 text-sm text-slate-300">Checking you in...</p>
      </div>
    );
  }
  if (error && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-rose-200">
        {error}
      </div>
    );
  }
  if (!data) return null;

  const theme = CATEGORY_THEMES[data.business.category] || CATEGORY_THEMES.CAFE;

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-md space-y-5">
        {data.status === 'NEEDS_AUTH' && (
          <div className={`rounded-3xl border border-white/15 bg-gradient-to-br ${theme.gradient} p-6`}>
            <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ${theme.badge}`}>
              {theme.label} Rewards
            </span>
            <h1 className="mt-3 text-2xl font-black text-white">{data.business.name}</h1>
            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
                <div className="flex overflow-hidden rounded-xl border border-white/15 bg-black/40">
                  <span className="border-r border-white/10 px-3.5 py-3 text-sm font-bold text-slate-300">+91</span>
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    className="w-full bg-transparent px-3.5 py-3 text-base font-semibold text-white outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting || phone.length !== 10}
                  className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 py-3.5 text-sm font-bold text-slate-950"
                >
                  {submitting ? 'Sending OTP...' : 'Get WhatsApp OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
                {devHint && (
                  <div className="rounded-lg border border-amber-400/30 bg-amber-500/15 px-3 py-2 text-center text-xs text-amber-200">
                    Mock WhatsApp OTP: <strong>{devHint}</strong>
                  </div>
                )}
                <div className="flex justify-center gap-3">
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      id={`otp-${idx}`}
                      type="text"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        const next = [...otp];
                        next[idx] = val;
                        setOtp(next);
                        if (val && idx < 3) document.getElementById(`otp-${idx + 1}`)?.focus();
                      }}
                      className="h-14 w-14 rounded-xl border border-white/20 bg-black/40 text-center text-2xl font-bold text-white"
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={submitting || otp.join('').length !== 4}
                  className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 py-3.5 text-sm font-bold text-slate-950"
                >
                  {submitting ? 'Verifying...' : 'Verify & Collect Points'}
                </button>
              </form>
            )}
          </div>
        )}

        {data.status === 'OUT_OF_RANGE' && (
          <div className="rounded-3xl border border-amber-500/30 bg-white/[0.04] p-6 text-center">
            <MapPinOff className="mx-auto h-12 w-12 text-amber-400" />
            <h2 className="mt-4 text-xl font-bold text-white">Too Far From Counter</h2>
            <p className="mt-2 text-sm text-slate-300">Distance: {data.distance}m (max 150m).</p>
          </div>
        )}

        {(data.status === 'CHECKED_IN' || data.status === 'COOLDOWN') && data.membership && (
          <>
            <div className={`rounded-3xl border border-white/15 bg-gradient-to-br ${theme.gradient} p-6`}>
              <div className="flex items-center justify-between">
                <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ${theme.badge}`}>
                  {data.business.name}
                </span>
                {data.status === 'CHECKED_IN' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" /> +{data.pointsAwarded} pts
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                    <Clock className="h-3.5 w-3.5" /> Cooldown ({data.remainingMinutes}m)
                  </span>
                )}
              </div>
              <div className="mt-6">
                <p className="text-xs uppercase tracking-widest text-slate-300">Your Balance</p>
                <p className="text-5xl font-black text-white">
                  {data.membership.pointsBalance} <span className="text-lg text-emerald-400">pts</span>
                </p>
                <p className="mt-1 text-xs text-slate-300">Total Visits: {data.membership.totalVisits}</p>
              </div>
              {data.nextOffer && (
                <div className="mt-6">
                  <div className="mb-1.5 flex justify-between text-xs text-slate-200">
                    <span>Next: {data.nextOffer.title}</span>
                    <span className="text-amber-300">
                      {data.nextOffer.pointsRequired - data.membership.pointsBalance} pts left
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/40">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300"
                      style={{
                        width: `${Math.min(100, (data.membership.pointsBalance / data.nextOffer.pointsRequired) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {data.membership.totalVisits >= 2 &&
              data.business.googleReviewUrl &&
              !data.membership.hasClaimedReviewBonus &&
              !reviewClaimed && (
                <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-5">
                  <div className="flex items-center gap-2 text-amber-300">
                    <Star className="h-5 w-5 fill-amber-400" />
                    <span className="text-xs font-bold uppercase">VIP Bonus</span>
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-white">
                    Rate {data.business.name} on Google & get +{data.business.reviewBonusPoints} pts
                  </h3>
                  <button
                    onClick={handleClaimReviewBonus}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 text-sm font-bold text-slate-950"
                  >
                    Leave Review & Claim Bonus <ExternalLink className="h-4 w-4" />
                  </button>
                </div>
              )}

            {reviewClaimed && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 p-4 text-sm text-emerald-300">
                <Sparkles className="h-5 w-5" /> Bonus points added!
              </div>
            )}

            <Link
              href="/my-cards"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] py-3.5 text-sm font-bold text-white"
            >
              <Wallet className="h-4 w-4 text-emerald-400" /> Open My Loyalty Wallet
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
EOF

cat <<'EOF' > src/app/my-cards/page.tsx
'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Wallet, Loader2, Gift, X, ArrowLeft } from 'lucide-react';
import { CATEGORY_THEMES } from '@/lib/themes';
import { Category } from '@prisma/client';

interface Offer {
  id: string;
  title: string;
  pointsRequired: number;
}

interface Card {
  id: string;
  pointsBalance: number;
  totalVisits: number;
  business: { id: string; name: string; category: Category; offers: Offer[] };
}

export default function MyCardsPage() {
  const [loading, setLoading] = useState(true);
  const [cards, setCards] = useState<Card[]>([]);
  const [activeCode, setActiveCode] = useState<{ code: string; offerTitle: string } | null>(null);

  const loadWallet = useCallback(async () => {
    setLoading(true);
    const backupToken = typeof window !== 'undefined' ? window.localStorage.getItem('taploop_device_token') : null;
    try {
      const res = await fetch('/api/my-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceToken: backupToken }),
      });
      const json = await res.json();
      setCards(json.cards || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  const handleRedeem = async (offerId: string, offerTitle: string) => {
    const backupToken = window.localStorage.getItem('taploop_device_token');
    const res = await fetch('/api/redeem/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ offerId, deviceToken: backupToken }),
    });
    const json = await res.json();
    if (!res.ok) return alert(json.error);
    setActiveCode({ code: json.redemption.code, offerTitle });
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <Wallet className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-black text-white">My Wallet</h1>
          </div>
          <Link href="/" className="flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
          </div>
        ) : cards.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
            <p className="text-sm text-slate-300">No loyalty cards yet.</p>
            <Link
              href="/t/pilot_001"
              className="mt-4 inline-block rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-5 py-2.5 text-sm font-bold text-slate-950"
            >
              Try Demo Scan
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {cards.map((card) => {
              const theme = CATEGORY_THEMES[card.business.category] || CATEGORY_THEMES.CAFE;
              return (
                <div
                  key={card.id}
                  className={`rounded-3xl border border-white/15 bg-gradient-to-br ${theme.gradient} p-5`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${theme.badge}`}>
                        {theme.label}
                      </span>
                      <h2 className="mt-2 text-xl font-bold text-white">{card.business.name}</h2>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-black text-white">{card.pointsBalance}</p>
                      <p className="text-[11px] font-semibold text-emerald-400">pts • {card.totalVisits} visits</p>
                    </div>
                  </div>
                  <div className="mt-5 space-y-2">
                    {card.business.offers.map((offer) => {
                      const unlocked = card.pointsBalance >= offer.pointsRequired;
                      return (
                        <div
                          key={offer.id}
                          className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-2.5">
                            <Gift className={`h-4 w-4 ${unlocked ? 'text-emerald-400' : 'text-slate-500'}`} />
                            <div>
                              <p className="text-sm font-semibold text-white">{offer.title}</p>
                              <p className="text-[11px] text-slate-400">{offer.pointsRequired} pts</p>
                            </div>
                          </div>
                          {unlocked ? (
                            <button
                              onClick={() => handleRedeem(offer.id, offer.title)}
                              className="rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-bold text-slate-950"
                            >
                              Redeem
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500">Locked</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {activeCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-xs rounded-3xl border border-emerald-400/40 bg-slate-900 p-6 text-center">
            <div className="flex justify-end">
              <button onClick={() => setActiveCode(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">Show Cashier to Claim</p>
            <p className="mt-1 text-sm font-semibold text-white">{activeCode.offerTitle}</p>
            <div className="my-5 rounded-2xl border-2 border-dashed border-emerald-400/60 bg-black/50 py-5">
              <span className="text-5xl font-black tracking-[0.2em] text-white">#{activeCode.code}</span>
            </div>
            <p className="text-xs text-slate-400">Valid for 5 minutes.</p>
          </div>
        </div>
      )}
    </div>
  );
}
EOF

cat <<'EOF' > src/app/merchant/'[businessId]'/page.tsx
'use client';

import { useEffect, useState, useCallback, use } from 'react';
import { Users, Repeat, Gift, Zap, Printer, CheckCircle2, Plus, Loader2, BellRing } from 'lucide-react';
import PrintTentCardModal from '@/components/PrintTentCardModal';

interface MerchantData {
  business: {
    id: string;
    name: string;
    happyHourMultiplier: number;
    googleReviewUrl: string | null;
    nfcTags: Array<{ tagCode: string }>;
    offers: Array<{ id: string; title: string; pointsRequired: number; isActive: boolean }>;
  };
  kpis: { totalMembers: number; totalRepeatVisits: number; activeOffers: number };
  pendingRedemptions: Array<{
    id: string;
    code: string;
    pointsCost: number;
    offer: { title: string };
    membership: { customer: { phone: string } };
  }>;
}

export default function MerchantDashboard({ params }: { params: Promise<{ businessId: string }> }) {
  const { businessId } = use(params);
  const [data, setData] = useState<MerchantData | null>(null);
  const [pin, setPin] = useState('1234');
  const [newOfferTitle, setNewOfferTitle] = useState('');
  const [newOfferPoints, setNewOfferPoints] = useState('40');
  const [reviewUrl, setReviewUrl] = useState('');
  const [printOpen, setPrintOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    const res = await fetch(`/api/merchant/${businessId}`);
    if (res.ok) {
      const json: MerchantData = await res.json();
      setData(json);
      setReviewUrl((prev) => prev || json.business.googleReviewUrl || '');
    }
    setLoading(false);
  }, [businessId]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleApprove = async (requestId: string) => {
    const res = await fetch('/api/redeem/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId, pin }),
    });
    const json = await res.json();
    if (!res.ok) return alert(json.error);
    fetchData();
  };

  const toggleHappyHour = async () => {
    if (!data) return;
    const next = data.business.happyHourMultiplier === 2 ? 1 : 2;
    await fetch(`/api/merchant/${businessId}/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ happyHourMultiplier: next }),
    });
    fetchData();
  };

  const saveReviewUrl = async () => {
    await fetch(`/api/merchant/${businessId}/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ googleReviewUrl: reviewUrl }),
    });
    fetchData();
  };

  const handleAddOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOfferTitle.trim()) return;
    await fetch(`/api/merchant/${businessId}/offers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newOfferTitle, pointsRequired: Number(newOfferPoints) }),
    });
    setNewOfferTitle('');
    fetchData();
  };

  const toggleOffer = async (offerId: string, current: boolean) => {
    await fetch(`/api/merchant/${businessId}/offers`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ offerId, isActive: !current }),
    });
    fetchData();
  };

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">Merchant Counter Console</p>
            <h1 className="text-2xl font-black">{data.business.name}</h1>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="w-20 rounded-lg border border-white/20 bg-slate-800 px-3 py-2 text-center text-sm font-bold text-white"
            />
            <button
              onClick={() => setPrintOpen(true)}
              className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950"
            >
              <Printer className="h-4 w-4" /> Print A5 Tent Card
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        {data.pendingRedemptions.map((req) => (
          <div
            key={req.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-5 animate-pulse-slow"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white">
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-emerald-700">Live Redemption • Code #{req.code}</p>
                <p className="text-lg font-black text-slate-900">
                  {req.offer.title} ({req.pointsCost} pts) — +91 {req.membership.customer.phone}
                </p>
              </div>
            </div>
            <button
              onClick={() => handleApprove(req.id)}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white"
            >
              <CheckCircle2 className="h-4 w-4" /> Approve & Deduct
            </button>
          </div>
        ))}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <Users className="h-5 w-5 text-slate-400" />
            <p className="mt-3 text-xs font-semibold uppercase text-slate-500">Loyalty Members</p>
            <p className="text-3xl font-black">{data.kpis.totalMembers}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <Repeat className="h-5 w-5 text-slate-400" />
            <p className="mt-3 text-xs font-semibold uppercase text-slate-500">Repeat Visits</p>
            <p className="text-3xl font-black">{data.kpis.totalRepeatVisits}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <Gift className="h-5 w-5 text-slate-400" />
            <p className="mt-3 text-xs font-semibold uppercase text-slate-500">Active Rewards</p>
            <p className="text-3xl font-black">{data.kpis.activeOffers}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <Zap className="h-5 w-5 text-amber-500" />
              <span className="text-xs font-bold uppercase text-slate-500">Happy Hour</span>
            </div>
            <button
              onClick={toggleHappyHour}
              className={`mt-4 w-full rounded-xl py-2.5 text-sm font-bold ${
                data.business.happyHourMultiplier === 2 ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-white'
              }`}
            >
              {data.business.happyHourMultiplier === 2 ? '2x Double Points ON' : 'Enable 2x Happy Hour'}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold">Google Review Booster</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            <input
              type="url"
              value={reviewUrl}
              onChange={(e) => setReviewUrl(e.target.value)}
              placeholder="https://maps.google.com/?q=..."
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
            <button onClick={saveReviewUrl} className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">
              Save Link
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold">Offer Manager</h2>
          <form onSubmit={handleAddOffer} className="mt-4 flex flex-wrap gap-3">
            <input
              type="text"
              required
              value={newOfferTitle}
              onChange={(e) => setNewOfferTitle(e.target.value)}
              placeholder="e.g. Free Cold Coffee"
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
            <input
              type="number"
              required
              min={10}
              value={newOfferPoints}
              onChange={(e) => setNewOfferPoints(e.target.value)}
              className="w-28 rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
            <button type="submit" className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white">
              <Plus className="h-4 w-4" /> Add Offer
            </button>
          </form>
          <div className="mt-5 divide-y divide-slate-100">
            {data.business.offers.map((offer) => (
              <div key={offer.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-semibold">{offer.title}</p>
                  <p className="text-xs text-slate-500">{offer.pointsRequired} pts required</p>
                </div>
                <button
                  onClick={() => toggleOffer(offer.id, offer.isActive)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    offer.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {offer.isActive ? 'Active' : 'Paused'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>

      <PrintTentCardModal
        isOpen={printOpen}
        onClose={() => setPrintOpen(false)}
        businessName={data.business.name}
        tagCode={data.business.nfcTags[0]?.tagCode || 'pilot_001'}
        offers={data.business.offers.filter((o) => o.isActive)}
      />
    </div>
  );
}
EOF

cat <<'EOF' > src/app/admin/page.tsx
'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { MapPin, Copy, ExternalLink, Lock, PlusCircle } from 'lucide-react';
import { Category, SubscriptionStatus } from '@prisma/client';

interface Shop {
  id: string;
  name: string;
  category: Category;
  subscriptionStatus: SubscriptionStatus;
  whatsappQuotaUsed: number;
  whatsappQuotaLimit: number;
  nfcTags: Array<{ tagCode: string }>;
  _count: { memberships: number; offers: number };
}

export default function AdminPage() {
  const [secret, setSecret] = useState('');
  const [authed, setAuthed] = useState(false);
  const [shops, setShops] = useState<Shop[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('CAFE');
  const [tagCode, setTagCode] = useState('tag_002');
  const [lat, setLat] = useState('23.1886');
  const [lng, setLng] = useState('72.6289');
  const [googleReviewUrl, setGoogleReviewUrl] = useState('');

  const loadShops = useCallback(async (key: string) => {
    const res = await fetch('/api/admin/businesses', { headers: { 'x-admin-secret': key } });
    if (res.ok) {
      const json = await res.json();
      setShops(json.businesses || []);
      setAuthed(true);
    } else {
      alert('Invalid ADMIN_SECRET_KEY');
    }
  }, []);

  const captureGps = () => {
    if (!navigator.geolocation) return alert('Geolocation not supported.');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
      },
      () => alert('Could not capture GPS.')
    );
  };

  const handleOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/businesses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
      body: JSON.stringify({ name, category, tagCode, lat: Number(lat), lng: Number(lng), googleReviewUrl }),
    });
    const json = await res.json();
    if (!res.ok) return alert(json.error);
    setName('');
    setTagCode(`tag_00${shops.length + 3}`);
    loadShops(secret);
  };

  const toggleStatus = async (shop: Shop) => {
    const next: SubscriptionStatus = shop.subscriptionStatus === 'ACTIVE' ? 'EXPIRED' : 'ACTIVE';
    await fetch('/api/admin/businesses', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
      body: JSON.stringify({ businessId: shop.id, subscriptionStatus: next }),
    });
    loadShops(secret);
  };

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6">
          <Lock className="mx-auto h-8 w-8 text-slate-700" />
          <h1 className="mt-3 text-center text-xl font-black">TapLoop Field Admin</h1>
          <input
            type="password"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="Enter ADMIN_SECRET_KEY"
            className="mt-5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
          />
          <button
            onClick={() => loadShops(secret)}
            className="mt-3 w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white"
          >
            Unlock Console
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-6">
        <h1 className="text-2xl font-black">Field Super-Admin Onboarding</h1>
        <form onSubmit={handleOnboard} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <PlusCircle className="h-5 w-5 text-emerald-600" /> Onboard New Business
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Shop Name"
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            >
              <option value="CAFE">Cafe</option>
              <option value="SALON">Salon</option>
              <option value="GYM">Gym</option>
              <option value="RESTAURANT">Restaurant</option>
            </select>
            <input
              type="text"
              required
              value={tagCode}
              onChange={(e) => setTagCode(e.target.value)}
              placeholder="Tag Code"
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
            <input
              type="url"
              value={googleReviewUrl}
              onChange={(e) => setGoogleReviewUrl(e.target.value)}
              placeholder="Google Review URL (optional)"
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input type="text" value={lat} onChange={(e) => setLat(e.target.value)} className="w-36 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <input type="text" value={lng} onChange={(e) => setLng(e.target.value)} className="w-36 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <button type="button" onClick={captureGps} className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">
              <MapPin className="h-4 w-4 text-emerald-400" /> Capture Shop GPS Here
            </button>
          </div>
          <button type="submit" className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white">
            Create Shop & Starter Offers
          </button>
        </form>

        <div className="space-y-3">
          {shops.map((shop) => {
            const code = shop.nfcTags[0]?.tagCode || '';
            const nfcUrl = typeof window !== 'undefined' ? `${window.location.origin}/t/${code}` : `/t/${code}`;
            return (
              <div key={shop.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                <div>
                  <h3 className="font-bold">{shop.name} <span className="text-xs text-slate-500">({shop.category})</span></h3>
                  <p className="text-xs text-slate-500">
                    Members: {shop._count.memberships} • WhatsApp: {shop.whatsappQuotaUsed}/{shop.whatsappQuotaLimit}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => navigator.clipboard.writeText(nfcUrl)}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy NFC URL
                  </button>
                  <Link href={`/merchant/${shop.id}`} className="flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">
                    <ExternalLink className="h-3.5 w-3.5" /> Merchant Portal
                  </Link>
                  <button
                    onClick={() => toggleStatus(shop)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      shop.subscriptionStatus === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {shop.subscriptionStatus}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
EOF

echo "All TapLoop files created."