/**
 * QC Staff Allocation & Planning Order Sync Utilities
 * Extracts machine locations, planned rows, and positions directly from the Planning Order's Step 1 allocations.
 */

export interface PlannedPositionDetail {
  posLabel: string; // e.g. "A1", "A2", "B1"
  rowIndex: number; // 0 for Row A, 1 for Row B...
  positionIndex: number; // 0 for seat 1, 1 for seat 2...
  machineId: number;
  machineCode: string;
  machineName?: string;
  operationId: number;
  operationName: string;
  roomId?: string | number;
  roomName?: string;
  floorId?: number;
  floorName?: string;
}

export interface PlannedOrderLocationSummary {
  positions: PlannedPositionDetail[];
  uniquePositionLabels: string[];
  dominantFloorId?: number;
  dominantFloorName?: string;
  dominantRoomId?: number;
  dominantRoomName?: string;
  dominantArea: string;
  totalPlannedMachines: number;
}

export function extractPlannedOrderLocations({
  assignments = {},
  operations = [],
  allMachines = [],
  floors = [],
}: {
  assignments?: Record<number, any[]>;
  operations?: any[];
  allMachines?: any[];
  floors?: any[];
}): PlannedOrderLocationSummary {
  const result: PlannedPositionDetail[] = [];

  Object.entries(assignments || {}).forEach(([opIdStr, allocs]) => {
    const opId = Number(opIdStr);
    const op = operations.find((o: any) => Number(o.id) === opId);
    const opName = (op as any)?.name || (op as any)?.operationName || `Operation ${opId}`;

    if (Array.isArray(allocs)) {
      allocs.forEach((a: any) => {
        const mId = Number(a.machineId);
        const mObj = allMachines.find((m: any) => Number(m.id) === mId);

        // Determine rowIndex & positionIndex
        let rIdx = 0;
        if (a.rowIndex !== undefined && a.rowIndex !== null) {
          rIdx = Number(a.rowIndex);
        } else if (mObj?.rowIndex !== undefined && mObj?.rowIndex !== null) {
          rIdx = Number(mObj.rowIndex);
        }

        let pIdx = 0;
        if (a.positionIndex !== undefined && a.positionIndex !== null) {
          pIdx = Number(a.positionIndex);
        } else if (mObj?.positionIndex !== undefined && mObj?.positionIndex !== null) {
          pIdx = Number(mObj.positionIndex);
        }

        const safeRowIdx = Math.min(Math.max(rIdx, 0), 25);
        const rowLetter = String.fromCharCode(65 + safeRowIdx); // 'A', 'B', 'C'...
        const posLabel = `${rowLetter}${pIdx + 1}`; // e.g. A1, A2, B3

        const roomId = a.roomId || mObj?.roomId;
        let floorObj: any = null;
        let roomObj: any = null;

        if (floors && floors.length > 0) {
          for (const f of floors) {
            const r = f.rooms?.find((rm: any) => String(rm.id) === String(roomId));
            if (r) {
              floorObj = f;
              roomObj = r;
              break;
            }
          }
        }

        const machineCode = mObj?.machineNumber || mObj?.machineCode || `MCH-${String(mId).padStart(3, '0')}`;

        result.push({
          posLabel,
          rowIndex: safeRowIdx,
          positionIndex: pIdx,
          machineId: mId,
          machineCode,
          machineName: mObj?.machineType || mObj?.name || 'Sewing Machine',
          operationId: opId,
          operationName: opName,
          roomId: roomId ? (isNaN(Number(roomId)) ? roomId : Number(roomId)) : (roomObj ? Number(roomObj.id) : undefined),
          roomName: roomObj?.name || (roomId ? `Room ${roomId}` : undefined),
          floorId: floorObj ? Number(floorObj.id) : (floors[0] ? Number(floors[0].id) : undefined),
          floorName: floorObj?.name || (floors[0]?.name ?? 'Floor 1'),
        });
      });
    }
  });

  // Sort by row and position
  result.sort((a, b) => {
    if (a.rowIndex !== b.rowIndex) return a.rowIndex - b.rowIndex;
    return a.positionIndex - b.positionIndex;
  });

  const uniqueLabels = Array.from(new Set(result.map((p) => p.posLabel)));

  // Determine dominant floor and room
  const dominantFloor = result.find((p) => p.floorId)?.floorId || (floors[0] ? Number(floors[0].id) : undefined);
  const dominantFloorName = result.find((p) => p.floorName)?.floorName || floors[0]?.name || 'Floor 1';

  const dominantRoom = result.find((p) => p.roomId)?.roomId
    ? Number(result.find((p) => p.roomId)?.roomId)
    : floors[0]?.rooms?.[0]
    ? Number(floors[0].rooms[0].id)
    : undefined;
  const dominantRoomName =
    result.find((p) => p.roomName)?.roomName || floors[0]?.rooms?.[0]?.name || 'Room 1';

  const dominantRowIdx = result[0]?.rowIndex ?? 0;
  const dominantArea = `Row ${String.fromCharCode(65 + dominantRowIdx)}`;

  return {
    positions: result,
    uniquePositionLabels: uniqueLabels,
    dominantFloorId: dominantFloor,
    dominantFloorName,
    dominantRoomId: dominantRoom,
    dominantRoomName,
    dominantArea,
    totalPlannedMachines: result.length,
  };
}
