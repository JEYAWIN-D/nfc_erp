import prisma from '../src/config/prisma';

async function main() {
  console.log('--- Cleaning NFC Tag Pool in Neon Database ---');

  // 1. Unlink any bundle stage logs if any
  const deletedStageLogs = await prisma.bundleStageLog.deleteMany({});
  console.log(`Deleted stage logs: ${deletedStageLogs.count}`);

  // 2. Clear any tagId in qcCheckLog
  const updatedQc = await prisma.qCCheckLog.updateMany({
    where: { tagId: { not: null } },
    data: { tagId: null }
  });
  console.log(`Unlinked QC check logs: ${updatedQc.count}`);

  // 3. Delete all existing tags from bundle_tag_assignments
  const deletedTags = await prisma.bundleTagAssignment.deleteMany({});
  console.log(`Deleted existing tags: ${deletedTags.count}`);

  // 4. Create the single NFC number tag alone: 62E9695C
  const singleTag = await prisma.bundleTagAssignment.create({
    data: {
      tagCode: '62E9695C',
      nfcUid: '62E9695C',
      status: 'AVAILABLE',
      assignedBy: 'System Administrator'
    }
  });
  console.log('Created single NFC tag:', singleTag);

  // 5. Verify total count
  const totalCount = await prisma.bundleTagAssignment.count();
  const allCurrent = await prisma.bundleTagAssignment.findMany();
  console.log(`Total count in DB: ${totalCount}`);
  console.log('Current tag list:', allCurrent);
}

main()
  .catch((e) => {
    console.error('Error during tag cleanup and setup:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
