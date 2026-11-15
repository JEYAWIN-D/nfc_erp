require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function run() {
  // Check existing users
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, password: true }
  });
  console.log('Existing users:', users.map(u => ({ ...u, password: u.password.substring(0, 10) + '...' })));

  // Delete all broken users (empty/invalid password from db push)
  await prisma.user.deleteMany({});
  console.log('Cleared old users');

  // Create fresh admin with proper bcrypt hash
  const hashed = await bcrypt.hash('password', 10);
  const admin = await prisma.user.create({
    data: {
      email: 'admin@factory.com',
      name: 'Admin User',
      password: hashed,
      role: 'ADMIN'
    }
  });
  console.log('Created admin user:', admin.email, '| role:', admin.role);

  await prisma.$disconnect();
  await pool.end();
  console.log('Done.');
}

run().catch(e => {
  console.error('Error:', e.message);
  process.exit(1);
});
