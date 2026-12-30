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
