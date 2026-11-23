import prisma from '../src/config/prisma';
import bcrypt from 'bcryptjs';

async function main() {
  console.log('🧹 [1/4] Starting database cleanup to make it 100% fresh...');

  // Step 1: Wipe all dependent and transactional tables in safe order
  await prisma.qCCheckLog.deleteMany({});
  await prisma.qCDefectRecord.deleteMany({});
  await prisma.qCInspectionSession.deleteMany({});
  await prisma.qCStaffAllocationHistory.deleteMany({});
  await prisma.qCStaffAllocation.deleteMany({});
  await prisma.shiftHandover.deleteMany({});
  await prisma.shiftDowntime.deleteMany({});
  await prisma.shiftAlert.deleteMany({});
  await prisma.shiftSchedule.deleteMany({});
  await prisma.machineStatusEvent.deleteMany({});
  await prisma.bundleStageLog.deleteMany({});
  await prisma.bundleTagAssignment.deleteMany({});
  await prisma.productionTask.deleteMany({});
  await prisma.bundle.deleteMany({});
  await prisma.attendance.deleteMany({});
  await prisma.assignment.deleteMany({});
  await prisma.machineOperationAssignment.deleteMany({});
  await prisma.productionOrder.deleteMany({});
  await prisma.workerSkill.deleteMany({});
  await prisma.worker.deleteMany({});
  await prisma.qCStaff.deleteMany({});
  await prisma.activityLog.deleteMany({});

  console.log('✅ Cleared all workers, bundles, tags, QC staff, orders, and logs.');

  // Step 2: Ensure Foundation Master Data exists
  console.log('🏗️ [2/4] Ensuring core foundation master records...');

  // Department
  let deptSewing = await prisma.department.findFirst({ where: { code: 'DEPT-SEW' } });
  if (!deptSewing) {
    deptSewing = await prisma.department.create({
      data: {
        code: 'DEPT-SEW',
        name: 'Sewing',
        description: 'Main sewing production floor',
        status: 'ACTIVE'
      }
    });
  }

  // Shift
  let shiftMorning = await prisma.shift.findFirst({ where: { status: 'ACTIVE' } });
  if (!shiftMorning) {
    shiftMorning = await prisma.shift.create({
      data: {
        shiftCode: 'SH-A',
        shiftName: 'Morning Shift A',
        startTime: '07:00',
        endTime: '15:00',
        workingHours: 7.5,
        status: 'ACTIVE'
      }
    });
  }

  // Grade
  let gradeA = await prisma.workerGrade.findFirst({ where: { status: 'ACTIVE' } });
  if (!gradeA) {
    gradeA = await prisma.workerGrade.create({
      data: {
        code: 'GR-A',
        name: 'Grade A - Expert',
        priority: 1,
        status: 'ACTIVE'
      }
    });
  }

  // Skill
  let skill = await prisma.skill.findFirst({ where: { status: 'ACTIVE' } });
  if (!skill) {
    skill = await prisma.skill.create({
      data: {
        code: 'SK-COLLAR',
        name: 'Collar Attaching',
        status: 'ACTIVE'
      }
    });
  }

  // Operation
  let operation = await prisma.operation.findFirst({ where: { status: 'ACTIVE' } });
  if (!operation) {
    operation = await prisma.operation.create({
      data: {
        operationCode: 'OP-01',
        operationName: 'Main Assembly',
        standardMinuteValue: 1.5,
        departmentId: deptSewing.id,
        status: 'ACTIVE'
      }
    });
  }

  // Floor
  let floor = await prisma.floor.findFirst();
  if (!floor) {
    floor = await prisma.floor.create({
      data: {
        floorNumber: 1,
        name: 'Ground Floor',
        factoryName: 'Main Factory',
        status: 'ACTIVE'
      }
    });
  }

  // Room
  let room = await prisma.room.findFirst({ where: { floorId: floor.id } });
  if (!room) {
    room = await prisma.room.create({
      data: {
        floorId: floor.id,
        name: 'Sewing Floor Room 1',
        roomType: 'Stitching',
        rowsCount: 3,
        machinesPerRow: 35,
        status: 'ACTIVE'
      }
    });
  }

  // Machine
  let machine = await prisma.machine.findFirst({ where: { status: 'ACTIVE' } });
  if (!machine) {
    let machineType = await prisma.machineType.findFirst();
    if (!machineType) {
      machineType = await prisma.machineType.create({
        data: { code: 'MT-JUKI', name: 'Juki Single Needle', status: 'ACTIVE' }
      });
    }

    let terminal = await prisma.terminal.findFirst();
    if (!terminal) {
      terminal = await prisma.terminal.create({
        data: { terminalCode: 'TM-001', terminalName: 'Terminal 001', status: 'ACTIVE' }
      });
    }

    machine = await prisma.machine.create({
      data: {
        machineCode: 'M-SEW-01-01',
        machineName: 'Juki Sewing Machine 01',
        departmentId: deptSewing.id,
        machineTypeId: machineType.id,
        terminalId: terminal.id,
        roomId: room.id,
        rowIndex: 1,
        positionIndex: 1,
        status: 'ACTIVE'
      }
    });
  }

  // Reset all machines status to ACTIVE
  await prisma.machine.updateMany({
    data: { status: 'ACTIVE' }
  });

  // Admin User (for login access)
  const passwordHash = await bcrypt.hash('password', 10);
  await prisma.user.upsert({
    where: { email: 'admin@factory.com' },
    update: { password: passwordHash, name: 'Factory Administrator', role: 'ADMIN' },
    create: { email: 'admin@factory.com', password: passwordHash, name: 'Factory Administrator', role: 'ADMIN' }
  });

  // Step 3: Insert the EXACT 3 requested records
  console.log('✨ [3/4] Creating the ONLY 3 NFC records...');

  // 1. OPERATOR (Worker)
  // NFC ID: 13395F06
  const operator = await prisma.worker.create({
    data: {
      employeeCode: 'OP-13395F06',
      nfcCardId: '13395F06',
      firstName: 'Operator',
      lastName: '13395F06',
      departmentId: deptSewing.id,
      gradeId: gradeA.id,
      status: 'ACTIVE',
      remarks: 'Primary operator with NFC ID 13395F06'
    }
  });

  await prisma.workerSkill.create({
    data: {
      workerId: operator.id,
      skillId: skill.id
    }
  });

  console.log(`✅ [1/3] Created Operator: ${operator.firstName} ${operator.lastName} (NFC Card: ${operator.nfcCardId}, Code: ${operator.employeeCode})`);

  // 2. QC STAFF
  // NFC ID: 62E9695C
  const qcStaff = await prisma.qCStaff.create({
    data: {
      staffId: 'QC-62E9695C',
      name: 'QC Inspector (62E9695C)',
      nfcCardId: '62E9695C',
      designation: 'QC Inspector',
      factoryName: 'Main Factory',
      unitName: 'Unit 1',
      assignedShiftId: shiftMorning.id,
      floorId: floor.id,
      status: 'ACTIVE',
      remarks: 'Certified QC Inspector with NFC ID 62E9695C'
    }
  });

  console.log(`✅ [2/3] Created QC Staff: ${qcStaff.name} (NFC Card: ${qcStaff.nfcCardId}, Staff ID: ${qcStaff.staffId})`);

  // 3. BUNDLE with assigned NFC Tag
  // NFC ID: 91C62D06
  // Production Order to anchor the bundle
  const productionOrder = await prisma.productionOrder.create({
    data: {
      orderNumber: 'PO-1001',
      buyerName: 'TEXNEX Apparel / Global',
      styleNumber: 'STY-TSHIRT-01',
      styleName: 'Crew Neck T-Shirt',
      color: 'Navy Blue',
      size: 'M',
      plannedQuantity: 100,
      completedQuantity: 0,
      priority: 1,
      plannedStartDate: new Date(),
      plannedEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: 'RUNNING',
      remarks: 'Active production order for fresh NFC demo'
    }
  });

  const bundle = await prisma.bundle.create({
    data: {
      bundleNumber: 'BDL-91C62D06',
      productionOrderId: productionOrder.id,
      currentOperationId: operation.id,
      currentWorkerId: operator.id,
      currentMachineId: machine.id,
      quantity: 50,
      completedQuantity: 0,
      status: 'IN_PROGRESS'
    }
  });

  const tagAssignment = await prisma.bundleTagAssignment.create({
    data: {
      tagCode: '91C62D06',
      bundleId: bundle.id,
      status: 'ASSIGNED',
      assignedBy: 'System Auto-Assign',
      assignedAt: new Date()
    }
  });

  console.log(`✅ [3/3] Created Bundle: ${bundle.bundleNumber} with Tag NFC ID: ${tagAssignment.tagCode} (Order: ${productionOrder.orderNumber})`);

  // Step 4: Verification Summary
  console.log('\n📊 [4/4] Verification Summary:');
  const countWorkers = await prisma.worker.count();
  const countBundles = await prisma.bundle.count();
  const countTags = await prisma.bundleTagAssignment.count();
  const countQC = await prisma.qCStaff.count();
  const countOrders = await prisma.productionOrder.count();

  console.log(`   - Workers: ${countWorkers} (Only ${operator.nfcCardId})`);
  console.log(`   - Bundles: ${countBundles} (Only ${bundle.bundleNumber})`);
  console.log(`   - Bundle Tags: ${countTags} (Only ${tagAssignment.tagCode})`);
  console.log(`   - QC Staff: ${countQC} (Only ${qcStaff.nfcCardId})`);
  console.log(`   - Production Orders: ${countOrders}`);
  console.log('\n🎉 Fresh database setup with the 3 exact NFC IDs complete!');
}

main()
  .catch((e) => {
    console.error('❌ Error during setup:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
