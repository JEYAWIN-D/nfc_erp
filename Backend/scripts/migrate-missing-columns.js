const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function run() {
  const client = await pool.connect();
  try {
    console.log('Connected to DB');

    // 1. Add completedQuantity & sequenceOrder to production_tasks
    await client.query('ALTER TABLE "production_tasks" ADD COLUMN IF NOT EXISTS "completedQuantity" INTEGER NOT NULL DEFAULT 0;');
    await client.query('ALTER TABLE "production_tasks" ADD COLUMN IF NOT EXISTS "sequenceOrder" INTEGER NOT NULL DEFAULT 0;');
    console.log('Added completedQuantity & sequenceOrder to production_tasks');

    // 2. Add departmentId to operations
    await client.query('ALTER TABLE "operations" ADD COLUMN IF NOT EXISTS "departmentId" INTEGER;');
    console.log('Added departmentId to operations');

    // 3. Create activity_logs table
    await client.query(`
      CREATE TABLE IF NOT EXISTS "activity_logs" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "category" TEXT NOT NULL,
        "eventType" TEXT NOT NULL,
        "message" TEXT NOT NULL,
        "details" JSONB,
        "productionOrderId" INTEGER
      );
      CREATE INDEX IF NOT EXISTS "activity_logs_timestamp_idx" ON "activity_logs"("timestamp");
      CREATE INDEX IF NOT EXISTS "activity_logs_productionOrderId_idx" ON "activity_logs"("productionOrderId");
    `);
    console.log('Created activity_logs table');

    // 4. Add enum values to OrderStatus
    const enumValues = ['DRAFT', 'READY_FOR_PRODUCTION', 'RUNNING', 'QC'];
    for (const val of enumValues) {
      try {
        await client.query(`ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS '${val}';`);
        console.log('Added enum value to OrderStatus:', val);
      } catch (e) {
        console.log('Enum value note for ' + val + ':', e.message);
      }
    }

    console.log('ALL DB MIGRATIONS COMPLETED SAFELY');
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(console.error);
