const { Pool } = require('pg');
require('dotenv').config({ path: 'Backend/.env' });

const DESIGNATIONS = [
  'Senior QC Inspector',
  'Inline QC Specialist',
  'Random Bundle Auditor',
  'Stitching Quality Inspector',
  'Measurement QC Analyst',
  'Workmanship Auditor',
  'Finishing QC Supervisor',
  'Fabric & Cutting QC Inspector',
  'Rework Verification Specialist',
  'Chief Quality Auditor'
];

const NAMES = [
  'Arunachalam Murugan', 'Senthil Nathan', 'Kavitha Ramachandran', 'Dinesh Karthik', 'Priya Sundaram',
  'Venkatesh Babu', 'Anand Kumar', 'Meenakshi Sundaram', 'Rajeshwari Natarajan', 'Suresh Raina',
  'Balasubramaniam Iyer', 'Geetha Govind', 'Deepa Lakshmi', 'Manojkumar Selvam', 'Vigneshwaran Ravi',
  'Saravanan Muthu', 'Karthikeyan Pandian', 'Nandhini Devi', 'Gomathi Shankar', 'Praveen Kumar',
  'Swaminathan Pillai', 'Bhuvaneshwari Raja', 'Manickam Tagore', 'Subramani Raman', 'Lavanya Krishnan',
  'Mohanraj Durai', 'Jayalakshmi Narayanan', 'Selvaraj Thangaraj', 'Kanimozhi Karunanidhi', 'Aravind Swamy',
  'Thirumalai Nambi', 'Radhika Sarathkumar', 'Vijayalakshmi Menon', 'Chandrasekar Raju', 'Renuka Devi',
  'Gopalakrishnan Nair', 'Sundaravadivelu', 'Hemalatha Rangarajan', 'Sridhar Pattabhiraman', 'Usha Rani',
  'Dhanalakshmi Mohan', 'Ramasamy Palanisamy', 'Padmini Ramaswamy', 'Vasuki Shanmugam', 'Ilango Adigal',
  'Karpagam Sridhar', 'Tamilarasan Elangovan', 'Nithya Menen', 'Balamurugan Velu', 'Kaviarasu Kannadasan'
];

async function seed() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  console.log('Connected to DB for seeding QC staff...');

  try {
    // Check existing shifts and floors
    const shiftRes = await client.query('SELECT id, "shiftCode", "shiftName" FROM shifts ORDER BY id ASC;');
    const shifts = shiftRes.rows;
    console.log(`Found ${shifts.length} shifts.`);

    const floorRes = await client.query('SELECT id, "floorNumber", name FROM floors ORDER BY id ASC;');
    const floors = floorRes.rows;
    console.log(`Found ${floors.length} floors.`);

    let inserted = 0;
    for (let i = 0; i < NAMES.length; i++) {
      const idx = i + 1;
      const staffId = `QC-${String(idx).padStart(3, '0')}`;
      const name = NAMES[i];
      const phone = `+91 9840${String(100000 + i * 37).slice(-6)}`;
      const email = `${name.toLowerCase().replace(/[^a-z]/g, '.')}.${idx}@dasagarments.com`;
      const designation = DESIGNATIONS[i % DESIGNATIONS.length];
      const unitName = `Unit ${(i % 3) + 1}`;
      const hallName = `Hall ${String.fromCharCode(65 + (i % 4))}`;
      const floorId = floors.length > 0 ? floors[i % floors.length].id : null;
      const assignedShiftId = shifts.length > 0 ? shifts[i % shifts.length].id : null;
      const nfcCardId = `NFC-QC-${String(1000 + idx)}`;
      const employmentStatus = i % 10 === 0 ? 'CONTRACT' : i % 15 === 0 ? 'PROBATION' : 'PERMANENT';
      const joiningDate = new Date(Date.now() - (idx * 15 + 30) * 24 * 60 * 60 * 1000);
      const status = 'ACTIVE';
      const remarks = `Certified Quality Assurance specialist. Assigned to ${unitName} - ${designation}.`;

      const query = `
        INSERT INTO qc_staff (
          "staffId", name, phone, email, designation, "factoryName", "unitName", "hallName",
          "floorId", "assignedShiftId", "nfcCardId", "employmentStatus", "joiningDate", status, remarks
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        ON CONFLICT ("staffId") DO UPDATE SET
          name = EXCLUDED.name,
          phone = EXCLUDED.phone,
          email = EXCLUDED.email,
          designation = EXCLUDED.designation,
          "factoryName" = EXCLUDED."factoryName",
          "unitName" = EXCLUDED."unitName",
          "hallName" = EXCLUDED."hallName",
          "floorId" = EXCLUDED."floorId",
          "assignedShiftId" = EXCLUDED."assignedShiftId",
          "nfcCardId" = EXCLUDED."nfcCardId",
          "employmentStatus" = EXCLUDED."employmentStatus",
          status = EXCLUDED.status,
          remarks = EXCLUDED.remarks,
          "updatedAt" = CURRENT_TIMESTAMP
      `;

      await client.query(query, [
        staffId, name, phone, email, designation, 'Main Factory', unitName, hallName,
        floorId, assignedShiftId, nfcCardId, employmentStatus, joiningDate, status, remarks
      ]);
      inserted++;
    }

    const countRes = await client.query('SELECT COUNT(*) as count FROM qc_staff;');
    console.log(`✓ QC Staff successfully seeded! Total QC staff in database: ${countRes.rows[0].count}`);
  } catch (err) {
    console.error('Seeding QC staff failed:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
