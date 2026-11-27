import prisma from '../src/config/prisma';

async function main() {
  const tags = await prisma.bundleTagAssignment.findMany();
  console.log('Current tags in Neon DB:', JSON.stringify(tags, null, 2));
  console.log('Count:', tags.length);
}

main().finally(() => prisma.$disconnect());
