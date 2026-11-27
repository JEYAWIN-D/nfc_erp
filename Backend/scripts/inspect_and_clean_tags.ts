import prisma from '../src/config/prisma';

async function inspectTags() {
  console.log('Inspecting tags in Neon DB...');
  const count = await prisma.bundleTagAssignment.count();
  console.log(`Total bundleTagAssignment count: ${count}`);
  
  const allTags = await prisma.bundleTagAssignment.findMany({
    select: { id: true, tagCode: true, nfcUid: true, status: true, bundleId: true }
  });
  console.log('Current tags:', allTags);

  const stageLogsCount = await prisma.bundleStageLog.count();
  const qcChecksCount = await prisma.qCCheckLog.count({ where: { tagId: { not: null } } });
  console.log(`bundleStageLog referencing tags: ${stageLogsCount}`);
  console.log(`qCCheckLog referencing tags: ${qcChecksCount}`);
}

inspectTags()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
