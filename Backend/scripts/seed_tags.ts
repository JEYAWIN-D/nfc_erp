import prisma from '../src/config/prisma';
import { TagStatus } from '@prisma/client';

async function seedTags() {
  console.log('Seeding single physical NFC Tag (62E9695C)...');

  try {
    const tag = await prisma.bundleTagAssignment.upsert({
      where: { tagCode: '62E9695C' },
      update: {
        status: TagStatus.AVAILABLE,
        bundleId: null,
        releasedAt: null,
        assignedAt: null,
        nfcUid: '62E9695C',
      },
      create: {
        tagCode: '62E9695C',
        nfcUid: '62E9695C',
        status: TagStatus.AVAILABLE,
        assignedBy: 'System Administrator',
      },
    });

    console.log(`Successfully ensured single tag 62E9695C (id: ${tag.id}).`);
  } catch (error) {
    console.error('Error seeding tags:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedTags();
