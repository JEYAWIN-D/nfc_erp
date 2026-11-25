import prisma from '../src/config/prisma';

async function main() {
  console.log('🚀 Starting creation of real bundle for NFC UID 91C62D06...');

  // 1. Production Order
  let order = await prisma.productionOrder.findFirst();
  if (!order) {
    order = await prisma.productionOrder.create({
      data: {
        orderNumber: 'PO-1001',
        buyerName: 'TEXNEX Apparel / Global',
        styleNumber: 'STY-TSHIRT-01',
        styleName: 'Crew Neck T-Shirt',
        color: 'Navy Blue',
        size: 'M',
        plannedQuantity: 100,
        completedQuantity: 50,
        priority: 1,
        plannedStartDate: new Date(),
        plannedEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        status: 'RUNNING',
        remarks: 'Active production order'
      }
    });
  }
  console.log(`📦 Order: ${order.orderNumber} (ID: ${order.id})`);

  // 2. Operator
  let operator = await prisma.worker.findFirst({
    where: {
      OR: [
        { nfcCardId: '13395F06' },
        { employeeCode: 'OP-13395F06' }
      ]
    }
  });
  console.log(`👷 Operator: ${operator?.employeeCode} (ID: ${operator?.id})`);

  // 3. Operation
  let operation = await prisma.operation.findFirst();
  if (!operation) {
    let dept = await prisma.department.findFirst();
    if (!dept) {
      dept = await prisma.department.create({
        data: { name: 'Sewing Department', code: 'SEW', status: 'ACTIVE' }
      });
    }
    operation = await prisma.operation.create({
      data: {
        operationCode: 'OP-01',
        operationName: 'Body Joining & Stitching',
        standardMinuteValue: 2.0,
        departmentId: dept.id,
        status: 'ACTIVE'
      }
    });
  }
  console.log(`⚙️ Operation: ${operation?.operationName} (ID: ${operation?.id})`);

  // 4. Machine
  let machine = await prisma.machine.findFirst();
  console.log(`💻 Machine: ${machine?.machineCode} (ID: ${machine?.id})`);

  // 5. Shift
  let shift = await prisma.shift.findFirst();

  // 6. Create the Bundle in `bundles` table
  const bundleNumber = 'BDL-91C62D06';
  
  // Clean up any stale partial bundle
  await prisma.bundle.deleteMany({
    where: { bundleNumber }
  });

  const bundle = await prisma.bundle.create({
    data: {
      bundleNumber,
      productionOrderId: order.id,
      currentOperationId: operation.id,
      currentWorkerId: operator?.id,
      currentMachineId: machine?.id,
      quantity: 50,
      completedQuantity: 50,
      status: 'IN_PROGRESS',
      qcStatus: 'QC_IN_PROGRESS',
      openedAt: new Date(Date.now() - 3600000)
    }
  });
  console.log(`✅ [BUNDLES TABLE] Created Bundle ID ${bundle.id} with bundleNumber "${bundle.bundleNumber}"!`);

  // 7. Update the existing BundleTagAssignment (ID 836) or upsert
  const nfcUid = '91C62D06';
  const existingTag = await prisma.bundleTagAssignment.findFirst({
    where: {
      OR: [
        { tagCode: nfcUid },
        { nfcUid: nfcUid },
        { id: 836 }
      ]
    }
  });

  let tagAssignment;
  if (existingTag) {
    tagAssignment = await prisma.bundleTagAssignment.update({
      where: { id: existingTag.id },
      data: {
        tagCode: nfcUid,
        nfcUid: nfcUid,
        bundleId: bundle.id,
        status: 'ASSIGNED',
        assignedBy: 'System Planner',
        assignedAt: new Date(),
        releasedAt: null
      }
    });
    console.log(`✅ [BUNDLE_TAG_ASSIGNMENTS] Updated tag #${tagAssignment.id} -> Linked to Bundle ID ${bundle.id}`);
  } else {
    tagAssignment = await prisma.bundleTagAssignment.create({
      data: {
        tagCode: nfcUid,
        nfcUid: nfcUid,
        bundleId: bundle.id,
        status: 'ASSIGNED',
        assignedBy: 'System Planner',
        assignedAt: new Date()
      }
    });
    console.log(`✅ [BUNDLE_TAG_ASSIGNMENTS] Created tag #${tagAssignment.id} -> Linked to Bundle ID ${bundle.id}`);
  }

  // 8. Bundle Stage Log
  await prisma.bundleStageLog.deleteMany({
    where: { bundleId: bundle.id }
  });

  if (operator && machine) {
    const stageLog = await prisma.bundleStageLog.create({
      data: {
        bundleId: bundle.id,
        tagId: tagAssignment.id,
        operationId: operation.id,
        operatorId: operator.id,
        shiftId: shift?.id || 1,
        inTime: new Date(Date.now() - 3600000),
        outTime: new Date(),
        nfcUid,
        terminalId: machine.terminalId || 1,
        source: 'IOT',
        remarks: 'Bundle processed by Operator 13395F06'
      }
    });
    console.log(`✅ [BUNDLE_STAGE_LOGS] Created Stage Log ID ${stageLog.id} for Bundle ID ${bundle.id}`);
  }

  // 9. Update raw taps in nxm_tap_raw
  await prisma.nxm_tap_raw.updateMany({
    where: {
      nfcUid: { equals: nfcUid, mode: 'insensitive' }
    },
    data: {
      bundleId: bundle.id,
      outcome: 'posted',
      reason: 'bundle_identified'
    }
  });

  // 10. Update QC Inspection Sessions
  await prisma.qCInspectionSession.updateMany({
    data: {
      bundleId: bundle.id,
      productionOrderId: order.id,
      operationId: operation.id
    }
  });

  // 11. Final verification
  const checkBundle = await prisma.bundle.findUnique({
    where: { id: bundle.id },
    include: { tagAssignments: true }
  });
  console.log('\n🎯 FINAL VERIFICATION:');
  console.log('Bundle row in "bundles" table:', checkBundle);
}

main()
  .catch((e) => {
    console.error('❌ Error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
