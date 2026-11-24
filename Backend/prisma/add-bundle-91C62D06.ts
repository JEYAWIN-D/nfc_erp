import prisma from '../src/config/prisma';

async function main() {
  console.log('🔍 Checking existing entities...');
  
  // 1. Production Order
  let order = await prisma.productionOrder.findFirst({
    where: { orderNumber: 'PO-1001' }
  });
  if (!order) {
    order = await prisma.productionOrder.findFirst();
  }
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
        remarks: 'Active production order for NFC tracking'
      }
    });
    console.log(`✅ Created Production Order: ${order.orderNumber} (ID: ${order.id})`);
  } else {
    console.log(`ℹ️ Found Production Order: ${order.orderNumber} (ID: ${order.id})`);
  }

  // 2. Operator
  let operator = await prisma.worker.findFirst({
    where: {
      OR: [
        { employeeCode: 'OP-13395F06' },
        { nfcCardId: '13395F06' }
      ]
    }
  });

  // 3. Operation
  let operation = await prisma.operation.findFirst({ where: { status: 'ACTIVE' } });
  if (!operation) {
    const dept = await prisma.department.findFirst() || await prisma.department.create({
      data: { name: 'Sewing Department', code: 'SEW', status: 'ACTIVE' }
    });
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

  // 4. Machine
  let machine = await prisma.machine.findFirst({ where: { status: 'ACTIVE' } });
  if (!machine) {
    machine = await prisma.machine.findFirst();
  }

  // 5. Shift
  let shift = await prisma.shift.findFirst({ where: { status: 'ACTIVE' } });

  // 6. Upsert or Create Bundle BDL-91C62D06
  const bundleNumber = 'BDL-91C62D06';
  let bundle = await prisma.bundle.findFirst({
    where: {
      OR: [
        { bundleNumber },
        { id: 522 }
      ]
    }
  });

  if (!bundle) {
    bundle = await prisma.bundle.create({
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
    console.log(`✅ Created Bundle: ${bundle.bundleNumber} (ID: ${bundle.id})`);
  } else {
    bundle = await prisma.bundle.update({
      where: { id: bundle.id },
      data: {
        bundleNumber,
        productionOrderId: order.id,
        currentOperationId: operation.id,
        currentWorkerId: operator?.id,
        currentMachineId: machine?.id,
        quantity: 50,
        status: 'IN_PROGRESS',
        qcStatus: 'QC_IN_PROGRESS'
      }
    });
    console.log(`ℹ️ Updated Bundle: ${bundle.bundleNumber} (ID: ${bundle.id})`);
  }

  // 7. Bundle Tag Assignment with NFC UID 91C62D06
  const nfcUid = '91C62D06';
  let tagAssignment = await prisma.bundleTagAssignment.findFirst({
    where: {
      OR: [
        { tagCode: nfcUid },
        { nfcUid: nfcUid },
        { bundleId: bundle.id }
      ]
    }
  });

  if (!tagAssignment) {
    tagAssignment = await prisma.bundleTagAssignment.create({
      data: {
        tagCode: nfcUid,
        nfcUid: nfcUid,
        bundleId: bundle.id,
        status: 'ASSIGNED',
        assignedBy: 'System NFC Ingress',
        assignedAt: new Date()
      }
    });
    console.log(`✅ Created BundleTagAssignment: TagCode=${tagAssignment.tagCode}, NFC=${tagAssignment.nfcUid} for Bundle ID ${bundle.id}`);
  } else {
    tagAssignment = await prisma.bundleTagAssignment.update({
      where: { id: tagAssignment.id },
      data: {
        tagCode: nfcUid,
        nfcUid: nfcUid,
        bundleId: bundle.id,
        status: 'ASSIGNED',
        releasedAt: null,
        assignedAt: new Date()
      }
    });
    console.log(`ℹ️ Updated BundleTagAssignment: ID=${tagAssignment.id}, TagCode=${tagAssignment.tagCode}, NFC=${tagAssignment.nfcUid} for Bundle ID ${bundle.id}`);
  }

  // 8. Add a Stage Log if none exists for this bundle
  const stageLogCount = await prisma.bundleStageLog.count({
    where: { bundleId: bundle.id }
  });

  if (stageLogCount === 0 && operator && machine) {
    await prisma.bundleStageLog.create({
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
        remarks: 'NFC bundle processed at machine'
      }
    });
    console.log(`✅ Created BundleStageLog for Bundle #${bundle.bundleNumber}`);
  }

  // 9. Update raw taps in nxm_tap_raw if any exist with this UID
  const rawUpdated = await prisma.nxm_tap_raw.updateMany({
    where: {
      nfcUid: { equals: nfcUid, mode: 'insensitive' },
      bundleId: null
    },
    data: {
      bundleId: bundle.id,
      outcome: 'posted',
      reason: 'bundle_identified'
    }
  });
  if (rawUpdated.count > 0) {
    console.log(`✅ Linked ${rawUpdated.count} raw taps in nxm_tap_raw to Bundle ID ${bundle.id}`);
  }

  // 10. Link QC Inspection Sessions if any refer to this bundle
  const qcUpdated = await prisma.qCInspectionSession.updateMany({
    where: {
      bundleId: null
    },
    data: {
      bundleId: bundle.id,
      productionOrderId: order.id,
      operationId: operation.id
    }
  });
  if (qcUpdated.count > 0) {
    console.log(`✅ Linked ${qcUpdated.count} QC Inspection Sessions to Bundle ID ${bundle.id}`);
  }

  console.log('\n📊 Summary:');
  console.log(`- Bundle Number: ${bundle.bundleNumber} (ID: ${bundle.id})`);
  console.log(`- NFC UID: ${tagAssignment.nfcUid} (Tag Code: ${tagAssignment.tagCode})`);
  console.log(`- Production Order: ${order.orderNumber} (ID: ${order.id})`);
  console.log(`- Status: ${bundle.status}, QC Status: ${bundle.qcStatus}`);
  console.log(`- Quantity: ${bundle.quantity} pcs`);
}

main()
  .catch((e) => {
    console.error('❌ Error creating bundle:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
